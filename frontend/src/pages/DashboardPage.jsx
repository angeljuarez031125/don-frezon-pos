import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES, ROUTES } from '../utils/constants';
import {
  ShoppingCart, DollarSign, TrendingUp, Package, AlertTriangle,
  RefreshCw, ArrowRight, Banknote, ShoppingBag, Eye
} from 'lucide-react';
import { reportService } from '../services/reportService';
import { formatCurrency, formatNumber, formatDateTime } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await reportService.getDashboard();
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const today = data?.today || { total: 0, count: 0, avgTicket: 0 };
  const yesterday = data?.yesterday || { total: 0, count: 0 };
  const lowSupplies = data?.lowSupplies || { count: 0, items: [] };
  const recentSales = data?.recentSales || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Panel de Control</h1>
          <p className="text-secondary text-sm">
            Bienvenido de nuevo, {user?.nombre} • {user?.rol}
          </p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={fetchDashboard}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Quick Action Bar */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Link to={ROUTES.POS} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShoppingCart size={18} /> Ir al Punto de Venta (Cobrar)
        </Link>
        <Link to={ROUTES.CASH_REGISTER} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Banknote size={18} /> Control de Caja y Arqueos
        </Link>
        <Link to={ROUTES.PURCHASES} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShoppingBag size={18} /> Registrar Compra de Insumos
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-primary-50)', color: 'var(--color-primary)' }}>
            <DollarSign />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Ventas de Hoy</div>
            <div className="stat-card-value">{formatCurrency(today.total)}</div>
            <div className="stat-card-change" style={{ fontSize: '0.8rem' }}>
              Ayer: {formatCurrency(yesterday.total)}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-info-bg)', color: 'var(--color-info)' }}>
            <ShoppingCart />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Tickets de Hoy</div>
            <div className="stat-card-value">{formatNumber(today.count)}</div>
            <div className="stat-card-change" style={{ fontSize: '0.8rem' }}>
              Ayer: {formatNumber(yesterday.count)}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <TrendingUp />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Ticket Promedio</div>
            <div className="stat-card-value">{formatCurrency(today.avgTicket)}</div>
            <div className="stat-card-change text-secondary" style={{ fontSize: '0.8rem' }}>Venta media por orden</div>
          </div>
        </div>

        <div className="stat-card" style={lowSupplies.count > 0 ? { border: '1px solid var(--color-warning)' } : {}}>
          <div className="stat-card-icon" style={{ background: 'var(--color-warning-bg)', color: 'hsl(30, 90%, 35%)' }}>
            <AlertTriangle />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Insumos con Stock Bajo</div>
            <div className="stat-card-value" style={{ color: lowSupplies.count > 0 ? 'var(--color-warning)' : 'inherit' }}>
              {lowSupplies.count}
            </div>
            <Link to={ROUTES.INVENTORY} style={{ fontSize: '0.8rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '2px', marginTop: '2px' }}>
              Revisar inventario <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* Grid: Low Stock Warnings & Recent Sales */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 'var(--space-md)' }}>
        
        {/* Recent Sales Card */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Últimas Ventas Registradas</h3>
            <Link to={ROUTES.SALES} className="btn btn-ghost btn-sm" style={{ color: 'var(--color-primary)' }}>
              Ver todas <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-responsive">
            <table className="table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Hora</th>
                  <th>Cajero</th>
                  <th>Total</th>
                  <th>Estatus</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: 'var(--space-lg)', color: 'var(--text-secondary)' }}>
                      Sin ventas recientes
                    </td>
                  </tr>
                ) : (
                  recentSales.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: '700', color: 'var(--color-primary)' }}>{s.folio}</td>
                      <td>{formatDateTime(s.created_at)}</td>
                      <td>{s.usuario_nombre}</td>
                      <td style={{ fontWeight: '700' }}>{formatCurrency(s.total)}</td>
                      <td>
                        <span className={`badge ${s.estatus === 'COMPLETADA' ? 'badge-success' : 'badge-danger'}`}>
                          {s.estatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Supplies Alert Card */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={18} color="var(--color-warning)" />
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Alertas de Insumos Críticos</h3>
            </div>
            <Link to={ROUTES.INVENTORY} className="btn btn-ghost btn-sm" style={{ color: 'var(--color-primary)' }}>
              Ver todos <ArrowRight size={14} />
            </Link>
          </div>

          <div className="table-responsive">
            <table className="table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th>Stock Actual</th>
                  <th>Stock Mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {lowSupplies.items.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: 'var(--space-lg)', color: 'var(--color-success)' }}>
                      ✅ Todos los insumos tienen niveles adecuados
                    </td>
                  </tr>
                ) : (
                  lowSupplies.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: '600' }}>{item.nombre}</td>
                      <td style={{ fontWeight: '700', color: 'var(--color-danger)' }}>
                        {item.stock_actual} {item.unidad_medida}
                      </td>
                      <td>{item.stock_minimo} {item.unidad_medida}</td>
                      <td>
                        <span className="badge badge-warning">Reponer</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
