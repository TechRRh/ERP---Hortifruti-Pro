import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

function formatDetails(raw) {
  if (!raw) return '—';
  try {
    const o = JSON.parse(raw);
    return JSON.stringify(o).slice(0, 420);
  } catch {
    return String(raw).slice(0, 300);
  }
}

export default function Audit() {
  const { push } = useToast();
  const [rows, setRows] = useState([]);
  const [entities, setEntities] = useState([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadEntities = async () => {
    try {
      const list = await api('/audit/entities');
      setEntities(list || []);
    } catch {
      setEntities([]);
    }
  };

  const load = async (nextOffset = 0, append = false) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('limit', '80');
      q.set('offset', String(nextOffset));
      if (entityFilter) q.set('entity', entityFilter);
      const data = await api(`/audit?${q.toString()}`);
      if (append) setRows((prev) => [...prev, ...data]);
      else setRows(data);
      setOffset(nextOffset);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntities();
  }, []);

  useEffect(() => {
    load(0, false);
  }, [entityFilter]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Auditoria</h1>
          <p>Registro de ações relevantes (administrador): produtos, vendas, estoque, financeiro e usuários.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => load(0, false)} disabled={loading}>
          <RefreshCw size={18} /> Atualizar
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="field" style={{ maxWidth: 280 }}>
          <label>Filtrar por entidade</label>
          <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
            <option value="">Todas</option>
            {entities.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        {loading && rows.length === 0 ? (
          <div className="loading-inline">
            <span className="spinner" /> Carregando…
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Quando</th>
                    <th>Usuário</th>
                    <th>Ação</th>
                    <th>Entidade</th>
                    <th>ID</th>
                    <th>Detalhes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <div className="empty">Nenhum registro.</div>
                      </td>
                    </tr>
                  )}
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{r.created_at?.replace('T', ' ').slice(0, 19)}</td>
                      <td>{r.username || '—'}</td>
                      <td>
                        <span className="pill pill-soft">{r.action}</span>
                      </td>
                      <td>{r.entity}</td>
                      <td>{r.entity_id ?? '—'}</td>
                      <td style={{ fontSize: 12, color: 'var(--muted)', maxWidth: 360 }}>
                        {formatDetails(r.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length >= 80 && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: 14 }}
                disabled={loading}
                onClick={() => load(offset + 80, true)}
              >
                Carregar mais
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
