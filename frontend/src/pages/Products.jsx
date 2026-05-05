import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const emptyForm = {
  name: '',
  category: '',
  unit: 'kg',
  cost_price: '',
  sale_price: '',
  stock: '',
};

export default function Products() {
  const { push } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api('/products');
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

  const openCreate = () => {
    setForm(emptyForm);
    setModal('create');
  };

  const openEdit = (p) => {
    setForm({
      name: p.name,
      category: p.category,
      unit: p.unit,
      cost_price: String(p.cost_price),
      sale_price: String(p.sale_price),
      stock: String(p.stock),
      id: p.id,
    });
    setModal('edit');
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        name: form.name,
        category: form.category,
        unit: form.unit,
        cost_price: Number(form.cost_price),
        sale_price: Number(form.sale_price),
        stock: form.stock === '' ? undefined : Number(form.stock),
      };
      if (modal === 'create') {
        await api('/products', { method: 'POST', body: JSON.stringify(body) });
        push('Produto criado');
      } else {
        await api(`/products/${form.id}`, { method: 'PUT', body: JSON.stringify(body) });
        push('Produto atualizado');
      }
      setModal(null);
      load();
    } catch (err) {
      push(err.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Excluir ${p.name}?`)) return;
    try {
      await api(`/products/${p.id}`, { method: 'DELETE' });
      push('Produto excluído');
      load();
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Produtos</h1>
          <p>Cadastro completo com custo, venda e estoque atual.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} /> Novo produto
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
                  <th>Categoria</th>
                  <th>Unidade</th>
                  <th>Custo</th>
                  <th>Venda</th>
                  <th>Estoque</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className={p.stock <= 15 ? 'row-low' : ''}>
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>{p.unit === 'kg' ? 'kg' : 'unidade'}</td>
                    <td>R$ {Number(p.cost_price).toFixed(2).replace('.', ',')}</td>
                    <td>R$ {Number(p.sale_price).toFixed(2).replace('.', ',')}</td>
                    <td>{Number(p.stock).toFixed(2)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>
                        <Pencil size={14} /> Editar
                      </button>{' '}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(p)}>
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
            <h2>{modal === 'create' ? 'Novo produto' : 'Editar produto'}</h2>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="field">
                  <label>Nome</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="field">
                  <label>Categoria</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Unidade</label>
                  <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                    <option value="kg">kg</option>
                    <option value="unidade">unidade</option>
                  </select>
                </div>
                <div className="field">
                  <label>Preço custo</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.cost_price}
                    onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Preço venda</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sale_price}
                    onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Estoque atual</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    required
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
    </div>
  );
}
