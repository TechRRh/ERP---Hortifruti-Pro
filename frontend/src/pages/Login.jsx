import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { loginRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { isAuthenticated, login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await loginRequest(username, password);
      login(data);
      push('Login realizado com sucesso');
      navigate('/');
    } catch (err) {
      push(err.message || 'Erro ao entrar', 'err');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="card login-card">
        <div className="login-brand">
          <div className="brand-icon">
            <Leaf size={22} />
          </div>
          <div>
            <div className="brand-title">ERP Hortifruti Pro</div>
            <div className="brand-sub">Acesse com suas credenciais</div>
          </div>
        </div>
        <form onSubmit={onSubmit}>
          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="user">Usuário</label>
            <input
              id="user"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="field" style={{ marginBottom: 16 }}>
            <label htmlFor="pass">Senha</label>
            <input
              id="pass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 13, color: 'var(--muted)' }}>
          Dados de teste: admin / admin123 ou operador / operador123
        </p>
      </div>
    </div>
  );
}
