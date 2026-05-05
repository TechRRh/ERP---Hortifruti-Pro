import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { username: '', password: '', role: 'operator' };

export default function Users() {
  const { push } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api('/users');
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
      await api('/users', { method: 'POST', body: JSON.stringify(form) });
      push('Usuário criado');
      setModal(false);
      setForm(empty);
      load();
    } catch (err) {
      push(err.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Excluir usuário ${u.username}?`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' });
      push('Usuário removido');
      load();
    } catch (e) {
      push(e.message, 'err');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Usuários</h1>
          <p>Apenas administradores gerenciam contas e perfis.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setForm(empty); setModal(true); }}>
          <Plus size={18} /> Novo usuário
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
                  <th>Usuário</th>
                  <th>Perfil</th>
                  <th>Criado em</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.role === 'admin' ? 'Administrador' : 'Operador'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{u.created_at?.replace('T', ' ').slice(0, 19)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(u)}>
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
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <h2>Novo usuário</h2>
            <form onSubmit={submit}>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Login</label>
                <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
              </div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Senha</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Perfil</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="operator">Operador</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Salvando…' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
