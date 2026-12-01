import React, { useState, useEffect } from 'react';
import {
  Boxes, AlertTriangle, ArrowUpDown, RefreshCw, Plus, Search, Filter, History
} from 'lucide-react';
import { supplyService } from '../services/supplyService';
import { inventoryService } from '../services/inventoryService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { formatQuantity, formatDateTime, formatCurrency } from '../utils/formatters';

export default function InventoryPage() {
  const { hasRole } = useAuth();
  const { showSuccess, showError } = useToast();

  const [activeTab, setActiveTab] = useState('stock'); // 'stock' | 'movements'
  const [supplies, setSupplies] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Adjustment Modal
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedSupply, setSelectedSupply] = useState(null);
  const [adjustType, setAdjustType] = useState('AJUSTE');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'stock') {
        const data = await supplyService.getAll();
        setSupplies(data || []);
      } else {
        const data = await inventoryService.getMovements({ limit: 100 });
        setMovements(data || []);
      }
    } catch (err) {
      showError('Error al cargar datos de inventario');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdjust = (supply) => {
    setSelectedSupply(supply);
    setAdjustType('AJUSTE');
    setAdjustQty(supply.stock_actual.toString());
    setAdjustReason('Inventario físico');
    setShowAdjustModal(true);
  };

  const handleConfirmAdjust = async (e) => {
    e.preventDefault();
    if (!selectedSupply || adjustQty === '') return;

    try {
      setSubmittingAdjust(true);
      await inventoryService.adjustStock({
        insumo_id: selectedSupply.id,
        tipo: adjustType,
        cantidad: Number(adjustQty),
        motivo: adjustReason,
      });
      showSuccess(`Ajuste de inventario aplicado a ${selectedSupply.nombre}`);
      setShowAdjustModal(false);
      loadData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al aplicar ajuste');
    } finally {
      setSubmittingAdjust(false);
    }
  };

  const filteredSupplies = supplies.filter((s) =>
    s.nombre.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Gestión de Inventario</h1>
          <p className="text-secondary text-sm">Existencias actuales, mermas y kardex de movimientos</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={loadData}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
        <button
          className={`btn ${activeTab === 'stock' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('stock')}
        >
          <Boxes size={18} /> Existencias Actuales ({supplies.length})
        </button>
        <button
          className={`btn ${activeTab === 'movements' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('movements')}
        >
          <History size={18} /> Historial de Movimientos
        </button>
      </div>

      {/* Tab 1: Current Stock */}
      {activeTab === 'stock' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '300px' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                className="form-input form-input-sm"
                style={{ paddingLeft: '32px' }}
                placeholder="Buscar insumo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th>Unidad</th>
                  <th>Stock Actual</th>
                  <th>Stock Mínimo</th>
                  <th>Costo Promedio</th>
                  <th>Estado</th>
                  {hasRole(ROLES.ADMIN, ROLES.ENCARGADO) && <th style={{ textAlign: 'right' }}>Ajustar</th>}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Cargando inventario...</td>
                  </tr>
                ) : filteredSupplies.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                      No se encontraron insumos
                    </td>
                  </tr>
                ) : (
                  filteredSupplies.map((s) => {
                    const isLow = Number(s.stock_actual) <= Number(s.stock_minimo);
                    const isZero = Number(s.stock_actual) <= 0;
                    return (
                      <tr key={s.id}>
                        <td style={{ fontWeight: '600' }}>{s.nombre}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{s.unidad_medida}</td>
                        <td style={{ fontWeight: '700', fontSize: '1rem' }}>
                          {formatQuantity(s.stock_actual, s.unidad_medida)}
                        </td>
                        <td>{formatQuantity(s.stock_minimo, s.unidad_medida)}</td>
                        <td>{formatCurrency(s.costo_promedio)} / {s.unidad_medida}</td>
                        <td>
                          {isZero ? (
                            <span className="badge badge-danger">Agotado</span>
                          ) : isLow ? (
                            <span className="badge badge-warning">Stock Bajo</span>
                          ) : (
                            <span className="badge badge-success">OK</span>
                          )}
                        </td>
                        {hasRole(ROLES.ADMIN, ROLES.ENCARGADO) && (
                          <td style={{ textAlign: 'right' }}>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => handleOpenAdjust(s)}
                            >
                              <ArrowUpDown size={14} /> Ajustar Stock
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Movements Log */}
      {activeTab === 'movements' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha/Hora</th>
                  <th>Insumo</th>
                  <th>Tipo</th>
                  <th>Cantidad</th>
                  <th>Stock Anterior</th>
                  <th>Stock Nuevo</th>
                  <th>Motivo / Referencia</th>
                  <th>Usuario</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Cargando movimientos...</td>
                  </tr>
                ) : movements.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                      No hay movimientos registrados
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id}>
                      <td style={{ fontSize: '0.85rem' }}>{formatDateTime(m.created_at)}</td>
                      <td style={{ fontWeight: '600' }}>{m.insumo_nombre}</td>
                      <td>
                        <span className={`badge ${
                          m.tipo === 'ENTRADA' || m.tipo === 'DEVOLUCION'
                            ? 'badge-success'
                            : m.tipo === 'CONSUMO_VENTA'
                            ? 'badge-secondary'
                            : 'badge-warning'
                        }`}>
                          {m.tipo}
                        </span>
                      </td>
                      <td style={{ fontWeight: '700' }}>
                        {formatQuantity(m.cantidad, m.insumo_unidad)}
                      </td>
                      <td>{formatQuantity(m.stock_anterior, m.insumo_unidad)}</td>
                      <td>{formatQuantity(m.stock_nuevo, m.insumo_unidad)}</td>
                      <td style={{ fontSize: '0.875rem' }}>{m.motivo || '—'}</td>
                      <td>{m.usuario_nombre}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Adjust Stock */}
      {showAdjustModal && selectedSupply && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '6px' }}>Ajustar Stock: {selectedSupply.nombre}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '16px' }}>
              Stock actual registrado: <strong>{formatQuantity(selectedSupply.stock_actual, selectedSupply.unidad_medida)}</strong>
            </p>

            <form onSubmit={handleConfirmAdjust}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Tipo de Ajuste:</label>
                <select className="form-input" value={adjustType} onChange={(e) => setAdjustType(e.target.value)}>
                  <option value="AJUSTE">Establecer nuevo conteo físico (Sobrescribir)</option>
                  <option value="ENTRADA">Agregar cantidad (+) (Entrada extraordinaria)</option>
                  <option value="SALIDA">Descontar cantidad (-) (Merma, daño o caducidad)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">
                  {adjustType === 'AJUSTE' ? 'Nuevo stock real total:' : 'Cantidad a sumar/restar:'} ({selectedSupply.unidad_medida}) *
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  className="form-input"
                  style={{ fontSize: '1.25rem', fontWeight: 'bold' }}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Motivo del ajuste *:</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Ej. Conteo físico fin de semana, merma por fresas aplastadas..."
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowAdjustModal(false)}
                  disabled={submittingAdjust}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingAdjust}
                >
                  {submittingAdjust ? 'Guardando...' : 'Aplicar Ajuste'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
