import { useEffect, useState } from 'react';
import { Minus, Plus, ClipboardList } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

export default function Purchases() {
  const { push } = useToast();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState([]);
  const [pickProduct, setPickProduct] = useState('');
  const [pickQty, setPickQty] = useState('1');
  const [pickCost, setPickCost] = useState('');
  const [list, setList] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, s, recent] = await Promise.all([
          api('/products'),
          api('/suppliers'),
          api('/purchases?limit=40'),
        ]);
        setProducts(p);
        setSuppliers(s);
        setList(recent);
      } catch (e) {
        push(e.message, 'err');
      } finally {
        setLoadingList(false);
      }
    })();
  }, [push]);

  const addLine = () => {
    if (!pickProduct || !pickQty || pickCost === '') {
      push('Selecione produto, quantidade e custo unitário', 'err');
      return;
    }
    const pr = products.find((x) => x.id === Number(pickProduct));
    if (!pr) return;
    const qty = Number(pickQty);
    const uc = Number(pickCost);
    if (qty <= 0 || uc < 0) {
      push('Quantidade e custo inválidos', 'err');
      return;
    }
    setLines((prev) => {
      const i = prev.findIndex((l) => l.product_id === pr.id);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = {
          ...copy[i],
          quantity: copy[i].quantity + qty,
          unit_cost: uc,
          subtotal: Math.round((copy[i].quantity + qty) * uc * 100) / 100,
        };
        return copy;
      }
      return [
        ...prev,
        {
          product_id: pr.id,
          name: pr.name,
          unit: pr.unit,
          quantity: qty,
          unit_cost: uc,
          subtotal: Math.round(qty * uc * 100) / 100,
        },
      ];
    });
    setPickQty('1');
    setPickCost('');
    push('Linha adicionada');
  };

  const bump = (productId, delta) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.product_id === productId
            ? {
                ...l,
                quantity: Math.max(0, l.quantity + delta),
                subtotal: Math.round(Math.max(0, l.quantity + delta) * l.unit_cost * 100) / 100,
              }
            : l
        )
        .filter((l) => l.quantity > 0)
    );
  };

  const setCostLine = (productId, uc) => {
    const v = Number(uc);
    setLines((prev) =>
      prev.map((l) =>
        l.product_id === productId
          ? {
              ...l,
              unit_cost: v,
              subtotal: Math.round(l.quantity * v * 100) / 100,
            }
          : l
      )
    );
  };

  const total = lines.reduce((acc, l) => acc + l.quantity * l.unit_cost, 0);

  const submit = async () => {
    if (lines.length === 0) {
      push('Adicione itens à compra', 'err');
      return;
    }
    try {
      await api('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: supplierId ? Number(supplierId) : null,
          note: note || null,
          items: lines.map((l) => ({
            product_id: l.product_id,
            quantity: l.quantity,
            unit_cost: l.unit_cost,
          })),
        }),
      });
      push('Compra registrada. Custo médio dos produtos atualizado.');
      setLines([]);
      setNote('');
      setSupplierId('');
      const p = await api('/products');
      setProducts(p);
      const recent = await api('/purchases?limit=40');
      setList(recent);
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Compras</h1>
          <p>Registro de entrada com fornecedor e custo unitário. O custo médio ponderado do produto é recalculado automaticamente.</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <ClipboardList size={18} />
            <strong>Nova compra</strong>
          </div>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Fornecedor (opcional)</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">—</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Observação</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="NF, pedido…" />
          </div>
          <div className="form-grid" style={{ marginBottom: 12 }}>
            <div className="field">
              <label>Produto</label>
              <select value={pickProduct} onChange={(e) => setPickProduct(e.target.value)}>
                <option value="">Selecione</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — est. {Number(p.stock).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Quantidade</label>
              <input type="number" step="0.01" min="0.01" value={pickQty} onChange={(e) => setPickQty(e.target.value)} />
            </div>
            <div className="field">
              <label>Custo unitário (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={pickCost}
                onChange={(e) => setPickCost(e.target.value)}
                placeholder="0,00"
              />
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={addLine}>
            Adicionar à compra
          </button>

          <div style={{ marginTop: 18 }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Itens</strong>
            {lines.length === 0 ? (
              <p style={{ color: 'var(--muted)', margin: 0 }}>Nenhum item.</p>
            ) : (
              lines.map((l) => (
                <div key={l.product_id} className="cart-line" style={{ flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontWeight: 600 }}>{l.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{l.unit}</div>
                    <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => bump(l.product_id, -0.5)}>
                        <Minus size={14} />
                      </button>
                      <span>{Number(l.quantity).toFixed(2)}</span>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => bump(l.product_id, 0.5)}>
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 0, width: 120 }}>
                    <label style={{ fontSize: 11 }}>Custo un.</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={l.unit_cost}
                      onChange={(e) => setCostLine(l.product_id, e.target.value)}
                    />
                  </div>
                  <div style={{ fontWeight: 700, alignSelf: 'center' }}>
                    R$ {Number(l.subtotal).toFixed(2).replace('.', ',')}
                  </div>
                </div>
              ))
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
            <span style={{ color: 'var(--muted)' }}>Total da compra</span>
            <strong>R$ {total.toFixed(2).replace('.', ',')}</strong>
          </div>
          <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 12 }} onClick={submit}>
            Finalizar compra
          </button>
        </div>

        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Últimas compras</strong>
          {loadingList ? (
            <div className="loading-inline">
              <span className="spinner" /> Carregando…
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Fornecedor</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((row) => (
                    <tr key={row.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                        {row.created_at?.replace('T', ' ').slice(0, 16)}
                      </td>
                      <td>{row.supplier_name || '—'}</td>
                      <td>R$ {Number(row.total).toFixed(2).replace('.', ',')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
