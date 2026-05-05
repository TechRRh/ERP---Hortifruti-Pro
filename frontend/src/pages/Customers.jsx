import { useEffect, useState } from 'react';
import { History, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { name: '', phone: '', email: '' };

export default function Customers() {
  const { push } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [histLoading, setHistLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api('/customers');
      setRows(data);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openHist = async (c) => {
    setHistoryCustomer(c);
    setHistLoading(true);
    try {
      const data = await api(`/customers/${c.id}/purchases`);
      setPurchases(data);
    } catch (e) {
      push(e.message, 'err');
    } finally {
      setHistLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        name: form.name,
        phone: form.phone || null,
        email: form.email || null,
      };
      if (modal === 'create') {
        await api('/customers', { method: 'POST', body: JSON.stringify(body) });
        push('Cliente criado');
      } else {
        await api(`/customers/${form.id}`, { method: 'PUT', body: JSON.stringify(body) });
        push('Cliente atualizado');
      }
      setModal(null);
      load();
    } catch (err) {
      push(err.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Excluir ${c.name}?`)) return;
    try {
      await api(`/customers/${c.id}`, { method: 'DELETE' });
      push('Cliente excluído');
      load();
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Clientes</h1>
          <p>Cadastro simples e histórico de compras por cliente.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm(empty); setModal('create'); }}>
          <Plus size={18} /> Novo cliente
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-inline">
            <span className="spinner" /> Carregando…
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>E-mail</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c.email || '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openHist(c)}>
                        <History size={14} /> Histórico
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setForm({ name: c.name, phone: c.phone || '', email: c.email || '', id: c.id });
                          setModal('edit');
                        }}
                      >
                        Editar
                      </button>{' '}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(c)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <h2>{modal === 'create' ? 'Novo cliente' : 'Editar cliente'}</h2>
            <form onSubmit={submit}>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Nome</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Telefone</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="field">
                  <label>E-mail</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyCustomer && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setHistoryCustomer(null)}>
          <div className="modal" style={{ width: 'min(720px,100%)' }} onMouseDown={(e) => e.stopPropagation()}>
            <h2>Histórico — {historyCustomer.name}</h2>
            {histLoading ? (
              <div className="loading-inline">
                <span className="spinner" /> Carregando…
              </div>
            ) : purchases.length === 0 ? (
              <div className="empty">Nenhuma compra registrada.</div>
            ) : (
              purchases.map((s) => (
                <div key={s.id} className="card" style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>Venda #{s.id}</div>
                      <div style={{ fontSize: 13, color: 'var(--muted)' }}>{s.created_at?.replace('T', ' ').slice(0, 19)}</div>
                    </div>
                    <div style={{ fontWeight: 800 }}>R$ {Number(s.total).toFixed(2).replace('.', ',')}</div>
                  </div>
                  <div className="table-wrap" style={{ marginTop: 10 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Qtd</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(s.items || []).map((it) => (
                          <tr key={it.id}>
                            <td>{it.product_name}</td>
                            <td>{Number(it.quantity).toFixed(2)}</td>
                            <td>R$ {Number(it.subtotal).toFixed(2).replace('.', ',')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setHistoryCustomer(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
