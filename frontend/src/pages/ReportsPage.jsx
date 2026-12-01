import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts';
import {
  TrendingUp, DollarSign, ShoppingCart, Percent, Calendar, RefreshCw, Award, Tag
} from 'lucide-react';
import { reportService } from '../services/reportService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatNumber } from '../utils/formatters';

const COLORS = ['#e11d48', '#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function ReportsPage() {
  const { showError } = useToast();

  const [dateRangePreset, setDateRangePreset] = useState('30days'); // 'today' | '7days' | 'month' | '30days' | 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applyPreset(dateRangePreset);
  }, [dateRangePreset]);

  const applyPreset = (preset) => {
    const today = new Date();
    const formatDateStr = (d) => d.toISOString().slice(0, 10);

    if (preset === 'today') {
      const dStr = formatDateStr(today);
      setStartDate(dStr);
      setEndDate(dStr);
      fetchReport(dStr, dStr);
    } else if (preset === '7days') {
      const past = new Date();
      past.setDate(past.getDate() - 7);
      const start = formatDateStr(past);
      const end = formatDateStr(today);
      setStartDate(start);
      setEndDate(end);
      fetchReport(start, end);
    } else if (preset === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const start = formatDateStr(firstDay);
      const end = formatDateStr(today);
      setStartDate(start);
      setEndDate(end);
      fetchReport(start, end);
    } else if (preset === '30days') {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      const start = formatDateStr(past);
      const end = formatDateStr(today);
      setStartDate(start);
      setEndDate(end);
      fetchReport(start, end);
    }
  };

  const fetchReport = async (start, end) => {
    try {
      setLoading(true);
      const data = await reportService.getSalesReport({
        startDate: start || startDate || null,
        endDate: end || endDate || null,
      });
      setReport(data);
    } catch (err) {
      showError('Error al generar reporte de ventas');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomFilter = () => {
    setDateRangePreset('custom');
    fetchReport(startDate, endDate);
  };

  const summary = report?.summary || {};
  const byDayData = (report?.byDay || []).map((d) => ({
    ...d,
    total: Number(d.total),
  }));
  const byPaymentData = (report?.byPaymentMethod || []).map((p) => ({
    name: p.metodo_pago,
    value: Number(p.monto),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Reportes y Estadísticas</h1>
          <p className="text-secondary text-sm">Rendimiento comercial, tendencias diarias y productos estrella</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => fetchReport(startDate, endDate)}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Preset Filters */}
      <div className="card" style={{ padding: 'var(--space-md)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              className={`btn btn-sm ${dateRangePreset === 'today' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDateRangePreset('today')}
            >
              Hoy
            </button>
            <button
              className={`btn btn-sm ${dateRangePreset === '7days' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDateRangePreset('7days')}
            >
              Últimos 7 días
            </button>
            <button
              className={`btn btn-sm ${dateRangePreset === 'month' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDateRangePreset('month')}
            >
              Este Mes
            </button>
            <button
              className={`btn btn-sm ${dateRangePreset === '30days' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setDateRangePreset('30days')}
            >
              Últimos 30 días
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              className="form-input form-input-sm"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span style={{ color: 'var(--text-tertiary)' }}>a</span>
            <input
              type="date"
              className="form-input form-input-sm"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={handleCustomFilter}>
              Consultar
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-primary-50)', color: 'var(--color-primary)' }}>
            <DollarSign />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Ventas Totales</div>
            <div className="stat-card-value">{formatCurrency(summary.ventas_total)}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-info-bg)', color: 'var(--color-info)' }}>
            <ShoppingCart />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Tickets Generados</div>
            <div className="stat-card-value">{formatNumber(summary.total_tickets)}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <TrendingUp />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Ticket Promedio</div>
            <div className="stat-card-value">{formatCurrency(summary.ticket_promedio)}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning)' }}>
            <Percent />
          </div>
          <div className="stat-card-info">
            <div className="stat-card-label">Descuentos Otorgados</div>
            <div className="stat-card-value">{formatCurrency(summary.descuentos_total)}</div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--space-md)' }}>
        
        {/* Chart 1: Sales by day */}
        <div className="card" style={{ padding: 'var(--space-md)' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '16px' }}>Ventas Diarias en el Periodo</h3>
          <div style={{ height: '280px', width: '100%' }}>
            {byDayData.length === 0 ? (
              <div className="empty-state" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                Sin ventas registradas en el periodo
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={byDayData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="fecha" stroke="#888" fontSize={11} />
                  <YAxis stroke="#888" fontSize={11} tickFormatter={(val) => `$${val}`} />
                  <Tooltip formatter={(value) => [formatCurrency(value), 'Total Venta']} />
                  <Line type="monotone" dataKey="total" stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Payment Methods Breakdown */}
        <div className="card" style={{ padding: 'var(--space-md)' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '16px' }}>Distribución por Forma de Pago</h3>
          <div style={{ height: '280px', width: '100%' }}>
            {byPaymentData.length === 0 ? (
              <div className="empty-state" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                Sin pagos en el periodo
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byPaymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {byPaymentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [formatCurrency(value), 'Monto']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top Selling Products & Category Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--space-md)' }}>
        
        {/* Top Products Table */}
        <div className="card" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Award size={18} color="var(--color-primary)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Top 10 Productos Más Vendidos</h3>
          </div>
          <table className="table" style={{ fontSize: '0.875rem' }}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th style={{ textAlign: 'center' }}>Unidades</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {report?.topProducts?.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>Sin ventas registradas</td>
                </tr>
              ) : (
                report?.topProducts?.map((tp, idx) => (
                  <tr key={tp.id}>
                    <td style={{ fontWeight: '600' }}>
                      <span style={{ color: 'var(--color-primary)', marginRight: '6px' }}>#{idx + 1}</span>
                      {tp.nombre}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{tp.categoria_nombre}</td>
                    <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{tp.unidades_vendidas}</td>
                    <td style={{ textAlign: 'right', fontWeight: '700' }}>{formatCurrency(tp.total_recaudado)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Categories Breakdown */}
        <div className="card" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Tag size={18} color="var(--color-secondary)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Ventas por Categoría</h3>
          </div>
          <table className="table" style={{ fontSize: '0.875rem' }}>
            <thead>
              <tr>
                <th>Categoría</th>
                <th style={{ textAlign: 'center' }}>Porciones</th>
                <th style={{ textAlign: 'right' }}>Total Recaudado</th>
              </tr>
            </thead>
            <tbody>
              {report?.byCategory?.length === 0 ? (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center', padding: '16px' }}>Sin datos</td>
                </tr>
              ) : (
                report?.byCategory?.map((cat) => (
                  <tr key={cat.categoria}>
                    <td style={{ fontWeight: '600' }}>{cat.categoria}</td>
                    <td style={{ textAlign: 'center' }}>{cat.unidades}</td>
                    <td style={{ textAlign: 'right', fontWeight: '700' }}>{formatCurrency(cat.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
