/**
 * Database seed script for development.
 * Creates the admin user with a hashed password.
 *
 * Usage: npm run seed
 */
const bcrypt = require('bcryptjs');
const { pool, testConnection } = require('../config/database');
const env = require('../config/env');

const SALT_ROUNDS = 12;

async function seed() {
  console.log('🌱 Starting database seed...\n');

  try {
    await testConnection();

    // Check if admin user already exists
    const [existing] = await pool.execute(
      'SELECT id FROM usuarios WHERE email = ?',
      [env.admin.email]
    );

    if (existing.length > 0) {
      console.log(`⚠️  Admin user already exists: ${env.admin.email}`);
      console.log('   Skipping user creation.\n');
    } else {
      // Determine password
      const password = env.admin.password || 'Admin123!';
      if (!env.admin.password) {
        console.log('⚠️  No ADMIN_PASSWORD set in .env, using default: Admin123!');
        console.log('   CHANGE THIS IN PRODUCTION!\n');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      // Get admin role ID
      const [roles] = await pool.execute(
        'SELECT id FROM roles WHERE nombre = ?',
        ['ADMIN']
      );

      if (roles.length === 0) {
        console.error('❌ ADMIN role not found. Run schema.sql first.');
        process.exit(1);
      }

      // Create admin user
      await pool.execute(
        'INSERT INTO usuarios (nombre, email, password_hash, rol_id) VALUES (?, ?, ?, ?)',
        [env.admin.name, env.admin.email, passwordHash, roles[0].id]
      );

      console.log(`✅ Admin user created: ${env.admin.email}`);
    }

    // Check if demo users exist
    const [demoUsers] = await pool.execute(
      "SELECT id FROM usuarios WHERE email LIKE '%@donfrezon.local' AND email != ?",
      [env.admin.email]
    );

    if (demoUsers.length === 0) {
      const passwordHash = await bcrypt.hash('Demo1234!', SALT_ROUNDS);

      // Get role IDs
      const [roles] = await pool.execute('SELECT id, nombre FROM roles');
      const roleMap = {};
      roles.forEach((r) => { roleMap[r.nombre] = r.id; });

      // Create demo encargado
      await pool.execute(
        'INSERT INTO usuarios (nombre, email, password_hash, rol_id) VALUES (?, ?, ?, ?)',
        ['María García', 'encargado@donfrezon.local', passwordHash, roleMap['ENCARGADO']]
      );
      console.log('✅ Demo encargado created: encargado@donfrezon.local / Demo1234!');

      // Create demo cajero
      await pool.execute(
        'INSERT INTO usuarios (nombre, email, password_hash, rol_id) VALUES (?, ?, ?, ?)',
        ['Carlos López', 'cajero@donfrezon.local', passwordHash, roleMap['CAJERO']]
      );
      console.log('✅ Demo cajero created: cajero@donfrezon.local / Demo1234!');
    } else {
      console.log('⚠️  Demo users already exist. Skipping.');
    }

    console.log('\n🍓 Seed completed successfully!');
    console.log('\n   Next steps:');
    console.log('   1. Run seed.sql for categories, products, supplies, and recipes');
    console.log('   2. Start the backend: npm run dev');
    console.log('   3. Start the frontend: cd ../frontend && npm run dev');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
}

seed();
