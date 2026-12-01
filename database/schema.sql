-- ============================================================
-- DON FREZÓN POS — Database Schema
-- Version: 1.0.0
-- Engine: MySQL 8.0+ / InnoDB
-- Charset: utf8mb4
-- ============================================================

CREATE DATABASE IF NOT EXISTS don_frezon
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE don_frezon;

-- ============================================================
-- 1. ROLES
-- ============================================================
CREATE TABLE roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- 2. USUARIOS
-- ============================================================
CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INT UNSIGNED NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  ultimo_login TIMESTAMP NULL DEFAULT NULL,
  refresh_token VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_usuarios_email (email),
  INDEX idx_usuarios_rol (rol_id),
  INDEX idx_usuarios_activo (activo),

  CONSTRAINT fk_usuarios_rol
    FOREIGN KEY (rol_id) REFERENCES roles(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 3. CATEGORÍAS
-- ============================================================
CREATE TABLE categorias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_categorias_activo (activo)
) ENGINE=InnoDB;

-- ============================================================
-- 4. PRODUCTOS
-- ============================================================
CREATE TABLE productos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT DEFAULT NULL,
  categoria_id INT UNSIGNED NOT NULL,
  precio_venta DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  costo_estimado DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  imagen_url VARCHAR(500) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_productos_categoria (categoria_id),
  INDEX idx_productos_activo (activo),
  INDEX idx_productos_nombre (nombre),

  CONSTRAINT chk_productos_precio CHECK (precio_venta >= 0),
  CONSTRAINT chk_productos_costo CHECK (costo_estimado >= 0),

  CONSTRAINT fk_productos_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 5. INSUMOS
-- ============================================================
CREATE TABLE insumos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  unidad_medida ENUM('pieza','kilogramo','gramo','litro','mililitro','bolsa','caja','paquete','unidad') NOT NULL DEFAULT 'pieza',
  stock_actual DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
  stock_minimo DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
  costo_promedio DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_insumos_activo (activo),
  INDEX idx_insumos_nombre (nombre),

  CONSTRAINT chk_insumos_stock_minimo CHECK (stock_minimo >= 0),
  CONSTRAINT chk_insumos_costo CHECK (costo_promedio >= 0)
) ENGINE=InnoDB;

