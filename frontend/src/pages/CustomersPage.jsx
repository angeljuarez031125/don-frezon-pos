import React, { useState, useEffect } from 'react';
import {
  Users, Plus, Search, Edit2, Trash2, RefreshCw, Phone, Mail
} from 'lucide-react';
import { customerService } from '../services/customerService';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function CustomersPage() {
  const { showSuccess, showError } = useToast();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [notas, setNotas] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await customerService.getAll({ search });
      setCustomers(data || []);
    } catch (err) {
      showError('Error al cargar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (cust = null) => {
    if (cust) {
      setEditingCustomer(cust);
      setNombre(cust.nombre || '');
      setTelefono(cust.telefono || '');
      setEmail(cust.email || '');
      setNotas(cust.notas || '');
    } else {
      setEditingCustomer(null);
      setNombre('');
      setTelefono('');
      setEmail('');
      setNotas('');
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    try {
      setSubmitting(true);
      const payload = { nombre, telefono, email, notas };

      if (editingCustomer) {
        await customerService.update(editingCustomer.id, payload);
        showSuccess('Cliente actualizado exitosamente');
      } else {
        await customerService.create(payload);
        showSuccess('Cliente registrado exitosamente');
      }

      setShowModal(false);
      loadCustomers();
    } catch (err) {
      showError(err.response?.data?.message || 'Error al guardar cliente');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`¿Estás seguro de eliminar a ${name}?`)) return;
    try {
      await customerService.delete(id);
      showSuccess('Cliente eliminado');
      loadCustomers();
    } catch (err) {
      showError('Error al eliminar cliente');
    }
  };

  const filteredCustomers = customers.filter((c) =>
    c.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (c.telefono && c.telefono.includes(search))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Directorio de Clientes</h1>
          <p className="text-secondary text-sm">Registro de clientes frecuentes para folios y pedidos</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => handleOpenModal()}>
          <Plus size={16} /> Nuevo Cliente
        </button>
      </div>

      {/* Search Bar */}
      <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            className="form-input form-input-sm"
            style={{ paddingLeft: '32px' }}
            placeholder="Buscar por nombre o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-outline btn-sm" onClick={loadCustomers}>
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>

      {/* Customers Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Correo Electrónico</th>
                <th>Notas</th>
                <th>Registro</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Cargando clientes...</td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-secondary)' }}>
                    No hay clientes registrados
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: '600' }}>{c.nombre}</td>
                    <td>
                      {c.telefono ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={14} style={{ color: 'var(--text-tertiary)' }} /> {c.telefono}
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      {c.email ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={14} style={{ color: 'var(--text-tertiary)' }} /> {c.email}
                        </div>
                      ) : '—'}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{c.notas || '—'}</td>
                    <td style={{ fontSize: '0.85rem' }}>{formatDateTime(c.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button className="btn-icon btn-sm" onClick={() => handleOpenModal(c)} title="Editar">
                          <Edit2 size={15} />
                        </button>
                        <button className="btn-icon btn-sm text-danger" onClick={() => handleDelete(c.id, c.nombre)} title="Eliminar">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Customer Form */}
      {showModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: 'var(--space-lg)' }}>
            <h3 style={{ marginBottom: '16px' }}>{editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Nombre Completo *:</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Ej. Juan Pérez"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Teléfono (WhatsApp / Celular):</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ej. 55 1234 5678"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Correo Electrónico:</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="ejemplo@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Notas / Preferencias:</label>
                <textarea
                  className="form-input"
                  rows="2"
                  placeholder="Ej. Prefiere crema baja en azúcar, cliente de viernes..."
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)} disabled={submitting}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Guardando...' : editingCustomer ? 'Guardar Cambios' : 'Crear Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
