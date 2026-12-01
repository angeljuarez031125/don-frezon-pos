/**
 * Role constants matching database roles.
 */
export const ROLES = {
  ADMIN: 'ADMIN',
  ENCARGADO: 'ENCARGADO',
  CAJERO: 'CAJERO',
};

/**
 * Route paths for the application.
 */
export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/',
  SALES: '/ventas',
  POS: '/pos',
  ORDERS: '/pedidos',
  PRODUCTS: '/productos',
  CATEGORIES: '/categorias',
  INVENTORY: '/inventario',
  SUPPLIES: '/insumos',
  RECIPES: '/recetas',
  PURCHASES: '/compras',
  CUSTOMERS: '/clientes',
  CASH_REGISTER: '/caja',
  REPORTS: '/reportes',
  USERS: '/usuarios',
  AUDIT: '/auditoria',
  SETTINGS: '/configuracion',
};

/**
 * Sidebar navigation items with role-based visibility.
 */
export const NAV_ITEMS = [
  {
    section: 'Principal',
    items: [
      { path: ROUTES.DASHBOARD, label: 'Dashboard', icon: 'LayoutDashboard', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
      { path: ROUTES.POS, label: 'Punto de Venta', icon: 'ShoppingCart', roles: [ROLES.ADMIN, ROLES.ENCARGADO, ROLES.CAJERO] },
    ],
  },
  {
    section: 'Ventas',
    items: [
      { path: ROUTES.SALES, label: 'Ventas', icon: 'Receipt', roles: [ROLES.ADMIN, ROLES.ENCARGADO, ROLES.CAJERO] },
      // Oculto temporalmente para demo hasta implementar el módulo de pedidos
      // { path: ROUTES.ORDERS, label: 'Pedidos', icon: 'ClipboardList', roles: [ROLES.ADMIN, ROLES.ENCARGADO, ROLES.CAJERO] },
      { path: ROUTES.CUSTOMERS, label: 'Clientes', icon: 'Users', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
    ],
  },
  {
    section: 'Catálogo',
    items: [
      { path: ROUTES.PRODUCTS, label: 'Productos', icon: 'Package', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
      { path: ROUTES.CATEGORIES, label: 'Categorías', icon: 'Tag', roles: [ROLES.ADMIN] },
      { path: ROUTES.SUPPLIES, label: 'Insumos', icon: 'Boxes', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
      { path: ROUTES.RECIPES, label: 'Recetas', icon: 'ChefHat', roles: [ROLES.ADMIN] },
    ],
  },
  {
    section: 'Inventario',
    items: [
      { path: ROUTES.INVENTORY, label: 'Inventario', icon: 'Warehouse', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
      { path: ROUTES.PURCHASES, label: 'Compras', icon: 'ShoppingBag', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
    ],
  },
  {
    section: 'Operaciones',
    items: [
      { path: ROUTES.CASH_REGISTER, label: 'Caja', icon: 'Banknote', roles: [ROLES.ADMIN, ROLES.ENCARGADO, ROLES.CAJERO] },
      { path: ROUTES.REPORTS, label: 'Reportes', icon: 'BarChart3', roles: [ROLES.ADMIN, ROLES.ENCARGADO] },
    ],
  },
  {
    section: 'Sistema',
    items: [
      { path: ROUTES.USERS, label: 'Usuarios', icon: 'UserCog', roles: [ROLES.ADMIN] },
      { path: ROUTES.AUDIT, label: 'Auditoría', icon: 'Shield', roles: [ROLES.ADMIN] },
      { path: ROUTES.SETTINGS, label: 'Configuración', icon: 'Settings', roles: [ROLES.ADMIN] },
    ],
  },
];

/**
 * Payment methods.
 */
export const PAYMENT_METHODS = {
  EFECTIVO: 'EFECTIVO',
  TARJETA: 'TARJETA',
  TRANSFERENCIA: 'TRANSFERENCIA',
};

export const PAYMENT_METHOD_LABELS = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
};

/**
 * Sale statuses.
 */
export const SALE_STATUS = {
  COMPLETADA: 'COMPLETADA',
  CANCELADA: 'CANCELADA',
  DEVUELTA: 'DEVUELTA',
};

/**
 * Order statuses.
 */
export const ORDER_STATUS = {
  PENDIENTE: 'PENDIENTE',
  EN_PREPARACION: 'EN_PREPARACION',
  LISTO: 'LISTO',
  ENTREGADO: 'ENTREGADO',
  CANCELADO: 'CANCELADO',
};

/**
 * Units of measurement.
 */
export const UNITS = [
  { value: 'pieza', label: 'Pieza' },
  { value: 'kilogramo', label: 'Kilogramo (kg)' },
  { value: 'gramo', label: 'Gramo (g)' },
  { value: 'litro', label: 'Litro (L)' },
  { value: 'mililitro', label: 'Mililitro (mL)' },
  { value: 'bolsa', label: 'Bolsa' },
  { value: 'caja', label: 'Caja' },
  { value: 'paquete', label: 'Paquete' },
  { value: 'unidad', label: 'Unidad' },
];

export const UNIT_ABBREVIATIONS = {
  pieza: 'pz',
  kilogramo: 'kg',
  gramo: 'g',
  litro: 'L',
  mililitro: 'mL',
  bolsa: 'bolsa',
  caja: 'caja',
  paquete: 'paq',
  unidad: 'ud',
};
