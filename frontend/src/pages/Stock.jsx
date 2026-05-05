import { useEffect, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

export default function Stock() {
  const { push } = useToast();
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [p, m] = await Promise.all([api('/products'), api('/stock/movements?limit=80')]);
      setProducts(p);
      setMovements(m);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitEntry = async (e) => {
    e.preventDefault();
    try {
      await api('/stock/entry', {
        method: 'POST',
        body: JSON.stringify({
          product_id: Number(productId),
          quantity: Number(quantity),
          note: note || undefined,
        }),
      });
      push('Entrada registrada');
      setQuantity('');
      setNote('');
      loadAll();
    } catch (err) {
      push(err.message, 'err');
    }
  };

  const low = products.filter((p) => p.stock <= 15);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Estoque</h1>
          <p>Entrada manual de mercadorias e histórico de movimentações.</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <ArrowDownToLine size={18} />
            <strong>Entrada de produtos</strong>
          </div>
          <form onSubmit={submitEntry}>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>Produto</label>
              <select value={productId} onChange={(e) => setProductId(e.target.value)} required>
                <option value="">Selecione</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — estoque {Number(p.stock).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Quantidade</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Observação</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="NF, fornecedor…" />
              </div>
            </div>
            <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>
              Registrar entrada
            </button>
          </form>
        </div>

        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Itens em alerta</strong>
          {low.length === 0 ? (
            <p style={{ color: 'var(--muted)', margin: 0 }}>Nenhum produto abaixo do limite.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--muted)' }}>
              {low.map((p) => (
                <li key={p.id}>
                  {p.name}: <span className="pill pill-warn">{Number(p.stock).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <strong style={{ display: 'block', marginBottom: 12 }}>Movimentações recentes</strong>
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
                  <th>Produto</th>
                  <th>Tipo</th>
                  <th>Qtd</th>
                  <th>Obs.</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{m.created_at?.replace('T', ' ').slice(0, 19)}</td>
                    <td>{m.product_name}</td>
                    <td>
                      {m.movement_type === 'entrada' && <span className="pill pill-ok">entrada</span>}
                      {m.movement_type === 'saida_venda' && <span className="pill pill-soft">venda</span>}
                      {m.movement_type === 'ajuste' && <span className="pill pill-warn">ajuste</span>}
                    </td>
                    <td>{Number(m.quantity).toFixed(2)}</td>
                    <td>{m.note || '—'}</td>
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
