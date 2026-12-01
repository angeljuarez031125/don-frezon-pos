import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import userService from '../services/userService';
import { formatDateTime } from '../utils/formatters';
import {
  UserPlus, Search, Edit2, ToggleLeft, ToggleRight,
  Key, X, UserCog, Eye, EyeOff,
} from 'lucide-react';

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, rolesRes] = await Promise.all([
        userService.getAll({ search: search || undefined }),
        userService.getRoles(),
      ]);
      setUsers(usersRes.data);
      setRoles(rolesRes.data);
    } catch (err) {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const handleToggleActive = async (user) => {
    try {
      await userService.toggleActive(user.id);
      toast.success(`Usuario ${user.activo ? 'desactivado' : 'activado'}: ${user.email}`);
      setConfirmToggle(null);
      loadUsers();
    } catch (err) {
      toast.error('Error al cambiar estado del usuario');
    }
  };

  const handlePasswordChange = (userId) => {
    setSelectedUserId(userId);
    setPasswordModalOpen(true);
  };

  const handleModalSave = async (formData) => {
    try {
      if (editingUser) {
        await userService.update(editingUser.id, formData);
        toast.success('Usuario actualizado correctamente');
      } else {
        await userService.create(formData);
        toast.success('Usuario creado correctamente');
      }
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      const message = err.response?.data?.message || 'Error al guardar usuario';
      toast.error(message);
      throw err;
    }
  };

  const handlePasswordSave = async (password) => {
    try {
      await userService.changePassword(selectedUserId, password);
      toast.success('Contraseña actualizada correctamente');
      setPasswordModalOpen(false);
    } catch (err) {
      toast.error('Error al actualizar contraseña');
      throw err;
    }
  };

  const getRoleBadgeClass = (rol) => {
    switch (rol) {
      case 'ADMIN': return 'badge-danger';
      case 'ENCARGADO': return 'badge-warning';
      case 'CAJERO': return 'badge-info';
      default: return 'badge-neutral';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Usuarios</h1>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={handleCreate}>
            <UserPlus size={18} />
            Nuevo usuario
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="page-filters">
        <div className="search-input-wrapper">
          <Search size={18} />
          <input
            type="text"
            className="form-input"
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '320px' }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-container">
            <div className="spinner spinner-md" />
            <p>Cargando usuarios...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <UserCog size={48} />
            <h3>No se encontraron usuarios</h3>
            <p>
              {search
                ? 'Intenta con otros términos de búsqueda'
                : 'Crea el primer usuario usando el botón superior'}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="font-semibold">{u.nombre}</span>
                    </td>
                    <td className="text-secondary">{u.email}</td>
                    <td>
                      <span className={`badge ${getRoleBadgeClass(u.rol)}`}>
                        {u.rol}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.activo ? 'badge-success' : 'badge-neutral'}`}>
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="text-secondary text-sm">
                      {formatDateTime(u.ultimo_login)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex items-center gap-xs" style={{ justifyContent: 'flex-end' }}>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Editar"
                          onClick={() => handleEdit(u)}
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Cambiar contraseña"
                          onClick={() => handlePasswordChange(u.id)}
                        >
                          <Key size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          title={u.activo ? 'Desactivar' : 'Activar'}
                          onClick={() => setConfirmToggle(u)}
                        >
                          {u.activo ? (
                            <ToggleRight size={16} style={{ color: 'var(--color-success)' }} />
                          ) : (
                            <ToggleLeft size={16} style={{ color: 'var(--text-tertiary)' }} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <UserFormModal
          user={editingUser}
          roles={roles}
          onSave={handleModalSave}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Password Modal */}
      {passwordModalOpen && (
        <PasswordModal
          onSave={handlePasswordSave}
          onClose={() => setPasswordModalOpen(false)}
        />
      )}

      {/* Toggle Confirmation */}
      {confirmToggle && (
        <div className="modal-overlay" onClick={() => setConfirmToggle(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h3>{confirmToggle.activo ? 'Desactivar' : 'Activar'} usuario</h3>
              <button className="btn-icon btn-ghost btn-sm" onClick={() => setConfirmToggle(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                ¿Estás seguro de {confirmToggle.activo ? 'desactivar' : 'activar'} al usuario{' '}
                <strong>{confirmToggle.nombre}</strong> ({confirmToggle.email})?
              </p>
              {confirmToggle.activo && (
                <p className="text-sm text-secondary" style={{ marginTop: 'var(--space-sm)' }}>
                  El usuario no podrá iniciar sesión hasta que se reactive.
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setConfirmToggle(null)}>
                Cancelar
              </button>
              <button
                className={`btn ${confirmToggle.activo ? 'btn-danger' : 'btn-success'}`}
                onClick={() => handleToggleActive(confirmToggle)}
              >
                {confirmToggle.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * User create/edit form modal.
 */
function UserFormModal({ user, roles, onSave, onClose }) {
  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    email: user?.email || '',
    password: '',
    rol_id: user?.rol_id || (roles[0]?.id || ''),
  });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.nombre.trim()) errs.nombre = 'El nombre es requerido';
    if (!form.email.trim()) errs.email = 'El correo es requerido';
    if (!user && !form.password) errs.password = 'La contraseña es requerida';
    if (!user && form.password && form.password.length < 8)
      errs.password = 'Mínimo 8 caracteres';
    if (!form.rol_id) errs.rol_id = 'El rol es requerido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const data = { ...form, rol_id: parseInt(form.rol_id) };
      if (user) {
        delete data.password;
      }
      await onSave(data);
    } catch {
      // Error handled by parent
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{user ? 'Editar usuario' : 'Nuevo usuario'}</h3>
          <button className="btn-icon btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="user-nombre">Nombre completo</label>
              <input
                id="user-nombre"
                name="nombre"
                type="text"
                className={`form-input ${errors.nombre ? 'error' : ''}`}
                value={form.nombre}
                onChange={handleChange}
                placeholder="Nombre del usuario"
                autoFocus
              />
              {errors.nombre && <span className="form-error">{errors.nombre}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-email">Correo electrónico</label>
              <input
                id="user-email"
                name="email"
                type="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                value={form.email}
                onChange={handleChange}
                placeholder="correo@ejemplo.com"
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {!user && (
              <div className="form-group">
                <label className="form-label" htmlFor="user-password">Contraseña</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="user-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input ${errors.password ? 'error' : ''}`}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Mínimo 8 caracteres"
                    style={{ paddingRight: '3rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-tertiary)',
                      cursor: 'pointer',
                    }}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="user-rol">Rol</label>
              <select
                id="user-rol"
                name="rol_id"
                className={`form-select ${errors.rol_id ? 'error' : ''}`}
                value={form.rol_id}
                onChange={handleChange}
              >
                <option value="">Seleccionar rol</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} — {r.descripcion}
                  </option>
                ))}
              </select>
              {errors.rol_id && <span className="form-error">{errors.rol_id}</span>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <div className="spinner spinner-sm" style={{ borderTopColor: '#fff' }} />
                  Guardando...
                </>
              ) : user ? (
                'Guardar cambios'
              ) : (
                'Crear usuario'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Password change modal.
 */
function PasswordModal({ onSave, onClose }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setSaving(true);
    try {
      await onSave(password);
    } catch {
      // Error handled by parent
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
        <div className="modal-header">
          <h3>Cambiar contraseña</h3>
          <button className="btn-icon btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            {error && (
              <div className="alert alert-danger">
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">Nueva contraseña</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  placeholder="Mínimo 8 caracteres"
                  autoFocus
                  style={{ paddingRight: '3rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-tertiary)',
                    cursor: 'pointer',
                  }}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-password">Confirmar contraseña</label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                placeholder="Repite la contraseña"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <div className="spinner spinner-sm" style={{ borderTopColor: '#fff' }} />
                  Guardando...
                </>
              ) : (
                'Cambiar contraseña'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
