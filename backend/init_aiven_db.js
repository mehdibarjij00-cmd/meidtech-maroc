import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDB() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT,
      multipleStatements: true,
      ssl: {
        rejectUnauthorized: false
      }
    });

    console.log("Connecté à Aiven MySQL. Déploiement des tables en cours...");

    const sqlScript = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf-8');
    await connection.query(sqlScript);

    console.log("Les tables et les données ont été injectées avec succès sur Aiven Cloud !");
    await connection.end();
  } catch (error) {
    console.error("Erreur d'initialisation sur Aiven :", error);
  }
}

initDB();
