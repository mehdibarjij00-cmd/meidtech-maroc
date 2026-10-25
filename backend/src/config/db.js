import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Pool de connexion MySQL (Compatible avec Aiven Cloud et SSL obligatoire)
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'meditech_dispatch',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: {
    rejectUnauthorized: false // Requis par Aiven Cloud pour chiffrer la connexion
  }
});

// Test de connexion
pool.getConnection()
  .then(conn => {
    console.log(`[MySQL] Connecté avec succès à la base de données distante: ${process.env.DB_NAME}`);
    conn.release();
  })
  .catch(err => {
    console.warn('[MySQL] Erreur de connexion au Cloud :', err.message);
  });
