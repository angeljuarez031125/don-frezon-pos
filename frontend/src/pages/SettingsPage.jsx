import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, CheckCircle, ShieldAlert } from 'lucide-react';
import { settingService } from '../services/settingService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';

export default function SettingsPage() {
  const { hasRole } = useAuth();
  const { showSuccess, showError } = useToast();

  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);

  // Editable form fields
  const [nombreNegocio, setNombreNegocio] = useState('Don Frezón');
  const [permitirInventarioNegativo, setPermitirInventarioNegativo] = useState(false);
  const [folioPrefijo, setFolioPrefijo] = useState('DF');
  const [ivaPorcentaje, setIvaPorcentaje] = useState('0');
  const [moneda, setMoneda] = useState('MXN');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await settingService.getAll();
      const map = res.map || {};
      setSettings(map);

      if (map.nombre_negocio) setNombreNegocio(map.nombre_negocio.value);
      if (map.permitir_inventario_negativo) setPermitirInventarioNegativo(map.permitir_inventario_negativo.value === true);
      if (map.folio_prefijo) setFolioPrefijo(map.folio_prefijo.value || 'DF');
      if (map.iva_porcentaje) setIvaPorcentaje(String(map.iva_porcentaje.value || '0'));
      if (map.moneda) setMoneda(map.moneda.value || 'MXN');
    } catch {
      showError('Error al cargar configuración del sistema');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSetting = async (key, value) => {
    try {
      setSavingKey(key);
      await settingService.update(key, value);
      showSuccess(`Configuración "${key}" guardada correctamente`);
      loadSettings();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar configuración');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', maxWidth: '800px' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Configuración del Sistema</h1>
          <p className="text-secondary text-sm">Parámetros operativos de la sucursal, folios e inventario</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={loadSettings}>
          <RefreshCw size={16} /> Recargar
        </button>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="spinner" />
          <p>Cargando parámetros...</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          
          {/* General business settings */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Datos del Establecimiento</h3>
            
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label">Nombre del Negocio (Aparece en tickets):</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-input"
                  value={nombreNegocio}
                  onChange={(e) => setNombreNegocio(e.target.value)}
                />
                <button
                  className="btn btn-primary"
                  disabled={savingKey === 'nombre_negocio'}
                  onClick={() => handleSaveSetting('nombre_negocio', nombreNegocio)}
                >
                  <Save size={16} /> Guardar
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label">Prefijo para Folios de Venta:</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '120px' }}
                  maxLength={5}
                  value={folioPrefijo}
                  onChange={(e) => setFolioPrefijo(e.target.value.toUpperCase())}
                />
                <button
                  className="btn btn-primary"
                  disabled={savingKey === 'folio_prefijo'}
                  onClick={() => handleSaveSetting('folio_prefijo', folioPrefijo)}
                >
                  <Save size={16} /> Guardar
                </button>
              </div>
              <span className="text-secondary" style={{ fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                Ejemplo de folio generado: <strong>{folioPrefijo}-20261017-0001</strong>
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Moneda Operativa:</label>
              <input
                type="text"
                className="form-input"
                style={{ width: '120px' }}
                disabled
                value={moneda}
              />
            </div>
          </div>

          {/* Operational & Inventory Settings */}
          <div className="card" style={{ padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Políticas de Inventario y Ventas</h3>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
              <div>
                <div style={{ fontWeight: '600' }}>Permitir Ventas con Inventario Negativo</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Si está activado, el cajero puede seguir cobrando aunque algún insumo de la receta no tenga stock registrado.
                </div>
              </div>
              <button
                className={`btn ${permitirInventarioNegativo ? 'btn-danger' : 'btn-outline'}`}
                style={{ minWidth: '110px' }}
                disabled={savingKey === 'permitir_inventario_negativo'}
                onClick={() => {
                  const newVal = !permitirInventarioNegativo;
                  setPermitirInventarioNegativo(newVal);
                  handleSaveSetting('permitir_inventario_negativo', newVal.toString());
                }}
              >
                {permitirInventarioNegativo ? 'Habilitado' : 'Bloqueado'}
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">IVA / Impuesto Incluido (%):</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  style={{ width: '120px' }}
                  value={ivaPorcentaje}
                  onChange={(e) => setIvaPorcentaje(e.target.value)}
                />
                <button
                  className="btn btn-primary"
                  disabled={savingKey === 'iva_porcentaje'}
                  onClick={() => handleSaveSetting('iva_porcentaje', ivaPorcentaje)}
                >
                  <Save size={16} /> Guardar
                </button>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
