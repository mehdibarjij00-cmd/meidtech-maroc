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
  ALTER TABLE users ADD COLUMN IF NOT EXISTS demo BOOLEAN NOT NULL DEFAULT false;
  CREATE INDEX IF NOT EXISTS missions_tech_date ON missions (tech_id, date);
`;

/**
 * Base vide (aucune ancienne donnée) : crée le compte administrateur
 * à partir des variables ADMIN_EMAIL et ADMIN_PASSWORD définies dans Render.
 */
const createFirstAdmin = async () => {
  const { rows } = await pgPool.query("SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND NOT demo");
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

// ─── Démo publique (portfolio) ────────────────────────────────────────────
export const DEMO_PASSWORD = 'demo1234';
const DEMO_ACCOUNTS = [
  { nom: 'Admin Démo', email: 'admin@demo.ma', role: 'admin', telephone: null },
  { nom: 'Yassine Démo', email: 'technicien@demo.ma', role: 'technicien', telephone: '+212 600 000 001' },
  { nom: 'Salma Démo', email: 'salma@demo.ma', role: 'technicien', telephone: '+212 600 000 002' },
];

const localISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Remet la démo à neuf à chaque démarrage : comptes, missions de la semaine en cours,
 * relevés et frais fictifs. Les données de démo sont invisibles pour les vrais comptes.
 */
const resetDemo = async () => {
  const bcrypt = (await import('bcryptjs')).default;
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'DELETE FROM hospitals WHERE id IN (SELECT m.hospital_id FROM missions m JOIN users u ON u.id = m.tech_id WHERE u.demo)'
    );
    await client.query('DELETE FROM users WHERE demo');

    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const ids = {};
    for (const a of DEMO_ACCOUNTS) {
      const { rows } = await client.query(
        'INSERT INTO users (nom, email, password, role, telephone, demo) VALUES ($1, $2, $3, $4, $5, true) RETURNING id',
        [a.nom, a.email, hash, a.role, a.telephone]
      );
      ids[a.email] = rows[0].id;
    }

    // Lundi de la semaine en cours
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const day = (n) => { const d = new Date(monday); d.setDate(d.getDate() + n); return localISO(d); };

    const yassine = ids['technicien@demo.ma'];
    const salma = ids['salma@demo.ma'];
    const missions = [
      { tech: yassine, d: 0, h: ['CHU Ibn Sina', 'Rue Souissi, Rabat', 'https://maps.google.com/?q=33.9842,-6.8486', '+212 537 67 64 64'], desc: 'Maintenance préventive du scanner de radiologie.', statut: 'realisee', km: [42150, 42235] },
      { tech: yassine, d: 1, h: ['Hôpital Cheikh Khalifa Ben Zayed', 'Boulevard Mohammed Taïeb Naciri, Casablanca', 'https://maps.google.com/?q=33.5658,-7.6698', '+212 529 00 44 44'], desc: 'Mise à jour des postes de consultation en cardiologie.', statut: 'echouee', motif: 'Local technique fermé, badge d’accès non activé.', km: [42235, 42330] },
      { tech: yassine, d: 3, h: ['CHU Hassan II', 'Route Sidi Harazem, Fès', 'https://maps.google.com/?q=34.0205,-4.9602', '+212 535 61 90 00'], desc: 'Installation d’un serveur d’imagerie médicale (PACS).', statut: 'non_realisee' },
      { tech: yassine, d: 4, h: ['CHU Mohammed VI', 'Boulevard Allal El Fassi, Marrakech', 'https://maps.google.com/?q=31.6578,-8.0210', '+212 524 30 07 00'], desc: 'Contrôle du réseau du bloc opératoire.', statut: 'non_realisee' },
      { tech: salma, d: 0, h: ['CHU Ibn Rochd', 'Rue Dr Veyre, Casablanca', 'https://maps.google.com/?q=33.5786,-7.6256', '+212 522 48 10 10'], desc: 'Remplacement d’un onduleur en salle informatique.', statut: 'realisee', km: [18800, 18842] },
      { tech: salma, d: 2, h: ['Hôpital Cheikh Zaïd', 'Avenue Allal El Fassi, Rabat', 'https://maps.google.com/?q=33.9880,-6.8620', '+212 537 68 68 68'], desc: 'Configuration des moniteurs patients en réanimation.', statut: 'non_realisee' },
    ];
    for (const m of missions) {
      const { rows: h } = await client.query(
        'INSERT INTO hospitals (nom, adresse, localisation_gps, contact_phone) VALUES ($1, $2, $3, $4) RETURNING id', m.h
      );
      const { rows: mi } = await client.query(
        'INSERT INTO missions (tech_id, hospital_id, date, description, statut, motif_echec, publie) VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING id',
        [m.tech, h[0].id, day(m.d), m.desc, m.statut, m.motif || null]
      );
      if (m.km) {
        await client.query('INSERT INTO vehicules_trajets (tech_id, mission_id, km_avant, km_apres) VALUES ($1, $2, $3, $4)', [m.tech, mi[0].id, ...m.km]);
      }
      if (m.statut !== 'non_realisee') {
        await client.query("INSERT INTO frais (tech_id, mission_id, montant, type) VALUES ($1, $2, 120, 'repas'), ($1, $2, 85, 'peage')", [m.tech, mi[0].id]);
      }
    }
    await client.query('COMMIT');
    console.log('[Démo] Comptes et données de démonstration remis à neuf.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Démo] Échec de la remise à neuf :', err.message);
  } finally {
    client.release();
  }
};

/** Crée les tables manquantes et, si la base est vide, le premier administrateur. */
export const initDatabase = async () => {
  await pgPool.query(SCHEMA);
  await createFirstAdmin();
  await resetDemo();
  const { rows } = await pgPool.query('SELECT count(*)::int AS n FROM users');
  console.log(`[DB] PostgreSQL prêt (${rows[0].n} compte(s)).`);
};
