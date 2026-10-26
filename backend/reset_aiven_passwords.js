import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

async function resetAivenPasswords() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT,
      ssl: {
        rejectUnauthorized: false
      }
    });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('admin123', salt);

    await connection.query('UPDATE users SET password = ?', [hash]);

    console.log("Les mots de passe de la base de données AIVEN (Cloud) ont été réinitialisés à : admin123");

    await connection.end();
  } catch (error) {
    console.error("Erreur :", error);
  }
}

resetAivenPasswords();