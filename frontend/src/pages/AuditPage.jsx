import React, { useState, useEffect } from 'react';
import { Shield, Search, RefreshCw, Eye, Calendar, UserCheck } from 'lucide-react';
import { auditService } from '../services/auditService';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function AuditPage() {
  const { showError } = useToast();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    fetchLogs();
  }, [selectedModule, selectedAction]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const data = await auditService.getLog({
        modulo: selectedModule || null,
        accion: selectedAction || null,
        limit: 100,
      });
      setLogs(data || []);
    } catch {
      showError('Error al cargar bitácora de auditoría');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Bitácora de Auditoría</h1>
          <p className="text-secondary text-sm">Registro inmutable de actividades, inicios de sesión y modificaciones</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={fetchLogs}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: 'var(--space-md)' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <label className="form-label">Filtrar por Módulo:</label>
            <select
              className="form-input form-input-sm"
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
            >
              <option value="">Todos los módulos</option>
              <option value="AUTH">Autenticación (AUTH)</option>
              <option value="VENTAS">Ventas</option>
              <option value="CAJA">Caja</option>
              <option value="PRODUCTOS">Productos</option>
              <option value="INSUMOS">Insumos</option>
              <option value="RECETAS">Recetas</option>
              <option value="USUARIOS">Usuarios</option>
              <option value="CONFIGURACION">Configuración</option>
            </select>
          </div>

          <div>
            <label className="form-label">Filtrar por Acción:</label>
            <select
              className="form-input form-input-sm"
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
            >
              <option value="">Todas las acciones</option>
              <option value="LOGIN">Inicio de Sesión (LOGIN)</option>
              <option value="LOGOUT">Cierre de Sesión (LOGOUT)</option>
              <option value="REGISTRAR_VENTA">Registrar Venta</option>
              <option value="CANCELAR_VENTA">Cancelar Venta</option>
              <option value="APERTURA_CAJA">Apertura de Caja</option>
              <option value="CIERRE_CAJA">Cierre de Caja</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table" style={{ fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Fecha y Hora</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Módulo</th>
                <th>Descripción</th>
                <th>IP</th>
                <th style={{ textAlign: 'right' }}>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Cargando registros de auditoría...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                    No hay eventos registrados
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatDateTime(log.created_at)}</td>
                    <td style={{ fontWeight: '600' }}>{log.usuario_nombre || 'Sistema'}</td>
                    <td>
                      <span className={`badge ${
                        log.accion.includes('CANCEL') || log.accion.includes('ELIMIN')
                          ? 'badge-danger'
                          : log.accion.includes('LOGIN') || log.accion.includes('APERTURA')
                          ? 'badge-success'
                          : 'badge-secondary'
                      }`}>
                        {log.accion}
                      </span>
                    </td>
                    <td>{log.modulo}</td>
                    <td>{log.descripcion}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{log.ip || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      {(log.datos_anteriores || log.datos_nuevos) && (
                        <button
                          className="btn-icon btn-sm"
                          title="Ver cambios"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Changes JSON viewer */}
      {selectedLog && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto', padding: 'var(--space-lg)', position: 'relative' }}>
            <button
              onClick={() => setSelectedLog(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              ✕
            </button>
            <h3 style={{ marginBottom: '8px' }}>Detalle de Cambio: {selectedLog.accion}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
              {selectedLog.descripcion} • {formatDateTime(selectedLog.created_at)}
            </p>

            {selectedLog.datos_anteriores && (
              <div style={{ marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--color-danger)', marginBottom: '4px' }}>Datos Anteriores:</h4>
                <pre style={{ background: '#f8f8f8', padding: '10px', borderRadius: '4px', fontSize: '11px', overflowX: 'auto' }}>
                  {typeof selectedLog.datos_anteriores === 'string'
                    ? selectedLog.datos_anteriores
                    : JSON.stringify(selectedLog.datos_anteriores, null, 2)}
                </pre>
              </div>
            )}

            {selectedLog.datos_nuevos && (
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--color-success)', marginBottom: '4px' }}>Datos Nuevos:</h4>
                <pre style={{ background: '#f8f8f8', padding: '10px', borderRadius: '4px', fontSize: '11px', overflowX: 'auto' }}>
                  {typeof selectedLog.datos_nuevos === 'string'
                    ? selectedLog.datos_nuevos
                    : JSON.stringify(selectedLog.datos_nuevos, null, 2)}
                </pre>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setSelectedLog(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
