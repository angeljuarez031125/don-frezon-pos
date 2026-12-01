import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, CheckCircle, XCircle, ShoppingBag, BookOpen, RefreshCw } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [formData, setFormData] = useState({
    categoria_id: '',
    nombre: '',
    codigo: '',
    descripcion: '',
    precio_venta: '',
    imagen_url: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodsData, catsData] = await Promise.all([
        productService.getAll({
          search,
          categoriaId: selectedCategory || null,
        }),
        categoryService.getAll(),
      ]);
      setProducts(prodsData);
      setCategories(catsData);
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, selectedCategory]);

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        categoria_id: product.categoria_id || '',
        nombre: product.nombre || '',
        codigo: product.codigo || '',
        descripcion: product.descripcion || '',
        precio_venta: product.precio_venta || '',
        imagen_url: product.imagen_url || '',
      });
    } else {
      setEditingProduct(null);
      setFormData({
        categoria_id: categories[0]?.id || '',
        nombre: '',
        codigo: '',
        descripcion: '',
        precio_venta: '',
        imagen_url: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        categoria_id: Number(formData.categoria_id),
        precio_venta: parseFloat(formData.precio_venta) || 0,
      };

      if (editingProduct) {
        await productService.update(editingProduct.id, payload);
        showSuccess('Producto actualizado correctamente');
      } else {
        await productService.create(payload);
        showSuccess('Producto creado correctamente');
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar el producto');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      const res = await productService.toggleActive(id);
      showSuccess(res.message || 'Estado actualizado');
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cambiar estado');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Catálogo de Productos</h1>
          <p className="text-gray-500 text-sm">Gestiona los productos que se venden en el punto de venta</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center justify-center gap-2 self-start md:self-auto"
        >
          <Plus size={18} />
          Nuevo Producto
        </button>
      </div>

      {/* Controls */}
      <div className="card p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o código..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="form-input w-full sm:w-56"
          >
            <option value="">Todas las Categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={fetchData}
          className="btn-outline flex items-center gap-2 w-full md:w-auto justify-center"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="card p-12 text-center text-gray-500">Cargando catálogo...</div>
      ) : products.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          No se encontraron productos registrados.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((prod) => {
            const margin =
              prod.precio_venta > 0 && prod.costo_estimado > 0
                ? (((prod.precio_venta - prod.costo_estimado) / prod.precio_venta) * 100).toFixed(0)
                : null;

            return (
              <div
                key={prod.id}
                className={`card overflow-hidden flex flex-col justify-between transition-all hover:shadow-md ${
                  !prod.activo ? 'opacity-60 bg-gray-50' : ''
                }`}
              >
                <div>
                  {/* Product Header / Image Placeholder */}
                  <div className="h-36 bg-gray-100 relative flex items-center justify-center overflow-hidden">
                    {prod.imagen_url ? (
                      <img
                        src={prod.imagen_url}
                        alt={prod.nombre}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <ShoppingBag size={40} className="text-gray-300" />
                    )}

                    <span
                      className="absolute top-2 left-2 text-xs font-semibold px-2 py-1 rounded-md text-white shadow-sm"
                      style={{ backgroundColor: prod.categoria_color || '#e11d48' }}
                    >
                      {prod.categoria_nombre}
                    </span>

                    <span
                      className={`absolute top-2 right-2 badge ${
                        prod.activo ? 'badge-success' : 'badge-danger'
                      }`}
                    >
                      {prod.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-bold text-gray-900 text-lg leading-snug">{prod.nombre}</h3>
                    </div>
                    {prod.codigo && (
                      <span className="text-xs text-gray-400 font-mono block mb-2">SKU: {prod.codigo}</span>
                    )}
                    <p className="text-xs text-gray-500 line-clamp-2 min-h-[32px] mb-3">
                      {prod.descripcion || 'Sin descripción.'}
                    </p>

                    {/* Price and Cost info */}
                    <div className="bg-gray-50 rounded-lg p-2.5 flex justify-between items-center text-xs mb-2">
                      <div>
                        <span className="text-gray-400 block">Precio Venta</span>
                        <span className="font-bold text-base text-gray-900">
                          {formatCurrency(prod.precio_venta)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-gray-400 block">Costo Est. Receta</span>
                        <span className="font-medium text-gray-700">
                          {formatCurrency(prod.costo_estimado)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <BookOpen size={12} />
                        {prod.tiene_receta ? (
                          <span className="text-emerald-700 font-medium">Receta configurada</span>
                        ) : (
                          <span className="text-amber-600 font-medium">Sin receta</span>
                        )}
                      </span>
                      {margin && (
                        <span className="font-bold text-emerald-600">Margen ~{margin}%</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                  <button
                    onClick={() => handleToggleActive(prod.id)}
                    title={prod.activo ? 'Desactivar' : 'Activar'}
                    className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-200"
                  >
                    {prod.activo ? <XCircle size={16} /> : <CheckCircle size={16} />}
                  </button>
                  <button
                    onClick={() => handleOpenModal(prod)}
                    className="btn-outline py-1 px-3 text-xs flex items-center gap-1"
                  >
                    <Edit2 size={13} />
                    Editar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="card w-full max-w-lg p-6 bg-white animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4 text-gray-900">
              {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="form-label">Nombre del Producto *</label>
                  <input
                    type="text"
                    required
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Ej. Fresas con Crema Especial"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Código Bar / SKU</label>
                  <input
                    type="text"
                    value={formData.codigo}
                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                    placeholder="PROD-001"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Categoría *</label>
                  <select
                    required
                    value={formData.categoria_id}
                    onChange={(e) => setFormData({ ...formData, categoria_id: e.target.value })}
                    className="form-input"
                  >
                    <option value="" disabled>
                      Seleccione...
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Precio de Venta ($ MXN) *</label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    required
                    value={formData.precio_venta}
                    onChange={(e) => setFormData({ ...formData, precio_venta: e.target.value })}
                    placeholder="75.00"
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
                  placeholder="Porción de 250g de fresas con doble crema artesanal..."
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">URL de Imagen (Opcional)</label>
                <input
                  type="url"
                  value={formData.imagen_url}
                  onChange={(e) => setFormData({ ...formData, imagen_url: e.target.value })}
                  placeholder="https://ejemplo.com/fresas.jpg"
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
                  {submitting ? 'Guardando...' : editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
