import { useEffect, useState } from 'react';
import { TrendingUp, Package, AlertTriangle, ShoppingBag } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

export default function Dashboard() {
  const { push } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api('/dashboard/summary');
        if (!cancelled) setData(res);
      } catch (e) {
        push(e.message, 'err');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [push]);

  if (loading) {
    return (
      <div className="loading-inline">
        <span className="spinner" /> Carregando painel…
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Resumo do dia</h1>
          <p>Visão rápida de vendas, destaques e alertas de estoque.</p>
        </div>
        <span className="pill pill-soft">{data?.date}</span>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card stat-card">
          <div className="label">Vendas hoje</div>
          <div className="value">
            R$ {Number(data?.vendas_hoje || 0).toFixed(2).replace('.', ',')}
          </div>
          <div className="hint">{data?.quantidade_vendas_hoje || 0} pedidos</div>
        </div>
        <div className="card stat-card">
          <div className="label">Últimos 7 dias</div>
          <div className="value">
            R$ {Number(data?.vendas_7_dias || 0).toFixed(2).replace('.', ',')}
          </div>
          <div className="hint">Volume recente</div>
        </div>
        <div className="card stat-card">
          <div className="label">Estoque baixo</div>
          <div className="value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={22} color="var(--warn)" />
            {data?.estoque_baixo?.length || 0}
          </div>
          <div className="hint">Limite ≤ {data?.estoque_baixo_limite}</div>
        </div>
        <div className="card stat-card">
          <div className="label">Status</div>
          <div className="value" style={{ fontSize: '1.1rem' }}>
            <span className="pill pill-ok">Operacional</span>
          </div>
          <div className="hint">Ambiente local demonstração</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <TrendingUp size={18} />
            <strong>Produtos mais vendidos hoje</strong>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Qtd</th>
                  <th>Receita</th>
                </tr>
              </thead>
              <tbody>
                {(data?.produtos_mais_vendidos_hoje || []).length === 0 && (
                  <tr>
                    <td colSpan={3}>
                      <div className="empty">Sem vendas hoje ainda.</div>
                    </td>
                  </tr>
                )}
                {(data?.produtos_mais_vendidos_hoje || []).map((p) => (
                  <tr key={p.product_id}>
                    <td>{p.name}</td>
                    <td>{Number(p.qty).toFixed(2)}</td>
                    <td>R$ {Number(p.revenue).toFixed(2).replace('.', ',')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Package size={18} />
            <strong>Alerta de estoque</strong>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Estoque</th>
                </tr>
              </thead>
              <tbody>
                {(data?.estoque_baixo || []).length === 0 && (
                  <tr>
                    <td colSpan={3}>
                      <div className="empty">Nenhum item abaixo do limite.</div>
                    </td>
                  </tr>
                )}
                {(data?.estoque_baixo || []).map((p) => (
                  <tr key={p.id} className="row-low">
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>
                      <span className="pill pill-warn">{Number(p.stock).toFixed(2)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShoppingBag size={18} />
          <strong>Dica</strong>
        </div>
        <p style={{ margin: '10px 0 0', color: 'var(--muted)', lineHeight: 1.6 }}>
          Use o PDV para registrar vendas e movimentar estoque automaticamente. Entradas manuais ficam em Estoque.
        </p>
      </div>
    </div>
  );
}
