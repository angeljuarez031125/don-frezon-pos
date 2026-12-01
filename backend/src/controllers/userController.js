const userService = require('../services/userService');
const auditService = require('../services/auditService');

const userController = {
  /**
   * GET /api/users
   */
  async getAll(req, res, next) {
    try {
      const { search, rol_id, activo } = req.query;
      const users = await userService.getAll({
        search,
        rolId: rol_id ? parseInt(rol_id) : undefined,
        activo: activo !== undefined ? activo === 'true' || activo === '1' : undefined,
      });
      res.json({ success: true, data: users });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/users/:id
   */
  async getById(req, res, next) {
    try {
      const user = await userService.getById(parseInt(req.params.id));
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/users
   */
  async create(req, res, next) {
    try {
      const { nombre, email, password, rol_id } = req.body;
      const user = await userService.create({
        nombre,
        email,
        password,
        rolId: rol_id,
      });

      await auditService.log(req, {
        accion: 'CREAR_USUARIO',
        modulo: 'USUARIOS',
        registroId: user.id,
        descripcion: `Usuario creado: ${email} (${user.rol})`,
        datosNuevos: { nombre, email, rol: user.rol },
      });

      res.status(201).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/users/:id
   */
  async update(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      const previousUser = await userService.getById(id);
      const { nombre, email, rol_id, activo } = req.body;

      const user = await userService.update(id, {
        nombre,
        email,
        rolId: rol_id,
        activo,
      });

      await auditService.log(req, {
        accion: 'EDITAR_USUARIO',
        modulo: 'USUARIOS',
        registroId: id,
        descripcion: `Usuario editado: ${user.email}`,
        datosAnteriores: { nombre: previousUser.nombre, email: previousUser.email, rol: previousUser.rol },
        datosNuevos: { nombre: user.nombre, email: user.email, rol: user.rol },
      });

      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PATCH /api/users/:id/toggle-active
   */
  async toggleActive(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      const user = await userService.toggleActive(id);

      await auditService.log(req, {
        accion: 'EDITAR_USUARIO',
        modulo: 'USUARIOS',
        registroId: id,
        descripcion: `Usuario ${user.activo ? 'activado' : 'desactivado'}: ${user.email}`,
      });

      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PATCH /api/users/:id/password
   */
  async changePassword(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      const { password } = req.body;

      await userService.changePassword(id, password);

      await auditService.log(req, {
        accion: 'EDITAR_USUARIO',
        modulo: 'USUARIOS',
        registroId: id,
        descripcion: 'Contraseña actualizada',
      });

      res.json({ success: true, message: 'Contraseña actualizada correctamente' });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/users/roles
   */
  async getRoles(req, res, next) {
    try {
      const roles = await userService.getRoles();
      res.json({ success: true, data: roles });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = userController;
