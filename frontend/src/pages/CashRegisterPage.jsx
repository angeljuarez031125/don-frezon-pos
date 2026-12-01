import React, { useState, useEffect } from 'react';
import {
  Banknote, ArrowDownCircle, ArrowUpCircle, Lock, Unlock, History,
  DollarSign, CreditCard, ArrowRightLeft, AlertCircle, RefreshCw, Eye
} from 'lucide-react';
import { cashRegisterService } from '../services/cashRegisterService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function CashRegisterPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [activeSession, setActiveSession] = useState(null);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [selectedPastSession, setSelectedPastSession] = useState(null);

  // Form states
  const [initialAmount, setInitialAmount] = useState('200');
  const [moveType, setMoveType] = useState('RETIRO');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveDesc, setMoveDesc] = useState('');
  const [countedCash, setCountedCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const active = await cashRegisterService.getActive();
      setActiveSession(active || null);

      if (active?.id) {
        const sumData = await cashRegisterService.getSummary(active.id);
        setSummary(sumData);
      } else {
        setSummary(null);
      }

      const histData = await cashRegisterService.getHistory({ limit: 30 });
      setHistory(histData || []);
    } catch (err) {
      showError('Error al cargar información de caja');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRegister = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await cashRegisterService.open({
        monto_inicial: Number(initialAmount) || 0,
        notas: 'Apertura de turno',
      });
      showSuccess('Caja abierta exitosamente');
      setShowOpenModal(false);
      loadData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al abrir caja');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMovement = async (e) => {
    e.preventDefault();
    if (!moveAmount || Number(moveAmount) <= 0) {
      showError('El monto debe ser mayor a 0');
      return;
    }
    try {
      setSubmitting(true);
      await cashRegisterService.addMovement(activeSession.id, {
        tipo: moveType,
        monto: Number(moveAmount),
        descripcion: moveDesc,
      });
      showSuccess(`Movimiento de ${moveType} registrado correctamente`);
      setShowMoveModal(false);
      setMoveAmount('');
      setMoveDesc('');
      loadData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al registrar movimiento');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseRegister = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const closed = await cashRegisterService.close(activeSession.id, {
        monto_final_contado: Number(countedCash) || 0,
        notas: closeNotes,
      });
      showSuccess(`Caja cerrada. Diferencia calculada: ${formatCurrency(closed.diferencia)}`);
      setShowCloseModal(false);
      setCountedCash('');
      setCloseNotes('');
      loadData();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al cerrar caja');
    } finally {
      setSubmitting(false);
    }
  };

  // Calculations for close modal
  const expectedCash = summary?.monto_esperado_efectivo || 0;
  const countedNum = Number(countedCash) || 0;
  const diff = countedNum - expectedCash;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Control de Caja</h1>
          <p className="text-secondary text-sm">Apertura, control de efectivo en gaveta y corte de turnos (Arqueos)</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={loadData}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Current Shift Card */}
      {activeSession ? (
        <div className="card" style={{ padding: 'var(--space-lg)', borderLeft: '4px solid var(--color-success)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-md)', marginBottom: 'var(--space-md)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className="badge badge-success" style={{ fontSize: '0.85rem' }}>
                  <Unlock size={14} style={{ marginRight: '4px' }} /> CAJA ABIERTA
                </span>
                <span style={{ fontWeight: '700' }}>Sesión #{activeSession.id}</span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                Cajero: <strong>{activeSession.usuario_nombre}</strong> • Apertura: {formatDateTime(activeSession.fecha_apertura)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setShowMoveModal(true)}>
                <ArrowDownCircle size={16} /> Registrar Entrada / Retiro
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  setCountedCash(expectedCash.toString());
                  setShowCloseModal(true);
                }}
              >
                <Lock size={16} /> Realizar Corte / Cierre de Caja
              </button>
            </div>
          </div>

          {/* Quick Metrics of Active Shift */}
          <div className="stats-grid" style={{ marginBottom: 'var(--space-md)' }}>
            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                <Banknote />
              </div>
              <div className="stat-card-info">
                <div className="stat-card-label">Fondo Inicial</div>
                <div className="stat-card-value">{formatCurrency(summary?.monto_inicial || activeSession.monto_inicial)}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
                <DollarSign />
              </div>
              <div className="stat-card-info">
                <div className="stat-card-label">Ventas en Efectivo</div>
                <div className="stat-card-value">{formatCurrency(summary?.ventas_efectivo)}</div>
                <div className="stat-card-change">{summary?.total_ventas || 0} tickets</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--color-info-bg)', color: 'var(--color-info)' }}>
                <CreditCard />
              </div>
              <div className="stat-card-info">
                <div className="stat-card-label">Ventas Tarjeta / Transf</div>
                <div className="stat-card-value">{formatCurrency((summary?.ventas_tarjeta || 0) + (summary?.ventas_transferencia || 0))}</div>
              </div>
            </div>

            <div className="stat-card" style={{ border: '2px solid var(--color-primary-200)', background: 'var(--color-primary-50)' }}>
              <div className="stat-card-icon" style={{ background: 'var(--color-primary)', color: '#fff' }}>
                <Banknote />
              </div>
              <div className="stat-card-info">
                <div className="stat-card-label" style={{ fontWeight: '700', color: 'var(--color-primary-dark)' }}>Efectivo Esperado en Gaveta</div>
                <div className="stat-card-value" style={{ color: 'var(--color-primary)', fontWeight: '900' }}>
                  {formatCurrency(expectedCash)}
                </div>
              </div>
            </div>
          </div>

          {/* Movements list of current shift */}
          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Movimientos Registrados en el Turno</h4>
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
              {activeSession.movimientos?.length === 0 ? (
                <div style={{ padding: 'var(--space-md)', textAlign: 'center', color: 'var(--text-secondary)' }}>Sin movimientos aún</div>
              ) : (
                <table className="table" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Hora</th>
                      <th>Tipo</th>
                      <th>Método</th>
                      <th>Monto</th>
                      <th>Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeSession.movimientos?.map((m) => (
                      <tr key={m.id}>
                        <td>{formatDateTime(m.created_at)}</td>
                        <td>
                          <span className={`badge ${m.tipo === 'VENTA' || m.tipo === 'DEPOSITO' ? 'badge-success' : 'badge-secondary'}`}>
                            {m.tipo}
                          </span>
                        </td>
                        <td>{m.metodo_pago || 'EFECTIVO'}</td>
                        <td style={{ fontWeight: '600' }}>{formatCurrency(m.monto)}</td>
                        <td>{m.descripcion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Caja Cerrada banner */
        <div className="card" style={{ padding: 'var(--space-2xl)', textAlign: 'center', background: 'var(--bg-surface)' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto', color: 'var(--text-tertiary)' }}>
            <Lock size={30} />
          </div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>La caja está cerrada</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 20px auto', fontSize: '0.95rem' }}>
            No hay una sesión activa en este momento. Registra un fondo inicial de efectivo para comenzar el turno.
          </p>
          <button className="btn btn-primary" style={{ padding: '10px 24px', fontSize: '1rem' }} onClick={() => setShowOpenModal(true)}>
            <Unlock size={18} /> Abrir Turno de Caja
          </button>
        </div>
      )}

      {/* Historical Cash Register Sessions */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <History size={18} />
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Historial de Cortes y Arqueos Anteriores</h3>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Cajero</th>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>Fondo Inicial</th>
                <th>Ventas Efectivo</th>
                <th>Efectivo Esperado</th>
                <th>Efectivo Contado</th>
                <th>Diferencia</th>
                <th>Estatus</th>
                <th style={{ textAlign: 'right' }}>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11" style={{ textAlign: 'center', padding: 'var(--space-lg)' }}>Cargando historial...</td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan="11" style={{ textAlign: 'center', padding: 'var(--space-lg)', color: 'var(--text-secondary)' }}>
                    No hay cortes de caja registrados
                  </td>
                </tr>
              ) : (
                history.map((ses) => (
                  <tr key={ses.id}>
                    <td style={{ fontWeight: '700' }}>#{ses.id}</td>
                    <td>{ses.usuario_nombre}</td>
                    <td style={{ fontSize: '0.85rem' }}>{formatDateTime(ses.fecha_apertura)}</td>
                    <td style={{ fontSize: '0.85rem' }}>{ses.fecha_cierre ? formatDateTime(ses.fecha_cierre) : <span className="text-secondary">—</span>}</td>
                    <td>{formatCurrency(ses.monto_inicial)}</td>
                    <td>{formatCurrency(ses.ventas_efectivo || 0)}</td>
                    <td>{ses.monto_final_esperado ? formatCurrency(ses.monto_final_esperado) : '—'}</td>
                    <td>{ses.monto_final_contado ? formatCurrency(ses.monto_final_contado) : '—'}</td>
                    <td>
                      {ses.diferencia !== null && ses.diferencia !== undefined ? (
                        <span style={{ fontWeight: '700', color: Number(ses.diferencia) === 0 ? 'var(--color-success)' : Number(ses.diferencia) > 0 ? 'var(--color-info)' : 'var(--color-danger)' }}>
                          {Number(ses.diferencia) > 0 ? `+${formatCurrency(ses.diferencia)}` : formatCurrency(ses.diferencia)}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className={`badge ${ses.estatus === 'ABIERTA' ? 'badge-success' : 'badge-secondary'}`}>
                        {ses.estatus}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-icon btn-sm"
                        title="Ver movimientos"
                        onClick={async () => {
                          const data = await cashRegisterService.getById(ses.id);
                          setSelectedPastSession(data);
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

      {/* MODAL 1: Open Cash Session */}
      {showOpenModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '8px' }}>Abrir Turno de Caja</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '16px' }}>
              Registra el dinero en efectivo que hay en la gaveta para iniciar el turno.
            </p>
            <form onSubmit={handleOpenRegister}>
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Monto Inicial en Efectivo ($ MXN):</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className="form-input"
                  style={{ fontSize: '1.3rem', fontWeight: 'bold' }}
                  value={initialAmount}
                  onChange={(e) => setInitialAmount(e.target.value)}
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowOpenModal(false)} disabled={submitting}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Abriendo...' : 'Confirmar Apertura'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Add Cash Movement (Withdrawal / Deposit) */}
      {showMoveModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '8px' }}>Movimiento de Efectivo</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '16px' }}>
              Registra entradas o salidas extraordinarias de efectivo de la gaveta.
            </p>
            <form onSubmit={handleAddMovement}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Tipo de Movimiento:</label>
                <select className="form-input" value={moveType} onChange={(e) => setMoveType(e.target.value)}>
                  <option value="RETIRO">Retiro de Efectivo (Salida de dinero)</option>
                  <option value="DEPOSITO">Depósito de Efectivo (Ingreso de cambio)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Monto ($ MXN):</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  required
                  className="form-input"
                  style={{ fontSize: '1.2rem', fontWeight: 'bold' }}
                  value={moveAmount}
                  onChange={(e) => setMoveAmount(e.target.value)}
                  placeholder="0.00"
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Descripción / Motivo:</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Ej. Pago a proveedor menor, compra de hielo, etc."
                  value={moveDesc}
                  onChange={(e) => setMoveDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowMoveModal(false)} disabled={submitting}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : 'Guardar Movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Close Cash Register (Corte Z) */}
      {showCloseModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '460px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '4px' }}>Corte y Cierre de Caja (Arqueo)</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
              Cuenta el dinero físico en la gaveta y captura el monto final.
            </p>

            <form onSubmit={handleCloseRegister}>
              <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Fondo Inicial:</span>
                  <strong>{formatCurrency(summary?.monto_inicial)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Ventas en Efectivo:</span>
                  <strong>+{formatCurrency(summary?.ventas_efectivo)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Depósitos / Entradas:</span>
                  <strong>+{formatCurrency(summary?.depositos_efectivo)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Retiros / Salidas:</span>
                  <strong>-{formatCurrency(summary?.retiros_efectivo)}</strong>
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', margin: '6px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 'bold' }}>
                  <span>Efectivo Esperado:</span>
                  <span style={{ color: 'var(--color-primary)' }}>{formatCurrency(expectedCash)}</span>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Efectivo Físico Contado ($ MXN) *:</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className="form-input"
                  style={{ fontSize: '1.3rem', fontWeight: 'bold' }}
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Difference calculation */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', borderRadius: 'var(--radius-sm)', background: diff === 0 ? 'var(--color-success-bg)' : diff > 0 ? 'var(--color-info-bg)' : 'var(--color-danger-bg)', marginBottom: '16px' }}>
                <span style={{ fontWeight: '600' }}>
                  {diff === 0 ? 'Caja cuadrada exactamente' : diff > 0 ? 'Sobrante en caja:' : 'Faltante en caja:'}
                </span>
                <span style={{ fontSize: '1.2rem', fontWeight: '800', color: diff === 0 ? 'var(--color-success)' : diff > 0 ? 'var(--color-info)' : 'var(--color-danger)' }}>
                  {formatCurrency(diff)}
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Notas o aclaraciones del corte:</label>
                <textarea
                  className="form-input"
                  rows="2"
                  placeholder="Observaciones de discrepancias, billetes falsos, etc."
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCloseModal(false)} disabled={submitting}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger" disabled={submitting}>
                  {submitting ? 'Cerrando...' : 'Confirmar Cierre de Caja'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Past Session Inspection */}
      {selectedPastSession && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: 'var(--space-lg)', position: 'relative' }}>
            <button
              onClick={() => setSelectedPastSession(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              ✕
            </button>
            <h3 style={{ marginBottom: '6px' }}>Corte de Caja #{selectedPastSession.id}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '12px' }}>
              Atendida por: {selectedPastSession.usuario_nombre}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.875rem', marginBottom: '12px' }}>
              <div>Apertura: {formatDateTime(selectedPastSession.fecha_apertura)}</div>
              <div>Cierre: {formatDateTime(selectedPastSession.fecha_cierre)}</div>
              <div>Fondo Inicial: <strong>{formatCurrency(selectedPastSession.monto_inicial)}</strong></div>
              <div>Ventas Efectivo: <strong>{formatCurrency(selectedPastSession.ventas_efectivo)}</strong></div>
              <div>Esperado: <strong>{formatCurrency(selectedPastSession.monto_final_esperado)}</strong></div>
              <div>Contado: <strong>{formatCurrency(selectedPastSession.monto_final_contado)}</strong></div>
            </div>

            <div style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', background: Number(selectedPastSession.diferencia) === 0 ? 'var(--color-success-bg)' : 'var(--color-danger-bg)', marginBottom: '12px', fontWeight: 'bold' }}>
              Diferencia: {formatCurrency(selectedPastSession.diferencia)}
            </div>

            {selectedPastSession.notas && (
              <div style={{ fontSize: '0.85rem', color: '#555', marginBottom: '12px', fontStyle: 'italic' }}>
                Notas: {selectedPastSession.notas}
              </div>
            )}

            <h4 style={{ fontSize: '0.9rem', marginBottom: '6px' }}>Movimientos:</h4>
            <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.8rem' }}>
              <table className="table">
                <tbody>
                  {selectedPastSession.movimientos?.map((m) => (
                    <tr key={m.id}>
                      <td>{m.tipo}</td>
                      <td>{formatCurrency(m.monto)}</td>
                      <td>{m.descripcion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={() => setSelectedPastSession(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
