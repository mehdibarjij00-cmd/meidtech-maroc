import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDB() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      multipleStatements: true
    });

    console.log("Connecté à MySQL. Exécution du script database.sql...");

    const sqlScript = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf-8');

    await connection.query(sqlScript);

    console.log("Base de données initialisée avec succès !");
    await connection.end();
  } catch (error) {
    console.error("Erreur d'initialisation :", error);
  }
}

initDB();