-- ============================================================
-- 6. RECETA_DETALLE
-- Each product can have a recipe composed of multiple supplies
-- ============================================================
CREATE TABLE receta_detalle (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id INT UNSIGNED NOT NULL,
  insumo_id INT UNSIGNED NOT NULL,
  cantidad DECIMAL(12,4) NOT NULL,
  unidad_medida ENUM('pieza','kilogramo','gramo','litro','mililitro','bolsa','caja','paquete','unidad') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_receta_producto (producto_id),
  INDEX idx_receta_insumo (insumo_id),
  UNIQUE INDEX idx_receta_producto_insumo (producto_id, insumo_id),

  CONSTRAINT chk_receta_cantidad CHECK (cantidad > 0),

  CONSTRAINT fk_receta_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_receta_insumo
    FOREIGN KEY (insumo_id) REFERENCES insumos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 7. COMPRAS
-- ============================================================
CREATE TABLE compras (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  folio VARCHAR(30) NOT NULL UNIQUE,
  proveedor VARCHAR(200) DEFAULT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  notas TEXT DEFAULT NULL,
  fecha DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_compras_fecha (fecha),
  INDEX idx_compras_folio (folio),
  INDEX idx_compras_usuario (usuario_id),

  CONSTRAINT chk_compras_total CHECK (total >= 0),

  CONSTRAINT fk_compras_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 8. COMPRA_DETALLE
-- ============================================================
CREATE TABLE compra_detalle (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  compra_id INT UNSIGNED NOT NULL,
  insumo_id INT UNSIGNED NOT NULL,
  cantidad DECIMAL(12,4) NOT NULL,
  unidad_medida ENUM('pieza','kilogramo','gramo','litro','mililitro','bolsa','caja','paquete','unidad') NOT NULL,
  costo_unitario DECIMAL(12,4) NOT NULL,
  costo_total DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_compra_det_compra (compra_id),
  INDEX idx_compra_det_insumo (insumo_id),

  CONSTRAINT chk_compra_det_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_compra_det_costo CHECK (costo_unitario >= 0),
  CONSTRAINT chk_compra_det_total CHECK (costo_total >= 0),

  CONSTRAINT fk_compra_det_compra
    FOREIGN KEY (compra_id) REFERENCES compras(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_compra_det_insumo
    FOREIGN KEY (insumo_id) REFERENCES insumos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 9. MOVIMIENTOS_INVENTARIO
-- ============================================================
CREATE TABLE movimientos_inventario (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  insumo_id INT UNSIGNED NOT NULL,
  tipo ENUM('ENTRADA','SALIDA','AJUSTE','CONSUMO_VENTA','DEVOLUCION') NOT NULL,
  cantidad DECIMAL(12,4) NOT NULL,
  stock_anterior DECIMAL(12,4) NOT NULL,
  stock_nuevo DECIMAL(12,4) NOT NULL,
  referencia_tipo VARCHAR(50) DEFAULT NULL COMMENT 'COMPRA, VENTA, AJUSTE_MANUAL',
  referencia_id INT UNSIGNED DEFAULT NULL,
  motivo VARCHAR(255) DEFAULT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_mov_inv_insumo (insumo_id),
  INDEX idx_mov_inv_tipo (tipo),
  INDEX idx_mov_inv_fecha (created_at),
  INDEX idx_mov_inv_usuario (usuario_id),
  INDEX idx_mov_inv_referencia (referencia_tipo, referencia_id),

  CONSTRAINT fk_mov_inv_insumo
    FOREIGN KEY (insumo_id) REFERENCES insumos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_mov_inv_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 10. CLIENTES
-- ============================================================
CREATE TABLE clientes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  telefono VARCHAR(20) DEFAULT NULL,
  email VARCHAR(150) DEFAULT NULL,
  notas TEXT DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_clientes_nombre (nombre),
  INDEX idx_clientes_telefono (telefono)
) ENGINE=InnoDB;

-- ============================================================
-- 11. CAJAS (Cash Register Sessions)
-- ============================================================
CREATE TABLE cajas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  monto_inicial DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  monto_final_esperado DECIMAL(12,2) DEFAULT NULL,
  monto_final_contado DECIMAL(12,2) DEFAULT NULL,
  diferencia DECIMAL(12,2) DEFAULT NULL,
  ventas_efectivo DECIMAL(12,2) DEFAULT NULL,
  ventas_tarjeta DECIMAL(12,2) DEFAULT NULL,
  ventas_transferencia DECIMAL(12,2) DEFAULT NULL,
  total_ventas INT UNSIGNED DEFAULT NULL,
  estatus ENUM('ABIERTA','CERRADA') NOT NULL DEFAULT 'ABIERTA',
  notas TEXT DEFAULT NULL,
  fecha_apertura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_cierre TIMESTAMP NULL DEFAULT NULL,

  INDEX idx_cajas_usuario (usuario_id),
  INDEX idx_cajas_estatus (estatus),
  INDEX idx_cajas_fecha (fecha_apertura),

  CONSTRAINT chk_cajas_monto_inicial CHECK (monto_inicial >= 0),

  CONSTRAINT fk_cajas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 12. VENTAS
-- ============================================================
CREATE TABLE ventas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  folio VARCHAR(30) NOT NULL UNIQUE,
  usuario_id INT UNSIGNED NOT NULL,
  cliente_id INT UNSIGNED DEFAULT NULL,
  caja_id INT UNSIGNED DEFAULT NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  descuento DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  estatus ENUM('COMPLETADA','CANCELADA','DEVUELTA') NOT NULL DEFAULT 'COMPLETADA',
  motivo_cancelacion VARCHAR(255) DEFAULT NULL,
  cancelado_por INT UNSIGNED DEFAULT NULL,
  fecha_cancelacion TIMESTAMP NULL DEFAULT NULL,
  idempotency_key VARCHAR(100) DEFAULT NULL,
  notas TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE INDEX idx_ventas_idempotency (idempotency_key),
  INDEX idx_ventas_folio (folio),
  INDEX idx_ventas_usuario (usuario_id),
  INDEX idx_ventas_cliente (cliente_id),
  INDEX idx_ventas_caja (caja_id),
  INDEX idx_ventas_estatus (estatus),
  INDEX idx_ventas_fecha (created_at),

  CONSTRAINT chk_ventas_subtotal CHECK (subtotal >= 0),
  CONSTRAINT chk_ventas_descuento CHECK (descuento >= 0),
  CONSTRAINT chk_ventas_total CHECK (total >= 0),

  CONSTRAINT fk_ventas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_ventas_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_ventas_caja
    FOREIGN KEY (caja_id) REFERENCES cajas(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 13. VENTA_DETALLE
-- ============================================================
CREATE TABLE venta_detalle (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id INT UNSIGNED NOT NULL,
  producto_id INT UNSIGNED NOT NULL,
  cantidad INT UNSIGNED NOT NULL DEFAULT 1,
  precio_unitario DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_venta_det_venta (venta_id),
  INDEX idx_venta_det_producto (producto_id),

  CONSTRAINT chk_venta_det_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_venta_det_precio CHECK (precio_unitario >= 0),
  CONSTRAINT chk_venta_det_subtotal CHECK (subtotal >= 0),

  CONSTRAINT fk_venta_det_venta
    FOREIGN KEY (venta_id) REFERENCES ventas(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_venta_det_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 14. PAGOS
-- ============================================================
CREATE TABLE pagos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id INT UNSIGNED NOT NULL,
  metodo_pago ENUM('EFECTIVO','TARJETA','TRANSFERENCIA') NOT NULL,
  monto DECIMAL(12,2) NOT NULL,
  monto_recibido DECIMAL(12,2) DEFAULT NULL COMMENT 'Solo para efectivo',
  cambio DECIMAL(12,2) DEFAULT NULL COMMENT 'Solo para efectivo',
  referencia VARCHAR(100) DEFAULT NULL COMMENT 'Referencia de tarjeta/transferencia',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_pagos_venta (venta_id),
  INDEX idx_pagos_metodo (metodo_pago),

  CONSTRAINT chk_pagos_monto CHECK (monto >= 0),

  CONSTRAINT fk_pagos_venta
    FOREIGN KEY (venta_id) REFERENCES ventas(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- 15. PEDIDOS
-- ============================================================
CREATE TABLE pedidos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  folio VARCHAR(30) NOT NULL UNIQUE,
  cliente_id INT UNSIGNED DEFAULT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  descuento DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  metodo_pago ENUM('EFECTIVO','TARJETA','TRANSFERENCIA') DEFAULT NULL,
  estatus ENUM('PENDIENTE','EN_PREPARACION','LISTO','ENTREGADO','CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
  notas TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_pedidos_folio (folio),
  INDEX idx_pedidos_cliente (cliente_id),
  INDEX idx_pedidos_usuario (usuario_id),
  INDEX idx_pedidos_estatus (estatus),
  INDEX idx_pedidos_fecha (created_at),

  CONSTRAINT fk_pedidos_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_pedidos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 16. PEDIDO_DETALLE
-- ============================================================
CREATE TABLE pedido_detalle (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT UNSIGNED NOT NULL,
  producto_id INT UNSIGNED NOT NULL,
  cantidad INT UNSIGNED NOT NULL DEFAULT 1,
  precio_unitario DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_pedido_det_pedido (pedido_id),
  INDEX idx_pedido_det_producto (producto_id),

  CONSTRAINT chk_pedido_det_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_pedido_det_precio CHECK (precio_unitario >= 0),

  CONSTRAINT fk_pedido_det_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pedido_det_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- 17. MOVIMIENTOS_CAJA
-- ============================================================
CREATE TABLE movimientos_caja (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  caja_id INT UNSIGNED NOT NULL,
  venta_id INT UNSIGNED DEFAULT NULL,
  tipo ENUM('APERTURA','VENTA','RETIRO','DEPOSITO','CIERRE') NOT NULL,
  metodo_pago ENUM('EFECTIVO','TARJETA','TRANSFERENCIA') DEFAULT NULL,
  monto DECIMAL(12,2) NOT NULL,
  descripcion VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_mov_caja_caja (caja_id),
  INDEX idx_mov_caja_venta (venta_id),

  CONSTRAINT fk_mov_caja_caja
    FOREIGN KEY (caja_id) REFERENCES cajas(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_mov_caja_venta
    FOREIGN KEY (venta_id) REFERENCES ventas(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- 18. AUDITORÍA
-- ============================================================
CREATE TABLE auditoria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED DEFAULT NULL,
  accion VARCHAR(50) NOT NULL,
  modulo VARCHAR(50) NOT NULL,
  registro_id INT UNSIGNED DEFAULT NULL,
  descripcion TEXT DEFAULT NULL,
  datos_anteriores JSON DEFAULT NULL,
  datos_nuevos JSON DEFAULT NULL,
  ip VARCHAR(45) DEFAULT NULL,
  user_agent VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_auditoria_usuario (usuario_id),
  INDEX idx_auditoria_accion (accion),
  INDEX idx_auditoria_modulo (modulo),
  INDEX idx_auditoria_fecha (created_at),

  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- 19. CONFIGURACIÓN
-- ============================================================
CREATE TABLE configuracion (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  clave VARCHAR(100) NOT NULL UNIQUE,
  valor TEXT NOT NULL,
  descripcion VARCHAR(255) DEFAULT NULL,
  tipo ENUM('STRING','NUMBER','BOOLEAN','JSON') NOT NULL DEFAULT 'STRING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- DEFAULT CONFIGURATION
-- ============================================================
INSERT INTO configuracion (clave, valor, descripcion, tipo) VALUES
('nombre_negocio', 'Don Frezón', 'Nombre del negocio', 'STRING'),
('permitir_inventario_negativo', 'false', 'Permite vender cuando no hay suficiente inventario', 'BOOLEAN'),
('moneda', 'MXN', 'Moneda del sistema', 'STRING'),
('iva_porcentaje', '0', 'Porcentaje de IVA (0 si ya está incluido en precio)', 'NUMBER'),
('folio_prefijo', 'DF', 'Prefijo para folios de ventas', 'STRING');

-- ============================================================
-- DEFAULT ROLES
-- ============================================================
INSERT INTO roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador del sistema con acceso total'),
('ENCARGADO', 'Encargado de sucursal con acceso operativo'),
('CAJERO', 'Cajero con acceso limitado a ventas y caja');
