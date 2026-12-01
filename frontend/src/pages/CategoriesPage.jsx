import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, CheckCircle, XCircle, Tag, RefreshCw } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import { useToast } from '../context/ToastContext';

const PRESET_COLORS = [
  '#e11d48', '#d97706', '#059669', '#2563eb', 
  '#7c3aed', '#db2777', '#4b5563', '#92400e'
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    color: '#e11d48',
    icono: 'Tag',
    orden: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAll();
      setCategories(data);
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cargar las categorías');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        nombre: category.nombre || '',
        descripcion: category.descripcion || '',
        color: category.color || '#e11d48',
        icono: category.icono || 'Tag',
        orden: category.orden || 0,
      });
    } else {
      setEditingCategory(null);
      setFormData({
        nombre: '',
        descripcion: '',
        color: '#e11d48',
        icono: 'Tag',
        orden: categories.length * 10,
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingCategory) {
        await categoryService.update(editingCategory.id, formData);
        showSuccess('Categoría actualizada correctamente');
      } else {
        await categoryService.create(formData);
        showSuccess('Categoría creada correctamente');
      }
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar la categoría');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      const res = await categoryService.toggleActive(id);
      showSuccess(res.message || 'Estado actualizado');
      fetchCategories();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cambiar estado');
    }
  };

  const filteredCategories = categories.filter((c) =>
    c.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (c.descripcion && c.descripcion.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categorías de Productos</h1>
          <p className="text-gray-500 text-sm">Organiza y clasifica tu menú</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center justify-center gap-2 self-start md:self-auto"
        >
          <Plus size={18} />
          Nueva Categoría
        </button>
      </div>

      {/* Controls */}
      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar categoría..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>
        <button
          onClick={fetchCategories}
          className="btn-outline flex items-center gap-2 w-full sm:w-auto justify-center"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="card p-12 text-center text-gray-500">Cargando categorías...</div>
      ) : filteredCategories.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          No se encontraron categorías.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className={`card p-5 border-l-4 transition-all hover:shadow-md ${
                !cat.activo ? 'opacity-60 bg-gray-50' : ''
              }`}
              style={{ borderLeftColor: cat.color || '#e11d48' }}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: cat.color || '#e11d48' }}
                  >
                    <Tag size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">{cat.nombre}</h3>
                    <span className="text-xs text-gray-400">Orden: {cat.orden}</span>
                  </div>
                </div>
                <span className={`badge ${cat.activo ? 'badge-success' : 'badge-danger'}`}>
                  {cat.activo ? 'Activa' : 'Inactiva'}
                </span>
              </div>

              <p className="text-sm text-gray-600 mb-4 min-h-[40px]">
                {cat.descripcion || 'Sin descripción.'}
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  onClick={() => handleToggleActive(cat.id)}
                  title={cat.activo ? 'Desactivar' : 'Activar'}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {cat.activo ? <XCircle size={18} /> : <CheckCircle size={18} />}
                </button>
                <button
                  onClick={() => handleOpenModal(cat)}
                  className="btn-outline py-1.5 px-3 text-xs flex items-center gap-1"
                >
                  <Edit2 size={14} />
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-md p-6 bg-white animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-900">
              {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Nombre de la Categoría *</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej. Fresas con Crema, Bebidas..."
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  placeholder="Breve descripción del grupo de productos..."
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Color Distintivo</label>
                <div className="flex items-center gap-3 mt-1">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFormData({ ...formData, color: c })}
                        className="w-6 h-6 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="form-label">Orden de Visualización</label>
                <input
                  type="number"
                  min="0"
                  value={formData.orden}
                  onChange={(e) => setFormData({ ...formData, orden: parseInt(e.target.value) || 0 })}
                  className="form-input"
                />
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
                  {submitting ? 'Guardando...' : editingCategory ? 'Guardar Cambios' : 'Crear Categoría'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
