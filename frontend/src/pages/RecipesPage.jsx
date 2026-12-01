import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, BookOpen, AlertCircle, Calculator, RefreshCw } from 'lucide-react';
import { recipeService } from '../services/recipeService';
import { productService } from '../services/productService';
import { supplyService } from '../services/supplyService';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatQuantity } from '../utils/formatters';
import { UNITS } from '../utils/constants';

// Weight and volume conversion factors helper for real-time frontend calculations
const WEIGHT_TO_G = { gramo: 1, g: 1, kilogramo: 1000, kg: 1000, miligramo: 0.001, mg: 0.001 };
const VOLUME_TO_ML = { mililitro: 1, ml: 1, litro: 1000, l: 1000 };

const calcFrontendItemCost = (recipeQty, recipeUnit, supplyUnit, supplyUnitCost) => {
  const q = Number(recipeQty) || 0;
  const cost = Number(supplyUnitCost) || 0;
  if (q === 0 || cost === 0) return 0;

  const rUnit = recipeUnit?.toLowerCase();
  const sUnit = supplyUnit?.toLowerCase();

  if (rUnit === sUnit) return q * cost;

  if (WEIGHT_TO_G[rUnit] && WEIGHT_TO_G[sUnit]) {
    const qtyGrams = q * WEIGHT_TO_G[rUnit];
    const qtySupplyUnits = qtyGrams / WEIGHT_TO_G[sUnit];
    return qtySupplyUnits * cost;
  }

  if (VOLUME_TO_ML[rUnit] && VOLUME_TO_ML[sUnit]) {
    const qtyMl = q * VOLUME_TO_ML[rUnit];
    const qtySupplyUnits = qtyMl / VOLUME_TO_ML[sUnit];
    return qtySupplyUnits * cost;
  }

  return q * cost;
};

