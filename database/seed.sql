-- ============================================================
-- DON FREZÓN POS — Seed Data (Development)
-- ============================================================
-- NOTE: The admin password must be set via the backend seed script
-- because passwords must be hashed with bcrypt.
-- This file contains only non-sensitive seed data.
-- ============================================================

USE don_frezon;

-- ============================================================
-- CATEGORÍAS
-- ============================================================
INSERT INTO categorias (nombre, descripcion) VALUES
('Fresas', 'Productos principales a base de fresas'),
('Postres', 'Postres y preparaciones especiales'),
('Toppings', 'Toppings y complementos adicionales'),
('Bebidas', 'Bebidas frías y calientes'),
('Complementos', 'Productos complementarios');

-- ============================================================
-- INSUMOS
-- ============================================================
INSERT INTO insumos (nombre, unidad_medida, stock_actual, stock_minimo, costo_promedio) VALUES
('Fresas', 'kilogramo', 0, 5.0000, 0),
('Crema para batir', 'kilogramo', 0, 3.0000, 0),
('Chocolate líquido', 'kilogramo', 0, 2.0000, 0),
('Leche condensada', 'gramo', 0, 500.0000, 0),
('Granola', 'gramo', 0, 300.0000, 0),
('Nutella', 'gramo', 0, 200.0000, 0),
('Galleta triturada', 'gramo', 0, 300.0000, 0),
('Gomitas', 'gramo', 0, 200.0000, 0),
('Bombones', 'pieza', 0, 50.0000, 0),
('Lunetas', 'gramo', 0, 200.0000, 0),
('Vasos 16oz', 'pieza', 0, 100.0000, 0),
('Vasos 12oz', 'pieza', 0, 100.0000, 0),
('Cucharas desechables', 'pieza', 0, 200.0000, 0),
('Tapas para vaso', 'pieza', 0, 100.0000, 0),
('Servilletas', 'pieza', 0, 200.0000, 0);

-- ============================================================
-- PRODUCTOS
-- ============================================================
INSERT INTO productos (nombre, descripcion, categoria_id, precio_venta) VALUES
('Fresas con crema', 'Fresas frescas con crema batida y leche condensada', 1, 65.00),
('Fresas con chocolate', 'Fresas frescas bañadas en chocolate líquido', 1, 75.00),
('Fresas especiales', 'Fresas con crema, chocolate y toppings premium', 1, 95.00),
('Vaso de fresas sencillo', 'Vaso de fresas con crema tamaño regular', 1, 50.00),
('Topping extra granola', 'Porción extra de granola', 3, 15.00),
('Topping extra Nutella', 'Porción extra de Nutella', 3, 20.00),
('Topping extra chocolate', 'Porción extra de chocolate líquido', 3, 15.00),
('Topping extra gomitas', 'Porción extra de gomitas', 3, 15.00),
('Topping extra galleta', 'Porción extra de galleta triturada', 3, 12.00),
('Topping extra bombones', 'Porción extra de bombones', 3, 15.00);

-- ============================================================
-- RECETAS
-- ============================================================

-- Fresas con crema (producto_id = 1)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(1, 1, 200.0000, 'gramo'),      -- Fresas 200g
(1, 2, 100.0000, 'gramo'),      -- Crema 100g
(1, 4, 20.0000, 'gramo'),       -- Leche condensada 20g
(1, 11, 1.0000, 'pieza'),       -- Vaso 16oz
(1, 13, 1.0000, 'pieza');       -- Cuchara

-- Fresas con chocolate (producto_id = 2)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(2, 1, 200.0000, 'gramo'),      -- Fresas 200g
(2, 3, 80.0000, 'gramo'),       -- Chocolate 80g
(2, 4, 15.0000, 'gramo'),       -- Leche condensada 15g
(2, 11, 1.0000, 'pieza'),       -- Vaso 16oz
(2, 13, 1.0000, 'pieza');       -- Cuchara

-- Fresas especiales (producto_id = 3)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(3, 1, 250.0000, 'gramo'),      -- Fresas 250g
(3, 2, 120.0000, 'gramo'),      -- Crema 120g
(3, 3, 50.0000, 'gramo'),       -- Chocolate 50g
(3, 4, 25.0000, 'gramo'),       -- Leche condensada 25g
(3, 5, 20.0000, 'gramo'),       -- Granola 20g
(3, 6, 15.0000, 'gramo'),       -- Nutella 15g
(3, 11, 1.0000, 'pieza'),       -- Vaso 16oz
(3, 13, 1.0000, 'pieza');       -- Cuchara

-- Vaso sencillo (producto_id = 4)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(4, 1, 150.0000, 'gramo'),      -- Fresas 150g
(4, 2, 80.0000, 'gramo'),       -- Crema 80g
(4, 4, 15.0000, 'gramo'),       -- Leche condensada 15g
(4, 12, 1.0000, 'pieza'),       -- Vaso 12oz
(4, 13, 1.0000, 'pieza');       -- Cuchara

-- Topping granola (producto_id = 5)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(5, 5, 30.0000, 'gramo');       -- Granola 30g

-- Topping Nutella (producto_id = 6)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(6, 6, 25.0000, 'gramo');       -- Nutella 25g

-- Topping chocolate (producto_id = 7)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(7, 3, 40.0000, 'gramo');       -- Chocolate 40g

-- Topping gomitas (producto_id = 8)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(8, 8, 25.0000, 'gramo');       -- Gomitas 25g

-- Topping galleta (producto_id = 9)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(9, 7, 25.0000, 'gramo');       -- Galleta 25g

-- Topping bombones (producto_id = 10)
INSERT INTO receta_detalle (producto_id, insumo_id, cantidad, unidad_medida) VALUES
(10, 9, 5.0000, 'pieza');       -- Bombones 5pz
