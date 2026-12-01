import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NAV_ITEMS } from '../utils/constants';
import { getInitials } from '../utils/formatters';
import {
  LayoutDashboard, ShoppingCart, Receipt, ClipboardList, Users,
  Package, Tag, Boxes, ChefHat, Warehouse, ShoppingBag, Banknote,
  BarChart3, UserCog, Shield, Settings, LogOut, Menu, X,
} from 'lucide-react';

/**
 * Icon mapping from string names to Lucide components.
 */
const iconMap = {
  LayoutDashboard, ShoppingCart, Receipt, ClipboardList, Users,
  Package, Tag, Boxes, ChefHat, Warehouse, ShoppingBag, Banknote,
  BarChart3, UserCog, Shield, Settings,
};

export default function MainLayout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  /**
   * Filter nav items based on user role.
   */
  const filteredNav = NAV_ITEMS.map((section) => ({
    ...section,
    items: section.items.filter((item) => hasRole(...item.roles)),
  })).filter((section) => section.items.length > 0);

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">🍓</div>
          <div>
            <h1>Don Frezón</h1>
            <span>Sistema POS</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {filteredNav.map((section) => (
            <div key={section.section}>
              <div className="sidebar-section-title">{section.section}</div>
              {section.items.map((item) => {
                const Icon = iconMap[item.icon];
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? 'active' : ''}`
                    }
                    onClick={() => setSidebarOpen(false)}
                  >
                    {Icon && <Icon />}
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {getInitials(user?.nombre)}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.nombre}</div>
            <div className="sidebar-user-role">{user?.rol}</div>
          </div>
          <button
            className="btn-icon btn-ghost"
            onClick={handleLogout}
            title="Cerrar sesión"
            style={{ color: 'var(--text-sidebar)' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="main-header">
          <div className="main-header-left">
            <button
              className="mobile-menu-btn btn-icon btn-ghost"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Menú"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
          <div className="main-header-right">
            <span className="text-sm text-secondary">
              {new Date().toLocaleDateString('es-MX', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </header>
        <main className="main-body">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
