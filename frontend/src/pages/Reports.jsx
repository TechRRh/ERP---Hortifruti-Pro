import { useEffect, useMemo, useState } from 'react';
import { api, downloadCsv } from '../api';
import { useToast } from '../context/ToastContext';

function monthRange() {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 1);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

export default function Reports() {
  const { push } = useToast();
  const init = useMemo(() => monthRange(), []);
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [salesReport, setSalesReport] = useState(null);
  const [top, setTop] = useState([]);
  const [profit, setProfit] = useState(null);
  const [loading, setLoading] = useState(false);

  const csvQuery = () => {
    const q = new URLSearchParams();
    q.set('from', from);
    q.set('to', to);
    return q.toString();
  };

  const load = async () => {
    setLoading(true);
    try {
      const q = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const [s, t, p] = await Promise.all([
        api(`/reports/sales-period?${q}`),
        api(`/reports/top-products?${q}&limit=12`),
        api(`/reports/profit-estimate?${q}`),
      ]);
      setSalesReport(s);
      setTop(t);
      setProfit(p);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Relatórios</h1>
          <p>Vendas por período, ranking de produtos e lucro estimado.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
          {loading ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form-grid">
          <div className="field">
            <label>De</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="field">
            <label>Até</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={load} disabled={loading}>
            Gerar relatórios
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={async () => {
              try {
                await downloadCsv(`/reports/export/sales?${csvQuery()}`, `vendas_${from}_${to}.csv`);
              } catch (e) {
                push(e.message, 'err');
              }
            }}
          >
            CSV vendas
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={async () => {
              try {
                await downloadCsv(`/reports/export/top-products?${csvQuery()}&limit=200`, `ranking_${from}_${to}.csv`);
              } catch (e) {
                push(e.message, 'err');
              }
            }}
          >
            CSV ranking
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={async () => {
              try {
                await downloadCsv(`/reports/export/profit?${csvQuery()}`, `lucro_${from}_${to}.csv`);
              } catch (e) {
                push(e.message, 'err');
              }
            }}
          >
            CSV lucro
          </button>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <div className="card stat-card">
          <div className="label">Total vendido</div>
          <div className="value">R$ {Number(salesReport?.total || 0).toFixed(2).replace('.', ',')}</div>
          <div className="hint">{salesReport?.count || 0} vendas</div>
        </div>
        <div className="card stat-card">
          <div className="label">Receita (lucro)</div>
          <div className="value">R$ {Number(profit?.receita || 0).toFixed(2).replace('.', ',')}</div>
          <div className="hint">Período selecionado</div>
        </div>
        <div className="card stat-card">
          <div className="label">Lucro estimado</div>
          <div className="value">R$ {Number(profit?.lucro_estimado || 0).toFixed(2).replace('.', ',')}</div>
          <div className="hint">Com base no custo atual</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Vendas no período</strong>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Data</th>
                  <th>Cliente</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {(salesReport?.sales || []).length === 0 && (
                  <tr>
                    <td colSpan={4}>
                      <div className="empty">Sem dados.</div>
                    </td>
                  </tr>
                )}
                {(salesReport?.sales || []).map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{s.created_at?.replace('T', ' ').slice(0, 19)}</td>
                    <td>{s.customer_name || '—'}</td>
                    <td>R$ {Number(s.total).toFixed(2).replace('.', ',')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Produtos mais vendidos</strong>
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
                {top.length === 0 && (
                  <tr>
                    <td colSpan={3}>
                      <div className="empty">Sem dados.</div>
                    </td>
                  </tr>
                )}
                {top.map((r) => (
                  <tr key={r.product_id}>
                    <td>{r.name}</td>
                    <td>{Number(r.qty).toFixed(2)}</td>
                    <td>R$ {Number(r.revenue).toFixed(2).replace('.', ',')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <strong style={{ display: 'block', marginBottom: 8 }}>Detalhe do lucro estimado</strong>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Receita R$ {Number(profit?.receita || 0).toFixed(2).replace('.', ',')} − custo estimado R${' '}
          {Number(profit?.custo_estimado || 0).toFixed(2).replace('.', ',')} = lucro R${' '}
          {Number(profit?.lucro_estimado || 0).toFixed(2).replace('.', ',')}
        </p>
      </div>
    </div>
  );
}
