import React, { useState, useEffect } from 'react';
import {
  Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote,
  ArrowRightLeft, AlertCircle, CheckCircle, Printer, X, UserPlus, Users
} from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { saleService } from '../services/saleService';
import { cashRegisterService } from '../services/cashRegisterService';
import { customerService } from '../services/customerService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function POSPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Cash Register State
  const [activeSession, setActiveSession] = useState(null);
  const [showOpenRegisterModal, setShowOpenRegisterModal] = useState(false);
  const [initialCashAmount, setInitialCashAmount] = useState('200');

  // Cart State
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  // Payment Modal State
  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('EFECTIVO');
  const [amountReceived, setAmountReceived] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [submittingSale, setSubmittingSale] = useState(false);

  // Success / Receipt Modal
  const [completedSale, setCompletedSale] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Initial load
  useEffect(() => {
    loadData();
    checkActiveSession();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodsData, catsData, custsData] = await Promise.all([
        productService.getAll(),
        categoryService.getAll(),
        customerService.getAll({ limit: 100 }),
      ]);
      setProducts(prodsData || []);
      setCategories(catsData || []);
      setCustomers(custsData || []);
    } catch (err) {
      showError('Error al cargar datos del catálogo');
    } finally {
      setLoading(false);
    }
  };

  const checkActiveSession = async () => {
    try {
      const session = await cashRegisterService.getActive();
      setActiveSession(session || null);
    } catch {
      setActiveSession(null);
    }
  };

  const handleOpenRegister = async (e) => {
    e.preventDefault();
    try {
      const session = await cashRegisterService.open({
        monto_inicial: Number(initialCashAmount) || 0,
        notas: 'Apertura desde POS',
      });
      setActiveSession(session);
      setShowOpenRegisterModal(false);
      showSuccess('Caja abierta correctamente');
    } catch (err) {
      showError(err.response?.data?.message || 'Error al abrir caja');
    }
  };

  // Cart operations
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.producto_id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.producto_id === product.id
            ? { ...item, cantidad: item.cantidad + 1, subtotal: (item.cantidad + 1) * item.precio_unitario }
            : item
        );
      }
      return [
        ...prev,
        {
          producto_id: product.id,
          nombre: product.nombre,
          precio_unitario: Number(product.precio_venta),
          cantidad: 1,
          subtotal: Number(product.precio_venta),
        },
      ];
    });
  };

  const updateQuantity = (productoId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.producto_id === productoId) {
            const newQty = item.cantidad + delta;
            return newQty > 0
              ? { ...item, cantidad: newQty, subtotal: newQty * item.precio_unitario }
              : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productoId) => {
    setCart((prev) => prev.filter((item) => item.producto_id !== productoId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setOrderNotes('');
  };

  // Calculations
  const subtotalCart = cart.reduce((acc, item) => acc + item.subtotal, 0);
  const totalCart = Math.max(0, subtotalCart - Number(discount || 0));
  const changeDue = Math.max(0, (Number(amountReceived) || 0) - totalCart);

  // Trigger Checkout
  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    if (!activeSession) {
      showError('Debes abrir tu turno de caja antes de realizar una venta');
      setShowOpenRegisterModal(true);
      return;
    }
    setAmountReceived(totalCart.toString());
    setShowPayModal(true);
  };

  // Process Sale
  const handleProcessSale = async () => {
    if (paymentMethod === 'EFECTIVO' && (Number(amountReceived) || 0) < totalCart) {
      showError('El monto recibido en efectivo no puede ser menor al total');
      return;
    }

    try {
      setSubmittingSale(true);
      const salePayload = {
        caja_id: activeSession?.id,
        cliente_id: selectedCustomerId ? Number(selectedCustomerId) : null,
        descuento: Number(discount) || 0,
        notas: orderNotes || null,
        items: cart.map((item) => ({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
        })),
        pagos: [
          {
            metodo_pago: paymentMethod,
            monto: totalCart,
            monto_recibido: paymentMethod === 'EFECTIVO' ? Number(amountReceived) : totalCart,
            cambio: paymentMethod === 'EFECTIVO' ? changeDue : 0,
            referencia: paymentReference || null,
          },
        ],
      };

      const result = await saleService.create(salePayload);
      setCompletedSale(result);
      setShowPayModal(false);
      setShowReceiptModal(true);
      clearCart();
      showSuccess(`¡Venta completada! Folio: ${result.folio}`);
    } catch (err) {
      showError(err.response?.data?.message || 'Error al procesar la venta');
    } finally {
      setSubmittingSale(false);
    }
  };

  // Filtered products
  const filteredProducts = products.filter((p) => {
    if (!p.activo) return false;
    const matchesCategory = !selectedCategory || p.categoria_id === selectedCategory;
    const matchesSearch = !search || p.nombre.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', height: 'calc(100vh - 100px)' }}>
      {/* Cash register warning banner if not open */}
      {!activeSession && (
        <div className="alert alert-warning" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={20} />
            <span><strong>Caja cerrada:</strong> No tienes una sesión de caja activa. Abre la caja para poder cobrar.</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowOpenRegisterModal(true)}>
            Abrir Caja Ahora
          </button>
        </div>
      )}

      {/* Main 2-column POS workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(360px, 1.2fr)', gap: 'var(--space-md)', flex: 1, minHeight: 0 }}>
        
        {/* LEFT COLUMN: Catalog & Products */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Search and Category filter */}
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '38px', borderRadius: 'var(--radius-full)' }}
                placeholder="Buscar producto por nombre..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Categories horizontal list */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              <button
                className={`btn btn-sm ${selectedCategory === null ? 'btn-primary' : 'btn-outline'}`}
                style={{ borderRadius: 'var(--radius-full)', whiteSpace: 'nowrap' }}
                onClick={() => setSelectedCategory(null)}
              >
                🍓 Todos ({products.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  className={`btn btn-sm ${selectedCategory === c.id ? 'btn-primary' : 'btn-outline'}`}
                  style={{ borderRadius: 'var(--radius-full)', whiteSpace: 'nowrap' }}
                  onClick={() => setSelectedCategory(c.id)}
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-md)' }}>
            {loading ? (
              <div className="loading-container">
                <div className="spinner" />
                <p>Cargando menú...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state">
                <p>No se encontraron productos</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 'var(--space-sm)' }}>
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => addToCart(p)}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: 'var(--space-sm)',
                      background: 'var(--bg-surface)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s ease',
                      userSelect: 'none',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--color-primary)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ height: '90px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: '8px' }}>
                      {p.imagen_url ? (
                        <img src={p.imagen_url} alt={p.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: '2.5rem' }}>🍓</span>
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.9rem', lineHeight: '1.2', marginBottom: '4px' }}>{p.nombre}</div>
                      <div style={{ color: 'var(--color-primary)', fontWeight: '700', fontSize: '1rem' }}>
                        {formatCurrency(p.precio_venta)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Cart / Order Ticket */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Cart Header */}
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart size={20} color="var(--color-primary)" />
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Ticket de Venta</h3>
              <span className="badge badge-primary">{cart.length}</span>
            </div>
            {cart.length > 0 && (
              <button className="btn btn-ghost btn-sm text-danger" onClick={clearCart} title="Vaciar orden">
                <Trash2 size={16} /> Vaciar
              </button>
            )}
          </div>

          {/* Customer Selector */}
          <div style={{ padding: '8px var(--space-md)', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={16} style={{ color: 'var(--text-secondary)' }} />
            <select
              className="form-input form-input-sm"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              style={{ flex: 1, background: 'var(--bg-surface)' }}
            >
              <option value="">Cliente General (Público)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre} {c.telefono ? `(${c.telefono})` : ''}</option>
              ))}
            </select>
          </div>

          {/* Cart Items List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-sm)' }}>
            {cart.length === 0 ? (
              <div className="empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingCart size={40} style={{ opacity: 0.2, marginBottom: '8px' }} />
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>El ticket está vacío.<br />Selecciona productos a la izquierda.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {cart.map((item) => (
                  <div
                    key={item.producto_id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, paddingRight: '8px' }}>
                      <div style={{ fontWeight: '600', fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.nombre}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {formatCurrency(item.precio_unitario)} c/u
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        className="btn-icon btn-sm"
                        style={{ width: '26px', height: '26px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
                        onClick={() => updateQuantity(item.producto_id, -1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ fontWeight: '700', minWidth: '20px', textAlign: 'center', fontSize: '0.9rem' }}>
                        {item.cantidad}
                      </span>
                      <button
                        className="btn-icon btn-sm"
                        style={{ width: '26px', height: '26px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
                        onClick={() => updateQuantity(item.producto_id, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div style={{ fontWeight: '700', minWidth: '70px', textAlign: 'right', fontSize: '0.95rem' }}>
                      {formatCurrency(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Footer / Totals */}
          <div style={{ borderTop: '2px solid var(--border-color)', padding: 'var(--space-md)', background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.9rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal:</span>
              <span>{formatCurrency(subtotalCart)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Descuento ($):</span>
              <input
                type="number"
                min="0"
                step="5"
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="form-input form-input-sm"
                style={{ width: '80px', textAlign: 'right' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: '700' }}>TOTAL:</span>
              <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--color-primary)' }}>
                {formatCurrency(totalCart)}
              </span>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: '1.1rem', fontWeight: '700', borderRadius: 'var(--radius-md)' }}
              disabled={cart.length === 0}
              onClick={handleOpenCheckout}
            >
              COBRAR {formatCurrency(totalCart)}
            </button>
          </div>
        </div>
      </div>

      {/* MODAL 1: Open Cash Register Session */}
      {showOpenRegisterModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '12px' }}>Apertura de Turno de Caja</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
              Ingresa el fondo inicial de efectivo con el que se inicia el turno en la gaveta.
            </p>
            <form onSubmit={handleOpenRegister}>
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Monto Inicial en Efectivo ($ MXN):</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0"
                  className="form-input"
                  value={initialCashAmount}
                  onChange={(e) => setInitialCashAmount(e.target.value)}
                  style={{ fontSize: '1.25rem', fontWeight: 'bold' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowOpenRegisterModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar Apertura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Cobro / Checkout */}
      {showPayModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(2px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: 'var(--space-lg)', position: 'relative' }}>
            <button
              onClick={() => setShowPayModal(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '1.3rem', marginBottom: '4px' }}>Cobrar Ticket</h2>
            <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--color-primary)', marginBottom: '16px' }}>
              {formatCurrency(totalCart)}
            </div>

            {/* Payment method selector buttons */}
            <label className="form-label">Método de Pago:</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '16px' }}>
              <button
                type="button"
                className={`btn ${paymentMethod === 'EFECTIVO' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setPaymentMethod('EFECTIVO')}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 6px', gap: '4px' }}
              >
                <Banknote size={22} />
                <span style={{ fontSize: '0.85rem' }}>Efectivo</span>
              </button>
              <button
                type="button"
                className={`btn ${paymentMethod === 'TARJETA' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setPaymentMethod('TARJETA');
                  setAmountReceived(totalCart.toString());
                }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 6px', gap: '4px' }}
              >
                <CreditCard size={22} />
                <span style={{ fontSize: '0.85rem' }}>Tarjeta</span>
              </button>
              <button
                type="button"
                className={`btn ${paymentMethod === 'TRANSFERENCIA' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setPaymentMethod('TRANSFERENCIA');
                  setAmountReceived(totalCart.toString());
                }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 6px', gap: '4px' }}
              >
                <ArrowRightLeft size={22} />
                <span style={{ fontSize: '0.85rem' }}>Transferencia</span>
              </button>
            </div>

            {/* Cash details */}
            {paymentMethod === 'EFECTIVO' && (
              <div style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
                <label className="form-label" style={{ marginBottom: '6px' }}>Monto Recibido ($):</label>
                <input
                  type="number"
                  step="1"
                  className="form-input"
                  style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '8px' }}
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  autoFocus
                />
                
                {/* Fast cash buttons */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  {[50, 100, 200, 500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setAmountReceived(amt.toString())}
                    >
                      ${amt}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAmountReceived(totalCart.toString())}
                  >
                    Exacto
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
                  <span style={{ fontWeight: '600' }}>Cambio a entregar:</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: '800', color: changeDue >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {formatCurrency(changeDue)}
                  </span>
                </div>
              </div>
            )}

            {/* Reference for card or transfer */}
            {paymentMethod !== 'EFECTIVO' && (
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Número de Autorización / Referencia (Opcional):</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ej. Auth #4928"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowPayModal(false)}
                disabled={submittingSale}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '10px 24px', fontWeight: 'bold' }}
                onClick={handleProcessSale}
                disabled={submittingSale}
              >
                {submittingSale ? 'Procesando...' : 'Confirmar Cobro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Printable Thermal Ticket View */}
      {showReceiptModal && completedSale && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, backdropFilter: 'blur(2px)' }}>
          <div className="card" style={{ width: '100%', maxWidth: '380px', padding: 'var(--space-md)', textAlign: 'center' }}>
            {/* The printable ticket layout */}
            <div id="thermal-ticket" style={{ fontFamily: 'monospace', fontSize: '12px', textAlign: 'center', padding: '10px', background: '#fff', color: '#000', borderRadius: '4px', border: '1px dashed #ccc' }}>
              <h2 style={{ fontSize: '16px', margin: '0 0 4px 0' }}>🍓 DON FREZÓN 🍓</h2>
              <p style={{ margin: '0 0 4px 0', fontSize: '11px' }}>Punto de Venta & Especialidades</p>
              <p style={{ margin: '0 0 8px 0', fontSize: '10px' }}>RFC: DFRZ-260101-000</p>
              <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />
              <div style={{ textAlign: 'left', fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
                <span>Folio: <strong>{completedSale.folio}</strong></span>
                <span>{formatDateTime(completedSale.created_at)}</span>
              </div>
              <div style={{ textAlign: 'left', fontSize: '11px' }}>
                Atendió: {user?.nombre}
              </div>
              {completedSale.cliente_nombre && (
                <div style={{ textAlign: 'left', fontSize: '11px' }}>
                  Cliente: {completedSale.cliente_nombre}
                </div>
              )}
              <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

              {/* Items */}
              <table style={{ width: '100%', fontSize: '11px', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #ddd' }}>
                    <th>Cant</th>
                    <th>Prod</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {completedSale.items?.map((it) => (
                    <tr key={it.id}>
                      <td style={{ verticalAlign: 'top' }}>{it.cantidad}x</td>
                      <td style={{ verticalAlign: 'top' }}>{it.producto_nombre}</td>
                      <td style={{ verticalAlign: 'top', textAlign: 'right' }}>{formatCurrency(it.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span>Subtotal:</span>
                <span>{formatCurrency(completedSale.subtotal)}</span>
              </div>
              {Number(completedSale.descuento) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                  <span>Descuento:</span>
                  <span>-{formatCurrency(completedSale.descuento)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 'bold', margin: '4px 0' }}>
                <span>TOTAL:</span>
                <span>{formatCurrency(completedSale.total)}</span>
              </div>

              {completedSale.pagos?.map((p, idx) => (
                <div key={idx} style={{ fontSize: '11px', textAlign: 'left', marginTop: '4px' }}>
                  <div>Forma de pago: {p.metodo_pago} (${Number(p.monto).toFixed(2)})</div>
                  {p.metodo_pago === 'EFECTIVO' && p.monto_recibido && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Recibido: ${Number(p.monto_recibido).toFixed(2)}</span>
                      <span>Cambio: ${Number(p.cambio).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              ))}

              <div style={{ borderBottom: '1px dashed #000', margin: '8px 0' }} />
              <p style={{ margin: '4px 0', fontSize: '11px', fontWeight: 'bold' }}>¡GRACIAS POR SU COMPRA!</p>
              <p style={{ margin: '0', fontSize: '9px' }}>Visítanos de nuevo pronto 🍓</p>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button
                className="btn btn-outline"
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onClick={() => window.print()}
              >
                <Printer size={16} /> Imprimir
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => setShowReceiptModal(false)}
              >
                Nueva Venta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
