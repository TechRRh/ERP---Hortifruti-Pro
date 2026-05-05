import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, ShoppingBasket } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

export default function Sales() {
  const { push } = useToast();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([api('/products'), api('/customers')]);
        setProducts(p);
        setCustomers(c);
      } catch (e) {
        push(e.message, 'err');
      }
    })();
  }, [push]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return products;
    return products.filter((p) => p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s));
  }, [products, q]);

  const addToCart = (p) => {
    setCart((prev) => {
      const i = prev.findIndex((x) => x.product_id === p.id);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = { ...copy[i], quantity: copy[i].quantity + 1 };
        return copy;
      }
      return [...prev, { product_id: p.id, name: p.name, unit: p.unit, sale_price: p.sale_price, quantity: 1 }];
    });
    push(`${p.name} adicionado`);
  };

  const bump = (productId, delta) => {
    setCart((prev) => {
      const next = prev
        .map((line) =>
          line.product_id === productId ? { ...line, quantity: Math.max(0, line.quantity + delta) } : line
        )
        .filter((line) => line.quantity > 0);
      return next;
    });
  };

  const total = useMemo(
    () => cart.reduce((acc, l) => acc + l.quantity * l.sale_price, 0),
    [cart]
  );

  const checkout = async () => {
    if (cart.length === 0) {
      push('Carrinho vazio', 'err');
      return;
    }
    try {
      await api('/sales', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: customerId ? Number(customerId) : null,
          items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })),
        }),
      });
      push('Venda finalizada');
      setCart([]);
      setCustomerId('');
      const p = await api('/products');
      setProducts(p);
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Vendas (PDV)</h1>
          <p>Selecione itens, revise o total e finalize a venda.</p>
        </div>
      </div>

      <div className="split">
        <div>
          <div className="toolbar" style={{ marginBottom: 12 }}>
            <input
              placeholder="Buscar produto ou categoria…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{
                flex: 1,
                minWidth: 200,
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--glass-border)',
                background: 'rgba(0,0,0,0.25)',
                color: 'var(--text)',
              }}
            />
          </div>
          <div className="product-grid">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                className="card product-tile"
                onClick={() => addToCart(p)}
                style={{ textAlign: 'left', border: '1px solid var(--glass-border)' }}
              >
                <h3>{p.name}</h3>
                <div className="product-meta">
                  {p.category} · {p.unit}
                </div>
                <div className="price-tag">
                  R$ {Number(p.sale_price).toFixed(2).replace('.', ',')} · est.{' '}
                  <span className={p.stock <= 15 ? 'pill pill-warn' : 'pill pill-soft'} style={{ fontSize: 11 }}>
                    {Number(p.stock).toFixed(2)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="card cart-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <ShoppingBasket size={18} />
            <strong>Carrinho</strong>
          </div>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Cliente (opcional)</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Consumidor final</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="cart-lines">
            {cart.length === 0 && <div className="empty">Nenhum item.</div>}
            {cart.map((line) => (
              <div key={line.product_id} className="cart-line">
                <div>
                  <div style={{ fontWeight: 600 }}>{line.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    R$ {Number(line.sale_price).toFixed(2).replace('.', ',')} / {line.unit}
                  </div>
                  <div className="cart-controls" style={{ marginTop: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => bump(line.product_id, -1)}>
                      <Minus size={14} />
                    </button>
                    <span style={{ minWidth: 36, textAlign: 'center' }}>{Number(line.quantity).toFixed(2)}</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => bump(line.product_id, 1)}>
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ fontWeight: 700 }}>
                  R$ {(line.quantity * line.sale_price).toFixed(2).replace('.', ',')}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ color: 'var(--muted)' }}>Total</span>
            <strong style={{ fontSize: 18 }}>R$ {total.toFixed(2).replace('.', ',')}</strong>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={checkout}>
            Finalizar venda
          </button>
        </div>
      </div>
    </div>
  );
}
