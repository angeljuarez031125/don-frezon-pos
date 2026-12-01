# 🍓 Don Frezón POS

Sistema web profesional de Punto de Venta, Control de Caja y Gestión Operativa Integral para **Don Frezón**.

---

## 🚀 Módulos Implementados

| Módulo | Ruta | Descripción | Roles Autorizados |
|---|---|---|---|
| **Dashboard** | `/` | Indicadores clave (Ventas hoy, ticket promedio, alertas de stock bajo y accesos rápidos). | Admin, Encargado |
| **Punto de Venta (POS)** | `/pos` | Terminal táctil rápida, catálogo con filtros, carrito, cobro multimétodo y ticket térmico. | Admin, Encargado, Cajero |
| **Ventas** | `/ventas` | Historial de tickets, reimpresión y cancelación autorizada con reverso automático de inventario. | Admin, Encargado, Cajero |
| **Control de Caja** | `/caja` | Apertura de turno con fondo inicial, retiros/entradas extraordinarias y corte Z (arqueo de caja). | Admin, Encargado, Cajero |
| **Catálogo** | `/productos`, `/categorias`, `/insumos`, `/recetas` | Administración integral del menú, insumos, costos promedio ponderados y recetas por producto. | Admin, Encargado |
| **Inventario** | `/inventario` | Monitor de existencias en tiempo real, alertas de stock mínimo, mermas y kardex de movimientos. | Admin, Encargado |
| **Compras** | `/compras` | Registro de compras a proveedores, actualización automática de stock y recálculo de costos estimados. | Admin, Encargado |
| **Clientes** | `/clientes` | Directorio de clientes frecuentes para asignación de ventas. | Admin, Encargado, Cajero |
| **Reportes** | `/reportes` | Gráficas analíticas con Recharts (ventas por día, formas de pago, top productos y categorías). | Admin, Encargado |
| **Usuarios** | `/usuarios` | Alta, edición y asignación de roles de cajeros y administradores. | Admin |
| **Configuración** | `/configuracion` | Parámetros del negocio, prefijo de folios, IVA y control de ventas con stock negativo. | Admin |
| **Auditoría** | `/auditoria` | Bitácora inmutable de eventos sensibles (logins, ventas, cancelaciones y arqueos). | Admin |

---

## 🛠️ Requisitos del Sistema

- **Node.js** 18 LTS o superior
- **MySQL** 8.0+ / MariaDB 10.5+
- **npm** 9+

---

## 📦 Instalación y Puesta en Marcha (Desarrollo)

### 1. Base de Datos

```bash
# Crear la base de datos y las 19 tablas relacionales
mysql -u root -p < database/schema.sql

# Cargar catálogo y recetas base de prueba
mysql -u root -p < database/seed.sql
```

### 2. Backend

```bash
cd backend

# Instalar dependencias
npm install

# Configurar variables de entorno en backend/.env
# DB_HOST=localhost, DB_USER=root, DB_PASSWORD=..., JWT_SECRET=..., JWT_REFRESH_SECRET=...

# Crear o actualizar usuario administrador
npm run seed

# Ejecutar pruebas unitarias
npm test

# Iniciar servidor backend en desarrollo
npm run dev
# Corre en http://localhost:3001
```

### 3. Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Iniciar servidor frontend en desarrollo
npm run dev
# Corre en http://localhost:5173
```

---

## 🔐 Credenciales de Prueba (Desarrollo)

| Rol | Correo | Contraseña |
|---|---|---|
| **Admin** | `admin@donfrezon.local` | `Admin123!` |
| **Encargado** | `encargado@donfrezon.local` | `Demo1234!` |
| **Cajero** | `cajero@donfrezon.local` | `Demo1234!` |

> ⚠️ **IMPORTANTE:** Cambia todas las contraseñas antes de poner el sistema en producción.

---

## 🏭 Despliegue en Producción

### 1. Variables de Entorno del Backend (`backend/.env`)

Para producción, genera claves seguras de 64 caracteres aleatorios:

```env
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://pos.donfrezon.com

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=don_frezon
DB_USER=don_frezon_user
DB_PASSWORD=ContraseñaSuperSeguraMySQL

JWT_SECRET=genera_una_clave_aleatoria_larga_de_minimo_64_caracteres_hex_o_base64
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=genera_otra_clave_distinta_y_segura_para_los_refresh_tokens
JWT_REFRESH_EXPIRES_IN=7d

RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=200
LOGIN_RATE_LIMIT_MAX=5
```

### 2. Compilar el Frontend

```bash
cd frontend
npm run build
# Los archivos optimizados para producción se generan en frontend/dist/
```

### 3. Ejecutar el Backend con PM2 (Modo Cluster)

El backend ya incluye `ecosystem.config.js` listo para alta disponibilidad:

```bash
npm install -g pm2
cd backend
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

Para monitorear el backend:
```bash
pm2 status
pm2 logs don-frezon-api
```

### 4. Configuración de Nginx con SSL (Let's Encrypt)

```nginx
server {
    listen 80;
    server_name pos.donfrezon.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name pos.donfrezon.com;

    ssl_certificate /etc/letsencrypt/live/pos.donfrezon.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/pos.donfrezon.com/privkey.pem;

    # Compresión gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Frontend (Single Page Application)
    location / {
        root /var/www/don-frezon/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API Backend Proxy
    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 💾 Respaldo y Restauración de Base de Datos

### Respaldo manual

```bash
mysqldump -u root -p don_frezon > /backups/don_frezon_$(date +%Y%m%d_%H%M%S).sql
```

### Restauración

```bash
mysql -u root -p don_frezon < /backups/don_frezon_20261017_000000.sql
```

### Respaldo automático diario (Cron)

```bash
crontab -e
# Agregar respaldo diario a las 2:00 AM:
0 2 * * * mysqldump -u root -p'TU_PASSWORD' don_frezon | gzip > /backups/don_frezon_$(date +\%Y\%m\%d).sql.gz
```

---

## 🖨️ Impresión de Tickets Térmicos

El módulo de Punto de Venta (`/pos`) cuenta con estilos de impresión CSS optimizados para impresoras de tickets térmicos estándar (58mm y 80mm). Al presionar **Imprimir Ticket** o usar el atajo de impresión, el sistema oculta automáticamente la barra de navegación y los controles, imprimiendo únicamente el ticket centrado y formateado.

---

## 📄 Licencia

Software privado — Don Frezón © 2026. Todos los derechos reservados.
