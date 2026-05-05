# ERP Hortifruti Pro

Sistema web local para hortifruti com painel estilo SaaS, API REST em Node.js, SQLite e frontend React (Vite).

## Estrutura

- `backend/` — API Express; migrações SQL em `backend/migrations/`
- `frontend/` — React + Vite
- `database/` — `erp.db` (SQLite) e opcionalmente `backups/`

## Pré-requisitos

- **Node.js 22.5 ou superior** (a API usa o SQLite embutido [`node:sqlite`](https://nodejs.org/api/sqlite.html); não há dependência nativa nem Visual Studio).
- npm

Se estiver em uma versão antiga do Node, atualize (recomendado a versão LTS ou Current compatível).

## Instalação

Na raiz do projeto (instala `backend` e `frontend`):

```bash
npm run install:all
```

Ou manualmente:

```bash
cd backend && npm install && cd ../frontend && npm install && cd ..
```

Copie o arquivo de ambiente do backend:

```bash
copy backend\.env.example backend\.env
```

(Em PowerShell o comando acima funciona no Windows; em macOS/Linux use `cp`.)

## Como rodar em desenvolvimento

Dois terminais:

**Terminal 1 — API (porta 4000)**

Na raiz:

```bash
npm run dev:api
```

Ou: `cd backend` e `npm run dev`.

**Terminal 2 — Frontend (porta 5173, proxy para `/api`)**

Na raiz:

```bash
npm run dev:web
```

Ou: `cd frontend` e `npm run dev`.

Abra `http://localhost:5173`. O Vite encaminha `/api` para `http://localhost:4000`.

### Problemas comuns (Windows)

**`vite` não é reconhecido ou erro ao iniciar o frontend**

É preciso ter dependências em `frontend/node_modules`. Na raiz do projeto execute:

```bat
npm run install:all
```

Se preferir só o frontend: `cd frontend` e `npm install`. Depois `npm run dev:web` na raiz ou `npm run dev` dentro de `frontend`.

**`EADDRINUSE` / porta 4000 em uso**

Outro programa (muitas vezes uma instância antiga da API) já está usando a porta 4000. Descubra o PID:

```bat
netstat -ano | findstr :4000
```

Na última coluna aparece o PID. Encerre o processo (troque `12345` pelo número real):

```bat
taskkill /PID 12345 /F
```

Alternativa: em `backend\.env` defina outra porta, por exemplo `PORT=4001`. Nesse caso altere também o proxy em `frontend/vite.config.js` (`target` do `/api`) para a mesma porta.

### Credenciais iniciais (após seed automático)

- `admin` / `admin123` — administrador (acesso a usuários)
- `operador` / `operador123` — operador (sem menu Usuários)

Se a pasta `database/` estiver vazia de usuários, o backend executa o seed na primeira subida.

### Seed manual

```bash
cd backend
npm run seed
```

Só funciona se ainda não existirem usuários. Para recomeçar, apague `database/erp.db` e suba o backend de novo.

## Build para demonstração (um só processo)

Gere o frontend e sirva estático pela API:

```bash
npm run build
npm start
```

(Isso executa `vite build` no `frontend` e sobe a API na raiz com `npm start`.)

Abra `http://localhost:4000`. A API entrega o SPA e as rotas `/api/*`.

## Funcionalidades avançadas

- **Migrações versionadas:** arquivos `backend/migrations/*.sql` aplicados em ordem; controle na tabela `schema_migrations`. Na subida da API roda `runMigrations()` automaticamente. Manual: na raiz `npm run migrate` ou `cd backend && npm run migrate`.
- **Compras e custo médio:** menu **Compras** — registro de entrada por fornecedor (opcional), quantidade e custo unitário por item. O sistema recalcula o **custo médio ponderado** (estoque anterior × custo anterior + quantidade comprada × custo da compra, dividido pelo estoque depois da entrada). Atualiza estoque e gera movimento de entrada vinculado à compra. API: `GET/POST /api/purchases`.
- **CSV nos relatórios:** na tela **Relatórios**, botões para baixar vendas, ranking de produtos e detalhe de lucro (UTF-8 com BOM, separador `;`). Endpoints: `GET /api/reports/export/sales`, `/export/top-products`, `/export/profit` (parâmetros `from`, `to` onde aplicável).
- **Docker Compose:** build multi-stage (frontend + API). Na raiz: `docker compose up --build` ou `npm run docker:up`. Porta **4000**, volume `./database:/app/database`, variável `JWT_SECRET`. A imagem serve o SPA buildado junto à API.
- **Auditoria (admin):** `audit_logs` — também registra **purchase.create**.
- **Backup:** `npm run backup` → cópia em `database/backups/`.

## Arquitetura (resumo)

- Autenticação simples: `POST /api/auth/login` retorna JWT; demais rotas usam `Authorization: Bearer`.
- Operador não acessa usuários, auditoria nem exportações administrativas restritas (API `/api/users`, `/api/audit` — apenas admin nas rotas atuais de auditoria).
- Vendas atualizam estoque, movimentação `saida_venda` e lançamento financeiro `entrada`.
- Compras atualizam estoque, custo médio do produto e movimentação `entrada` com `purchase_id`.
- Saídas manuais em `POST /api/finance/expense`.
- Limite de estoque baixo em `LOW_STOCK_THRESHOLD` (`backend/src/db.js`).

## Scripts úteis

| Pasta    | Comando   | Descrição        |
|----------|-----------|------------------|
| backend  | `npm run dev` | API com watch |
| backend  | `npm start`   | API produção  |
| backend  | `npm run seed`| Popular dados |
| frontend | `npm run dev` | Vite dev      |
| frontend | `npm run build` | Build SPA   |
| raiz / backend | `npm run backup` | Cópia de `database/erp.db` |
| raiz | `npm run migrate` | Aplica migrações SQL manualmente |
| raiz | `npm run docker:up` | Sobe stack Docker (API na 4000) |

### Docker

Requisitos: Docker Desktop (ou Engine + Compose v2). Na raiz:

```bash
docker compose up --build
```

Defina `JWT_SECRET` no ambiente ou em arquivo `.env` na mesma pasta do `docker-compose.yml`. Os dados ficam em `./database` no host (persistente).

### Nova migração SQL

Adicione um arquivo `00X_descricao.sql` em `backend/migrations/` (número maior que os existentes). Use `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` quando fizer sentido. Reinicie a API ou execute `npm run migrate`.
