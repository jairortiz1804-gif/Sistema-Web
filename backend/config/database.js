// =====================================================================
// CONFIGURACION DE LA BASE DE DATOS MySQL
// =====================================================================
// Usa un pool de conexiones para rendimiento y reutilizacion
// segun lo senalado en RNF-007 (respuesta < 3s bajo carga normal).
// =====================================================================

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sistema_ups_hgm',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'local'
});

// Verifica la conexion al iniciar el servidor
async function probarConexion() {
  try {
    const conn = await pool.getConnection();
    console.log('[DB] Conexion establecida con MySQL (' + process.env.DB_NAME + ')');
    conn.release();
  } catch (error) {
    console.error('[DB] Error al conectar con MySQL:', error.message);
    process.exit(1);
  }
}

module.exports = { pool, probarConexion };
