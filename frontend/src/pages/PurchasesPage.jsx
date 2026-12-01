import React, { useState, useEffect } from 'react';
import {
  ShoppingBag, Plus, Search, Eye, RefreshCw, Trash2, Calendar
} from 'lucide-react';
import { purchaseService } from '../services/purchaseService';
import { supplyService } from '../services/supplyService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';

export default function PurchasesPage() {
  const { showSuccess, showError } = useToast();

  const [purchases, setPurchases] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);

  // New Purchase Form
  const [proveedor, setProveedor] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [notas, setNotas] = useState('');
  const [items, setItems] = useState([
    { insumo_id: '', cantidad: 1, costo_unitario: 0, unidad_medida: '' }
  ]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [purchasesData, suppliesData] = await Promise.all([
        purchaseService.getAll(),
        supplyService.getAll(),
      ]);
      setPurchases(purchasesData || []);
      setSupplies(suppliesData || []);
    } catch (err) {
      showError('Error al cargar historial de compras');
    } finally {
      setLoading(false);
    }
  };

  const handleAddItemRow = () => {
    setItems([...items, { insumo_id: '', cantidad: 1, costo_unitario: 0, unidad_medida: '' }]);
  };

  const handleRemoveItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;

    if (field === 'insumo_id') {
      const found = supplies.find((s) => s.id === Number(value));
      if (found) {
        updated[index].unidad_medida = found.unidad_medida;
        if (!updated[index].costo_unitario) {
          updated[index].costo_unitario = Number(found.costo_promedio) || 0;
        }
      }
    }
    setItems(updated);
  };

  const totalCalculated = items.reduce((sum, it) => {
    const cant = Number(it.cantidad) || 0;
    const cost = Number(it.costo_unitario) || 0;
    return sum + (cant * cost);
  }, 0);

  const handleSubmitPurchase = async (e) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.insumo_id && Number(it.cantidad) > 0);
    if (validItems.length === 0) {
      showError('Debes agregar al menos un insumo válido con cantidad');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        proveedor: proveedor || 'Proveedor General',
        fecha,
        notas,
        detalles: validItems.map((it) => ({
          insumo_id: Number(it.insumo_id),
          cantidad: Number(it.cantidad),
          costo_unitario: Number(it.costo_unitario),
          unidad_medida: it.unidad_medida,
        })),
      };

      const result = await purchaseService.create(payload);
      showSuccess(`Compra registrada exitosamente (Folio: ${result.folio})`);
      setShowCreateModal(false);
      setProveedor('');
      setNotas('');
      setItems([{ insumo_id: '', cantidad: 1, costo_unitario: 0, unidad_medida: '' }]);
      loadData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al registrar compra');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPurchases = purchases.filter((p) =>
    (p.folio && p.folio.toLowerCase().includes(search.toLowerCase())) ||
    (p.proveedor && p.proveedor.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Compras de Insumos</h1>
          <p className="text-secondary text-sm">Registro de facturas, cálculo de costo promedio y abastecimiento</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
          <Plus size={16} /> Registrar Nueva Compra
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            className="form-input form-input-sm"
            style={{ paddingLeft: '32px' }}
            placeholder="Buscar por folio o proveedor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-outline btn-sm" onClick={loadData}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Purchases Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha Compra</th>
                <th>Proveedor</th>
                <th>Registrado por</th>
                <th>Total Insumos</th>
                <th>Monto Total</th>
                <th style={{ textAlign: 'right' }}>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Cargando compras...</td>
                </tr>
              ) : filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                    No hay compras registradas
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: '700', color: 'var(--color-primary)' }}>{p.folio}</td>
                    <td>{formatDate(p.fecha)}</td>
                    <td style={{ fontWeight: '600' }}>{p.proveedor}</td>
                    <td>{p.usuario_nombre}</td>
                    <td>{p.total_items} insumos</td>
                    <td style={{ fontWeight: '800', fontSize: '1rem' }}>{formatCurrency(p.total)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-icon btn-sm"
                        title="Ver factura"
                        onClick={async () => {
                          const data = await purchaseService.getById(p.id);
                          setSelectedPurchase(data);
                        }}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Create Purchase */}
      {showCreateModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '6px' }}>Registrar Nueva Compra</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
              Al ingresar la compra, el stock aumentará automáticamente y los costos promedio se recalcularán.
            </p>

            <form onSubmit={handleSubmitPurchase}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Proveedor / Comercio *:</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="Ej. Mercado Central, Sam's Club, Distribuidora..."
                    value={proveedor}
                    onChange={(e) => setProveedor(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fecha de Compra *:</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                  />
                </div>
              </div>

              {/* Items List */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ margin: 0 }}>Insumos Comprados:</label>
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleAddItemRow}>
                    <Plus size={14} /> Agregar Fila
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {items.map((it, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '6px', alignItems: 'center' }}>
                      <select
                        className="form-input form-input-sm"
                        required
                        value={it.insumo_id}
                        onChange={(e) => handleItemChange(idx, 'insumo_id', e.target.value)}
                      >
                        <option value="">Selecciona insumo...</option>
                        {supplies.map((s) => (
                          <option key={s.id} value={s.id}>{s.nombre} ({s.unidad_medida})</option>
                        ))}
                      </select>

                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        className="form-input form-input-sm"
                        placeholder="Cant."
                        value={it.cantidad}
                        onChange={(e) => handleItemChange(idx, 'cantidad', e.target.value)}
                      />

                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        className="form-input form-input-sm"
                        placeholder="Costo u."
                        value={it.costo_unitario}
                        onChange={(e) => handleItemChange(idx, 'costo_unitario', e.target.value)}
                      />

                      <div style={{ fontWeight: '600', fontSize: '0.85rem', textAlign: 'right' }}>
                        {formatCurrency((Number(it.cantidad) || 0) * (Number(it.costo_unitario) || 0))}
                      </div>

                      <button
                        type="button"
                        className="btn-icon btn-sm text-danger"
                        disabled={items.length <= 1}
                        onClick={() => handleRemoveItemRow(idx)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Card */}
              <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ fontWeight: '700' }}>TOTAL DE COMPRA:</span>
                <span style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--color-primary)' }}>
                  {formatCurrency(totalCalculated)}
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Notas o Factura (Opcional):</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ej. Factura #A-10294, pago en efectivo..."
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : 'Confirmar Compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: View Purchase Detail */}
      {selectedPurchase && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: 'var(--space-lg)', position: 'relative' }}>
            <button
              onClick={() => setSelectedPurchase(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              ✕
            </button>
            <h3 style={{ marginBottom: '4px' }}>Compra {selectedPurchase.folio}</h3>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '12px' }}>
              Proveedor: <strong>{selectedPurchase.proveedor}</strong> • Fecha: {formatDate(selectedPurchase.fecha)}
            </div>

            <table className="table" style={{ fontSize: '0.85rem', marginBottom: '12px' }}>
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th>Cantidad</th>
                  <th>Costo U.</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedPurchase.detalles?.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: '600' }}>{d.insumo_nombre}</td>
                    <td>{d.cantidad} {d.unidad_medida}</td>
                    <td>{formatCurrency(d.costo_unitario)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(d.costo_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
              <span>Total:</span>
              <span style={{ color: 'var(--color-primary)' }}>{formatCurrency(selectedPurchase.total)}</span>
            </div>

            {selectedPurchase.notas && (
              <p style={{ marginTop: '8px', fontSize: '0.85rem', color: '#666' }}>
                Notas: {selectedPurchase.notas}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={() => setSelectedPurchase(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
