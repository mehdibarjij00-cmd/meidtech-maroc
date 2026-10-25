import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

async function resetPasswords() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'meditech_dispatch'
    });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('admin123', salt);

    await connection.query('UPDATE users SET password = ?', [hash]);

    console.log("Les mots de passe pour tous les utilisateurs ont été réinitialisés à : admin123");

    await connection.end();
  } catch (error) {
    console.error("Erreur :", error);
  }
}

resetPasswords();