export default function RecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [products, setProducts] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Modal recipe state
  const [selectedProductId, setSelectedProductId] = useState('');
  const [recipeName, setRecipeName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [ingredients, setIngredients] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [recsData, prodsData, supsData] = await Promise.all([
        recipeService.getAll({ search }),
        productService.getAll(),
        supplyService.getAll(),
      ]);
      setRecipes(recsData);
      setProducts(prodsData);
      setSupplies(supsData);
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cargar recetas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  const handleOpenModal = async (product = null, existingRecipe = null) => {
    if (product) {
      setSelectedProductId(product.id);
      setRecipeName(`Receta - ${product.nombre}`);
      
      try {
        const fullRecipe = await recipeService.getByProductId(product.id);
        setInstructions(fullRecipe.instrucciones || '');
        setIngredients(
          fullRecipe.ingredientes.map((ing) => ({
            insumo_id: ing.insumo_id,
            cantidad: ing.cantidad,
            unidad_medida: ing.unidad_medida,
          }))
        );
      } catch (err) {
        // No recipe yet
        setInstructions('');
        setIngredients([]);
      }
    } else {
      setSelectedProductId(products[0]?.id || '');
      setRecipeName('');
      setInstructions('');
      setIngredients([]);
    }
    setShowModal(true);
  };

  const handleAddIngredient = () => {
    if (supplies.length === 0) return;
    const defaultSupply = supplies[0];
    setIngredients([
      ...ingredients,
      {
        insumo_id: defaultSupply.id,
        cantidad: 100,
        unidad_medida: defaultSupply.unidad_medida || 'gramo',
      },
    ]);
  };

  const handleRemoveIngredient = (index) => {
    const updated = [...ingredients];
    updated.splice(index, 1);
    setIngredients(updated);
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = [...ingredients];
    updated[index][field] = value;

    // If changing supply, auto-set default unit of that supply
    if (field === 'insumo_id') {
      const sup = supplies.find((s) => s.id === Number(value));
      if (sup) {
        updated[index].unidad_medida = sup.unidad_medida || 'gramo';
      }
    }

    setIngredients(updated);
  };

  const calculateTotalCost = () => {
    return ingredients.reduce((sum, item) => {
      const sup = supplies.find((s) => s.id === Number(item.insumo_id));
      if (!sup) return sum;
      return sum + calcFrontendItemCost(item.cantidad, item.unidad_medida, sup.unidad_medida, sup.costo_promedio);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProductId) {
      showError('Por favor seleccione un producto');
      return;
    }
    if (ingredients.length === 0) {
      showError('Agregue al menos un insumo a la receta');
      return;
    }

    try {
      setSubmitting(true);
      await recipeService.saveRecipe(selectedProductId, {
        nombre: recipeName,
        instrucciones,
        ingredientes,
      });
      showSuccess('Receta guardada y costo de producto actualizado');
      setShowModal(false);
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar la receta');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    if (!window.confirm('¿Está seguro de eliminar esta receta?')) return;
    try {
      await recipeService.delete(recipeId);
      showSuccess('Receta eliminada correctamente');
      fetchData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al eliminar receta');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recetas e Ingredientes</h1>
          <p className="text-gray-500 text-sm">
            Configura el consumo estimado de insumos por producto para calcular costos y descontar inventario
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn-primary flex items-center justify-center gap-2 self-start md:self-auto"
        >
          <Plus size={18} />
          Configurar Receta
        </button>
      </div>

      {/* Notice Banner */}
      <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl mb-6 text-sm flex items-start gap-3">
        <AlertCircle size={20} className="text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Control de Inventario Estimado:</span> Al registrar una venta en el
          POS, el sistema descontará automáticamente del inventario la cantidad de insumos especificada en la
          receta de cada producto.
        </div>
      </div>

      {/* Controls */}
      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por producto o receta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>
        <button
          onClick={fetchData}
          className="btn-outline flex items-center gap-2 w-full sm:w-auto justify-center"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Grid of configured recipes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="card p-12 col-span-full text-center text-gray-500">Cargando recetas...</div>
        ) : recipes.length === 0 ? (
          <div className="card p-12 col-span-full text-center text-gray-500">
            No se han configurado recetas aún.
          </div>
        ) : (
          recipes.map((rec) => (
            <div key={rec.id} className="card p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center font-bold">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">{rec.producto_nombre}</h3>
                      <span className="text-xs text-gray-400">{rec.categoria_nombre}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg flex justify-between items-center text-sm mb-4">
                  <div>
                    <span className="text-xs text-gray-400 block">Precio Venta</span>
                    <span className="font-bold text-gray-900">{formatCurrency(rec.producto_precio)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400 block">Costo Est. Receta</span>
                    <span className="font-bold text-emerald-600">
                      {formatCurrency(rec.producto_costo_estimado)}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-gray-500 mb-4">
                  <span className="font-semibold text-gray-700">{rec.total_ingredientes} ingrediente(s)</span>{' '}
                  registrados en la formulación.
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button
                  onClick={() => handleDeleteRecipe(rec.id)}
                  className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100"
                  title="Eliminar receta"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  onClick={() => {
                    const prod = products.find((p) => p.id === rec.producto_id);
                    handleOpenModal(prod || { id: rec.producto_id, nombre: rec.producto_nombre });
                  }}
                  className="btn-outline py-1 px-3 text-xs flex items-center gap-1"
                >
                  <Edit2 size={13} />
                  Editar Receta
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Recipe Builder */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="card w-full max-w-2xl p-6 bg-white animate-in fade-in zoom-in duration-200 my-8">
            <h2 className="text-xl font-bold mb-4 text-gray-900 flex items-center gap-2">
              <Calculator size={22} className="text-red-600" />
              Configurador de Receta
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Producto del Menú *</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    const prod = products.find((p) => p.id === Number(e.target.value));
                    if (prod) {
                      setRecipeName(`Receta - ${prod.nombre}`);
                    }
                  }}
                  className="form-input"
                >
                  <option value="" disabled>
                    Seleccione un producto...
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({formatCurrency(p.precio_venta)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Instrucciones o Notas de Preparación</label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Ej. Mezclar 200g de fresas con 100ml de crema fría y servir..."
                  className="form-input"
                />
              </div>

              {/* Dynamic Ingredients List */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="form-label mb-0">Ingredientes (Insumos requeridos por porción)</label>
                  <button
                    type="button"
                    onClick={handleAddIngredient}
                    className="btn-outline py-1 px-3 text-xs flex items-center gap-1"
                  >
                    <Plus size={14} />
                    Agregar Ingrediente
                  </button>
                </div>

                {ingredients.length === 0 ? (
                  <div className="p-4 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-sm text-gray-500">
                    Haga clic en "+ Agregar Ingrediente" para seleccionar los insumos de este producto.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {ingredients.map((ing, idx) => {
                      const sup = supplies.find((s) => s.id === Number(ing.insumo_id));
                      const itemCost = sup
                        ? calcFrontendItemCost(ing.cantidad, ing.unidad_medida, sup.unidad_medida, sup.costo_promedio)
                        : 0;

                      return (
                        <div
                          key={idx}
                          className="p-3 bg-gray-50 border border-gray-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          {/* Supply Select */}
                          <div className="sm:col-span-5">
                            <select
                              value={ing.insumo_id}
                              onChange={(e) => handleIngredientChange(idx, 'insumo_id', e.target.value)}
                              className="form-input text-sm"
                            >
                              {supplies.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.nombre} ({formatCurrency(s.costo_promedio)}/{s.unidad_medida})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Quantity */}
                          <div className="sm:col-span-3">
                            <input
                              type="number"
                              step="0.001"
                              min="0.001"
                              required
                              value={ing.cantidad}
                              onChange={(e) =>
                                handleIngredientChange(idx, 'cantidad', parseFloat(e.target.value) || 0)
                              }
                              className="form-input text-sm"
                              placeholder="Cantidad"
                            />
                          </div>

                          {/* Unit Select */}
                          <div className="sm:col-span-3">
                            <select
                              value={ing.unidad_medida}
                              onChange={(e) => handleIngredientChange(idx, 'unidad_medida', e.target.value)}
                              className="form-input text-sm"
                            >
                              {UNITS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Remove button & cost */}
                          <div className="sm:col-span-1 flex items-center justify-between sm:justify-end gap-2">
                            <span className="text-xs font-semibold text-emerald-700 sm:hidden">
                              Cost: {formatCurrency(itemCost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveIngredient(idx)}
                              className="text-gray-400 hover:text-red-600 p-1"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Total Calculated Cost Summary */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex justify-between items-center text-emerald-900">
                <div>
                  <span className="text-xs block text-emerald-700 font-medium">Costo Total Estimado por Porción:</span>
                  <span className="text-2xl font-bold">{formatCurrency(calculateTotalCost())}</span>
                </div>
                <span className="text-xs text-emerald-600 max-w-xs text-right">
                  Calculado automáticamente en base al costo promedio de los insumos.
                </span>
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
                  {submitting ? 'Guardando...' : 'Guardar Receta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
