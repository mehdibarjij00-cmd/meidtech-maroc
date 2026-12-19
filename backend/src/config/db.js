import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Les dates (DATE) restent des chaînes "AAAA-MM-JJ" : pas de décalage de fuseau horaire
pg.types.setTypeParser(1082, (value) => value);

if (!process.env.DATABASE_URL) {
  console.warn('[DB] DATABASE_URL absent : le serveur ne pourra pas joindre la base.');
}

const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  // Neon met la base en veille : on la laisse se réveiller avant d'abandonner
  connectionTimeoutMillis: 20000,
  idleTimeoutMillis: 30000,
});

// Une connexion inactive coupée par Neon ne doit pas arrêter le serveur
pgPool.on('error', (err) => console.error('[DB] connexion perdue :', err.message));

// Convertit les « ? » de style MySQL en $1, $2… de PostgreSQL
const toPg = (sql) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

const isTransient = (err) =>
  ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', '57P01', '08006', '08003'].includes(err.code) ||
  /timeout|terminated|Connection terminated/i.test(err.message || '');

/**
 * Même forme de résultat que mysql2 : [lignes, { insertId, affectedRows }].
 * Les requêtes sont réessayées une fois si la connexion a été coupée.
 */
export const pool = {
  async query(sql, params = []) {
    let text = toPg(sql);
    const isInsert = /^\s*INSERT\s/i.test(text) && !/RETURNING/i.test(text);
    if (isInsert) text += ' RETURNING id';

    let result;
    try {
      result = await pgPool.query(text, params);
    } catch (err) {
      if (!isTransient(err)) throw err;
      result = await pgPool.query(text, params);
    }

    const meta = {
      insertId: isInsert ? result.rows[0]?.id : undefined,
      affectedRows: result.rowCount,
    };
    return [isInsert ? meta : result.rows, meta];
  },
  raw: pgPool,
};

// ─── Schéma ───────────────────────────────────────────────────────────────
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(150) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'technicien' CHECK (role IN ('admin', 'technicien')),
    telephone VARCHAR(30),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS hospitals (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(180) NOT NULL,
    adresse VARCHAR(255) NOT NULL,
    localisation_gps VARCHAR(255),
    contact_phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS missions (
    id SERIAL PRIMARY KEY,
    tech_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    hospital_id INT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'non_realisee' CHECK (statut IN ('realisee', 'echouee', 'non_realisee')),
    motif_echec TEXT,
    document_intervention VARCHAR(255),
    publie BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS frais (
    id SERIAL PRIMARY KEY,
    tech_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mission_id INT REFERENCES missions(id) ON DELETE SET NULL,
    montant NUMERIC(10,2) NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'repas' CHECK (type IN ('hebergement', 'repas', 'transport', 'peage', 'autre')),
    fichier_justificatif VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS vehicules_trajets (
    id SERIAL PRIMARY KEY,
    tech_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mission_id INT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    km_avant INT NOT NULL,
    km_apres INT,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  -- Fichiers envoyés (justificatifs, PV) : stockés en base, car Render efface son disque
  CREATE TABLE IF NOT EXISTS fichiers (
    id VARCHAR(40) PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    mime VARCHAR(100) NOT NULL,
    contenu BYTEA NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  ALTER TABLE missions ADD COLUMN IF NOT EXISTS publie BOOLEAN NOT NULL DEFAULT true;
  CREATE INDEX IF NOT EXISTS missions_tech_date ON missions (tech_id, date);
`;

const TABLES = ['users', 'hospitals', 'missions', 'frais', 'vehicules_trajets'];

/**
 * Copie unique des données de l'ancienne base MySQL (Aiven) vers PostgreSQL.
 * Ne fait rien si la base PostgreSQL contient déjà des comptes,
 * ou si les variables DB_HOST… de l'ancienne base sont absentes.
 */
const migrateFromMysql = async () => {
  if (!process.env.DB_HOST) return;
  const { rows } = await pgPool.query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n > 0) return;

  let mysql;
  try {
    const mysql2 = await import('mysql2/promise');
    mysql = await mysql2.default.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: Number(process.env.DB_PORT) || 3306,
      ssl: { rejectUnauthorized: false },
      connectTimeout: 15000,
      dateStrings: true,
    });
  } catch (err) {
    console.warn('[Migration] Ancienne base MySQL injoignable, rien à copier :', err.message);
    return;
  }

  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    for (const table of TABLES) {
      const [data] = await mysql.query(`SELECT * FROM \`${table}\``);
      for (const row of data) {
        const cols = Object.keys(row);
        const values = cols.map((c) => row[c]);
        await client.query(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`,
          values
        );
      }
      // Les prochains identifiants reprennent après les anciens
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`
      );
      console.log(`[Migration] ${table} : ${data.length} ligne(s) copiée(s)`);
    }
    await client.query('COMMIT');
    console.log('[Migration] Données MySQL copiées dans PostgreSQL.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Migration] Échec, aucune donnée copiée :', err.message);
  } finally {
    client.release();
    await mysql.end();
  }
};

/**
 * Base vide (aucune ancienne donnée) : crée le compte administrateur
 * à partir des variables ADMIN_EMAIL et ADMIN_PASSWORD définies dans Render.
 */
const createFirstAdmin = async () => {
  const { rows } = await pgPool.query("SELECT count(*)::int AS n FROM users WHERE role = 'admin'");
  if (rows[0].n > 0) return;
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 8) {
    console.warn('[DB] Aucun administrateur : définis ADMIN_EMAIL et ADMIN_PASSWORD (8 caractères minimum) dans Render.');
    return;
  }
  const bcrypt = (await import('bcryptjs')).default;
  await pgPool.query(
    "INSERT INTO users (nom, email, password, role) VALUES ('Super Administrateur', $1, $2, 'admin') ON CONFLICT (email) DO NOTHING",
    [email, await bcrypt.hash(password, 10)]
  );
  console.log(`[DB] Compte administrateur créé : ${email}`);
};

/** Crée les tables manquantes puis récupère les anciennes données si besoin. */
export const initDatabase = async () => {
  await pgPool.query(SCHEMA);
  await migrateFromMysql();
  await createFirstAdmin();
  const { rows } = await pgPool.query('SELECT count(*)::int AS n FROM users');
  console.log(`[DB] PostgreSQL prêt (${rows[0].n} compte(s)).`);
};
