import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Stock from './pages/Stock';
import Sales from './pages/Sales';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Finance from './pages/Finance';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Audit from './pages/Audit';

function PrivateRoute({ children, adminOnly }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="produtos" element={<Products />} />
        <Route path="estoque" element={<Stock />} />
        <Route path="vendas" element={<Sales />} />
        <Route path="clientes" element={<Customers />} />
        <Route path="fornecedores" element={<Suppliers />} />
        <Route path="compras" element={<Purchases />} />
        <Route path="financeiro" element={<Finance />} />
        <Route path="relatorios" element={<Reports />} />
        <Route
          path="usuarios"
          element={
            <PrivateRoute adminOnly>
              <Users />
            </PrivateRoute>
          }
        />
        <Route
          path="auditoria"
          element={
            <PrivateRoute adminOnly>
              <Audit />
            </PrivateRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
