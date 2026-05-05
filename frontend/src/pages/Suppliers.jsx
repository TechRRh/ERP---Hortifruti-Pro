import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { name: '', phone: '', email: '', notes: '' };

export default function Suppliers() {
  const { push } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api('/suppliers');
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

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        name: form.name,
        phone: form.phone || null,
        email: form.email || null,
        notes: form.notes || null,
      };
      if (modal === 'create') {
        await api('/suppliers', { method: 'POST', body: JSON.stringify(body) });
        push('Fornecedor criado');
      } else {
        await api(`/suppliers/${form.id}`, { method: 'PUT', body: JSON.stringify(body) });
        push('Fornecedor atualizado');
      }
      setModal(null);
      load();
    } catch (err) {
      push(err.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Excluir ${s.name}?`)) return;
    try {
      await api(`/suppliers/${s.id}`, { method: 'DELETE' });
      push('Fornecedor excluído');
      load();
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Fornecedores</h1>
          <p>Cadastro básico para contatos e observações.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm(empty); setModal('create'); }}>
          <Plus size={18} /> Novo fornecedor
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
                  <th>Observações</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.phone || '—'}</td>
                    <td>{s.email || '—'}</td>
                    <td style={{ maxWidth: 220 }}>{s.notes || '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setForm({
                            name: s.name,
                            phone: s.phone || '',
                            email: s.email || '',
                            notes: s.notes || '',
                            id: s.id,
                          });
                          setModal('edit');
                        }}
                      >
                        Editar
                      </button>{' '}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(s)}>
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
            <h2>{modal === 'create' ? 'Novo fornecedor' : 'Editar fornecedor'}</h2>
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
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Observações</label>
                <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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
