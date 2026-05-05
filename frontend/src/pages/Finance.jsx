import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function Finance() {
  const { push } = useToast();
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(todayISO);
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');

  const query = useMemo(() => {
    const q = new URLSearchParams();
    q.set('from', from);
    q.set('to', to);
    return q.toString();
  }, [from, to]);

  const load = async () => {
    setLoading(true);
    try {
      const [s, t] = await Promise.all([
        api(`/finance/summary?${query}`),
        api(`/finance/transactions?${query}&limit=300`),
      ]);
      setSummary(s);
      setRows(t);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [from, to]);

  const addExpense = async (e) => {
    e.preventDefault();
    try {
      await api('/finance/expense', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(amount), description: desc }),
      });
      push('Saída registrada');
      setAmount('');
      setDesc('');
      load();
    } catch (err) {
      push(err.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Financeiro</h1>
          <p>Entradas automáticas das vendas, saídas manuais e fluxo de caixa.</p>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <div className="card stat-card">
          <div className="label">Entradas no período</div>
          <div className="value" style={{ color: '#86efac' }}>
            R$ {Number(summary?.entradas || 0).toFixed(2).replace('.', ',')}
          </div>
          <div className="hint">
            <ArrowUpRight size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> Vendas e receitas
          </div>
        </div>
        <div className="card stat-card">
          <div className="label">Saídas no período</div>
          <div className="value" style={{ color: '#fecaca' }}>
            R$ {Number(summary?.saidas || 0).toFixed(2).replace('.', ',')}
          </div>
          <div className="hint">
            <ArrowDownRight size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> Despesas manuais
          </div>
        </div>
        <div className="card stat-card">
          <div className="label">Saldo estimado</div>
          <div className="value">R$ {Number(summary?.saldo || 0).toFixed(2).replace('.', ',')}</div>
          <div className="hint">Entradas − saídas</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Filtro de período</strong>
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
        </div>
        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Registrar saída manual</strong>
          <form onSubmit={addExpense}>
            <div className="form-grid">
              <div className="field">
                <label>Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Descrição</label>
                <input value={desc} onChange={(e) => setDesc(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
              Lançar saída
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <strong style={{ display: 'block', marginBottom: 12 }}>Lançamentos</strong>
        {loading ? (
          <div className="loading-inline">
            <span className="spinner" /> Carregando…
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Descrição</th>
                  <th>Usuário</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.created_at?.replace('T', ' ').slice(0, 19)}</td>
                    <td>
                      {r.type === 'entrada' ? (
                        <span className="pill pill-ok">entrada</span>
                      ) : (
                        <span className="pill pill-warn">saída</span>
                      )}
                    </td>
                    <td>R$ {Number(r.amount).toFixed(2).replace('.', ',')}</td>
                    <td>{r.description}</td>
                    <td>{r.user_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
