import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, AlertTriangle, CheckCircle, XCircle, Package, RefreshCw } from 'lucide-react';
import { supplyService } from '../services/supplyService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatQuantity } from '../utils/formatters';
import { UNITS } from '../utils/constants';

export default function SuppliesPage() {
  const [supplies, setSupplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingSupply, setEditingSupply] = useState(null);

  const [formData, setFormData] = useState({
    nombre: '',
    codigo: '',
    descripcion: '',
    unidad_medida: 'kilogramo',
    stock_actual: 0,
    stock_minimo: 0,
    costo_promedio: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchSupplies = async () => {
    try {
      setLoading(true);
      const data = await supplyService.getAll({
        search,
        lowStock: lowStockFilter,
      });
      setSupplies(data);
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cargar los insumos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSupplies();
  }, [search, lowStockFilter]);

  const handleOpenModal = (supply = null) => {
    if (supply) {
      setEditingSupply(supply);
      setFormData({
        nombre: supply.nombre || '',
        codigo: supply.codigo || '',
        descripcion: supply.descripcion || '',
        unidad_medida: supply.unidad_medida || 'kilogramo',
        stock_actual: supply.stock_actual || 0,
        stock_minimo: supply.stock_minimo || 0,
        costo_promedio: supply.costo_promedio || 0,
      });
    } else {
      setEditingSupply(null);
      setFormData({
        nombre: '',
        codigo: '',
        descripcion: '',
        unidad_medida: 'kilogramo',
        stock_actual: 0,
        stock_minimo: 0,
        costo_promedio: 0,
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingSupply) {
        await supplyService.update(editingSupply.id, formData);
        showSuccess('Insumo actualizado correctamente');
      } else {
        await supplyService.create(formData);
        showSuccess('Insumo registrado correctamente');
      }
      setShowModal(false);
      fetchSupplies();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar el insumo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      const res = await supplyService.toggleActive(id);
      showSuccess(res.message || 'Estado del insumo actualizado');
      fetchSupplies();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cambiar estado');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Insumos e Materias Primas</h1>
          <p className="text-gray-500 text-sm">Gestiona el inventario base para tus recetas y compras</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center justify-center gap-2 self-start md:self-auto"
        >
          <Plus size={18} />
          Nuevo Insumo
        </button>
      </div>

      {/* Controls */}
      <div className="card p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar insumo por nombre o código..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          <button
            onClick={() => setLowStockFilter(!lowStockFilter)}
            className={`btn px-4 flex items-center gap-2 justify-center ${
              lowStockFilter
                ? 'bg-amber-100 text-amber-800 border-amber-300 font-semibold'
                : 'btn-outline'
            }`}
          >
            <AlertTriangle size={16} className={lowStockFilter ? 'text-amber-600' : ''} />
            Stock Bajo
          </button>
        </div>

        <button
          onClick={fetchSupplies}
          className="btn-outline flex items-center gap-2 w-full md:w-auto justify-center"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="table-main">
            <thead>
              <tr>
                <th>Insumo</th>
                <th>Código</th>
                <th>Stock Actual</th>
                <th>Stock Mínimo</th>
                <th>Costo Promedio</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500">
                    Cargando insumos...
                  </td>
                </tr>
              ) : supplies.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500">
                    No se encontraron insumos registados.
                  </td>
                </tr>
              ) : (
                supplies.map((item) => {
                  const isLow = Number(item.stock_actual) <= Number(item.stock_minimo);
                  return (
                    <tr key={item.id} className={!item.activo ? 'opacity-60 bg-gray-50' : ''}>
                      <td className="font-semibold text-gray-900">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                            <Package size={18} />
                          </div>
                          <div>
                            <div>{item.nombre}</div>
                            {item.descripcion && (
                              <div className="text-xs text-gray-400 font-normal">{item.descripcion}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="text-gray-500 font-mono text-sm">{item.codigo || '-'}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${isLow ? 'text-amber-600' : 'text-gray-900'}`}>
                            {formatQuantity(item.stock_actual)} {item.unidad_medida}
                          </span>
                          {isLow && item.activo && (
                            <span
                              title="Stock por debajo o igual al mínimo recomendado"
                              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium"
                            >
                              <AlertTriangle size={12} /> Stock bajo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-gray-500 text-sm">
                        {formatQuantity(item.stock_minimo)} {item.unidad_medida}
                      </td>
                      <td className="font-medium text-gray-900">
                        {formatCurrency(item.costo_promedio)} / {item.unidad_medida}
                      </td>
                      <td>
                        <span className={`badge ${item.activo ? 'badge-success' : 'badge-danger'}`}>
                          {item.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleActive(item.id)}
                            title={item.activo ? 'Desactivar' : 'Activar'}
                            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                          >
                            {item.activo ? <XCircle size={16} /> : <CheckCircle size={16} />}
                          </button>
                          <button
                            onClick={() => handleOpenModal(item)}
                            className="btn-outline py-1 px-2 text-xs flex items-center gap-1"
                          >
                            <Edit2 size={13} />
                            Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="card w-full max-w-lg p-6 bg-white animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-900">
              {editingSupply ? 'Editar Insumo' : 'Nuevo Insumo'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="form-label">Nombre del Insumo *</label>
                  <input
                    type="text"
                    required
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Ej. Fresas Frescas, Crema de Leche..."
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Código Bar / SKU</label>
                  <input
                    type="text"
                    value={formData.codigo}
                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                    placeholder="INS-001"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  placeholder="Detalles sobre presentación o proveedor habitual..."
                  className="form-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Unidad de Medida Base *</label>
                  <select
                    value={formData.unidad_medida}
                    onChange={(e) => setFormData({ ...formData, unidad_medida: e.target.value })}
                    className="form-input"
                  >
                    {UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Stock Mínimo Alerta *</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    required
                    value={formData.stock_minimo}
                    onChange={(e) => setFormData({ ...formData, stock_minimo: parseFloat(e.target.value) || 0 })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">
                    {editingSupply ? 'Stock Actual (solo lectura)' : 'Stock Inicial *'}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    disabled={!!editingSupply}
                    value={formData.stock_actual}
                    onChange={(e) => setFormData({ ...formData, stock_actual: parseFloat(e.target.value) || 0 })}
                    className="form-input disabled:bg-gray-100"
                  />
                  {editingSupply && (
                    <span className="text-xs text-gray-400">
                      Para ajustar stock use el módulo de Ajuste/Compras
                    </span>
                  )}
                </div>

                <div>
                  <label className="form-label">Costo Promedio ($ por {formData.unidad_medida})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.costo_promedio}
                    onChange={(e) => setFormData({ ...formData, costo_promedio: parseFloat(e.target.value) || 0 })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : editingSupply ? 'Guardar Cambios' : 'Crear Insumo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
