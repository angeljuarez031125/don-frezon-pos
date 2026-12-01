import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import UsersPage from '../pages/UsersPage';
import CategoriesPage from '../pages/CategoriesPage';
import ProductsPage from '../pages/ProductsPage';
import SuppliesPage from '../pages/SuppliesPage';
import RecipesPage from '../pages/RecipesPage';
import POSPage from '../pages/POSPage';
import SalesPage from '../pages/SalesPage';
import CashRegisterPage from '../pages/CashRegisterPage';
import InventoryPage from '../pages/InventoryPage';
import PurchasesPage from '../pages/PurchasesPage';
import CustomersPage from '../pages/CustomersPage';
import ReportsPage from '../pages/ReportsPage';
import SettingsPage from '../pages/SettingsPage';
import AuditPage from '../pages/AuditPage';
import { ROLES } from '../utils/constants';

export default function AppRouter() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container" style={{ minHeight: '100vh' }}>
        <div className="spinner spinner-lg" />
        <p>Cargando Don Frezón...</p>
      </div>
    );
  }

  return (
    <Routes>
      {/* Auth Routes */}
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to="/" replace />
          ) : (
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          )
        }
      />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />

        {/* Punto de Venta (Terminal POS) */}
        <Route path="pos" element={<POSPage />} />

        {/* Ventas e Historial */}
        <Route path="ventas" element={<SalesPage />} />

        {/* Control de Caja y Arqueos */}
        <Route path="caja" element={<CashRegisterPage />} />

        {/* Catálogo */}
        <Route path="categorias" element={<CategoriesPage />} />
        <Route path="productos" element={<ProductsPage />} />
        <Route path="insumos" element={<SuppliesPage />} />
        <Route path="recetas" element={<RecipesPage />} />

        {/* Inventario y Compras */}
        <Route path="inventario" element={<InventoryPage />} />
        <Route path="compras" element={<PurchasesPage />} />

        {/* Clientes */}
        <Route path="clientes" element={<CustomersPage />} />

        {/* Reportes & Estadísticas — ADMIN y ENCARGADO */}
        <Route
          path="reportes"
          element={
            <ProtectedRoute roles={[ROLES.ADMIN, ROLES.ENCARGADO]}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        {/* Usuarios — ADMIN only */}
        <Route
          path="usuarios"
          element={
            <ProtectedRoute roles={[ROLES.ADMIN]}>
              <UsersPage />
            </ProtectedRoute>
          }
        />

        {/* Auditoría — ADMIN only */}
        <Route
          path="auditoria"
          element={
            <ProtectedRoute roles={[ROLES.ADMIN]}>
              <AuditPage />
            </ProtectedRoute>
          }
        />

        {/* Configuración del Sistema — ADMIN only */}
        <Route
          path="configuracion"
          element={
            <ProtectedRoute roles={[ROLES.ADMIN]}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Placeholder para pedidos si se usa en mostrador */}
        <Route path="pedidos" element={<PlaceholderPage title="Pedidos de Mostrador" />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function PlaceholderPage({ title }) {
  return (
    <div>
      <div className="page-header">
        <h1>{title}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <h3>{title}</h3>
            <p>Módulo complementario en desarrollo.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
