import React, { useState, useEffect } from 'react';
import {
  Search, Eye, XCircle, Printer, RefreshCw, Filter, Calendar, Receipt, AlertTriangle
} from 'lucide-react';
import { saleService } from '../services/saleService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function SalesPage() {
  const { hasRole } = useAuth();
  const { showSuccess, showError } = useToast();

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchFolio, setSearchFolio] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Selected sale for detail / reprint modal
  const [selectedSale, setSelectedSale] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Cancel sale modal
  const [cancelModalSale, setCancelModalSale] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  useEffect(() => {
    fetchSales();
  }, [selectedStatus]);

  const fetchSales = async () => {
    try {
      setLoading(true);
      const data = await saleService.getAll({
        folio: searchFolio || null,
        estatus: selectedStatus || null,
        startDate: startDate || null,
        endDate: endDate || null,
        limit: 100,
      });
      setSales(data || []);
    } catch (err) {
      showError('Error al cargar historial de ventas');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (id) => {
    try {
      setLoadingDetail(true);
      const data = await saleService.getById(id);
      setSelectedSale(data);
    } catch (err) {
      showError('Error al cargar detalle de venta');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      showError('Debes ingresar un motivo');
      return;
    }
    try {
      setSubmittingCancel(true);
      await saleService.cancel(cancelModalSale.id, cancelReason);
      showSuccess(`Venta ${cancelModalSale.folio} cancelada y stock restituido`);
      setCancelModalSale(null);
      setCancelReason('');
      fetchSales();
      if (selectedSale?.id === cancelModalSale.id) {
        setSelectedSale(null);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cancelar la venta');
    } finally {
      setSubmittingCancel(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Page Title */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Historial de Ventas</h1>
          <p className="text-secondary text-sm">Consulta de tickets, folios y cancelaciones con auditoría</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={fetchSales}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: 'var(--space-md)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-sm)', alignItems: 'flex-end' }}>
          <div>
            <label className="form-label">Buscar Folio:</label>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '32px' }}
                placeholder="Ej. DF-2026..."
                value={searchFolio}
                onChange={(e) => setSearchFolio(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="form-label">Estatus:</label>
            <select className="form-input" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
              <option value="">Todos los estatus</option>
              <option value="COMPLETADA">Completada</option>
              <option value="CANCELADA">Cancelada</option>
            </select>
          </div>

          <div>
            <label className="form-label">Desde:</label>
            <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div>
            <label className="form-label">Hasta:</label>
            <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>

          <div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={fetchSales}>
              Filtrar
            </button>
          </div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha y Hora</th>
                <th>Cajero</th>
                <th>Cliente</th>
                <th>Método de Pago</th>
                <th>Total</th>
                <th>Estatus</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
                    <div className="spinner" style={{ margin: '0 auto 8px auto' }} />
                    <p>Cargando ventas...</p>
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                    No se encontraron registros de ventas
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr key={sale.id}>
                    <td style={{ fontWeight: '700', color: 'var(--color-primary)' }}>{sale.folio}</td>
                    <td style={{ fontSize: '0.875rem' }}>{formatDateTime(sale.created_at)}</td>
                    <td>{sale.usuario_nombre}</td>
                    <td>{sale.cliente_nombre || <span className="text-secondary">Público general</span>}</td>
                    <td>
                      <span className="badge badge-secondary" style={{ fontSize: '0.75rem' }}>
                        {sale.metodos_pago || 'EFECTIVO'}
                      </span>
                    </td>
                    <td style={{ fontWeight: '700' }}>{formatCurrency(sale.total)}</td>
                    <td>
                      {sale.estatus === 'COMPLETADA' ? (
                        <span className="badge badge-success">Completada</span>
                      ) : (
                        <span className="badge badge-danger">Cancelada</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button
                          className="btn-icon btn-sm"
                          title="Ver ticket / Detalle"
                          onClick={() => handleOpenDetail(sale.id)}
                        >
                          <Eye size={16} />
                        </button>
                        {sale.estatus === 'COMPLETADA' && hasRole(ROLES.ADMIN, ROLES.ENCARGADO) && (
                          <button
                            className="btn-icon btn-sm text-danger"
                            title="Cancelar venta"
                            onClick={() => setCancelModalSale(sale)}
                          >
                            <XCircle size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Sale Detail & Reprint */}
      {selectedSale && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: 'var(--space-lg)', position: 'relative' }}>
            <button
              onClick={() => setSelectedSale(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              ✕
            </button>

            <h3 style={{ marginBottom: '8px' }}>Detalle de Venta</h3>

            <div style={{ border: '1px dashed #ccc', padding: '12px', background: '#fafafa', borderRadius: '4px', marginBottom: '16px', fontSize: '13px' }}>
              <div style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: '6px' }}>🍓 DON FREZÓN 🍓</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span>Folio: <strong>{selectedSale.folio}</strong></span>
                <span>{selectedSale.estatus}</span>
              </div>
              <div style={{ marginBottom: '8px', color: 'var(--text-secondary)' }}>
                {formatDateTime(selectedSale.created_at)}
              </div>
              <div>Cajero: {selectedSale.usuario_nombre}</div>
              {selectedSale.cliente_nombre && <div>Cliente: {selectedSale.cliente_nombre}</div>}
              {selectedSale.notas && <div style={{ fontStyle: 'italic', color: '#666' }}>Notas: {selectedSale.notas}</div>}

              {selectedSale.estatus === 'CANCELADA' && (
                <div className="alert alert-danger" style={{ margin: '8px 0', padding: '6px', fontSize: '12px' }}>
                  <strong>Cancelada por:</strong> {selectedSale.cancelado_por_nombre}<br />
                  <strong>Motivo:</strong> {selectedSale.motivo_cancelacion}
                </div>
              )}

              <hr style={{ margin: '8px 0', borderColor: '#ddd' }} />

              <table style={{ width: '100%', fontSize: '12px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #ddd' }}>
                    <th>Cant</th>
                    <th>Producto</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.items?.map((it) => (
                    <tr key={it.id}>
                      <td>{it.cantidad}x</td>
                      <td>{it.producto_nombre}</td>
                      <td style={{ textAlign: 'right' }}>{formatCurrency(it.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <hr style={{ margin: '8px 0', borderColor: '#ddd' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>{formatCurrency(selectedSale.subtotal)}</span>
              </div>
              {Number(selectedSale.descuento) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Descuento:</span>
                  <span>-{formatCurrency(selectedSale.descuento)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '15px', marginTop: '4px' }}>
                <span>TOTAL:</span>
                <span>{formatCurrency(selectedSale.total)}</span>
              </div>

              {selectedSale.pagos?.map((p, idx) => (
                <div key={idx} style={{ marginTop: '4px', fontSize: '12px' }}>
                  Pago con {p.metodo_pago}: {formatCurrency(p.monto)}
                  {p.referencia && ` (Ref: ${p.referencia})`}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => window.print()}>
                <Printer size={16} /> Imprimir
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setSelectedSale(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Cancel Sale */}
      {cancelModalSale && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', padding: 'var(--space-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-danger)', marginBottom: '8px' }}>
              <AlertTriangle size={24} />
              <h3 style={{ margin: 0 }}>Cancelar Venta</h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>
              ¿Estás seguro de cancelar la venta <strong>{cancelModalSale.folio}</strong> por un total de <strong>{formatCurrency(cancelModalSale.total)}</strong>?
              Esta acción revertirá los insumos utilizados en las recetas a su inventario.
            </p>

            <form onSubmit={handleConfirmCancel}>
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Motivo de Cancelación *:</label>
                <textarea
                  className="form-input"
                  rows="3"
                  required
                  placeholder="Ej. Error de cajero, cliente canceló orden, producto defectuoso..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setCancelModalSale(null)}
                  disabled={submittingCancel}
                >
                  Regresar
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={submittingCancel}
                >
                  {submittingCancel ? 'Cancelando...' : 'Confirmar Cancelación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
