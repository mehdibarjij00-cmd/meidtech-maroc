import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import crypto from 'crypto';
import { uploadJustificatif, saveUploadedFile } from '../middlewares/upload.js';

export const apiRouter = express.Router();
// Clé de signature des sessions : à définir dans Render (variable JWT_SECRET)
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) {
  console.warn('[Sécurité] JWT_SECRET absent : clé temporaire, les sessions seront perdues au redémarrage.');
}

// =========================================================================
// MIDDLEWARES DE SÉCURITÉ
// =========================================================================

export const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Accès non autorisé. Veuillez vous connecter.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Session expirée. Reconnexion requise.' });
    }
    req.user = user;
    next();
  });
};

// Les comptes démo ne voient et ne modifient que les données de démo (et inversement)
const isDemo = (req) => req.user?.demo === true;

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Action réservée au Super Administrateur.' });
  }
  next();
};

// =========================================================================
// 1. AUTHENTIFICATION SÉCURISÉE (PAGE LOGIN)
// =========================================================================

apiRouter.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Veuillez saisir votre email et mot de passe.' });
  }

  try {
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const user = users[0];
    let passwordMatch = false;

    if (/^\$2[aby]\$/.test(user.password)) {
      passwordMatch = await bcrypt.compare(password, user.password);
    } else if (password === user.password) {
      // Ancien mot de passe stocké en clair : on le chiffre dès cette connexion
      passwordMatch = true;
      await pool.query('UPDATE users SET password = ? WHERE id = ?', [await bcrypt.hash(password, 10), user.id]);
    }

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const token = jwt.sign(
      { id: user.id, nom: user.nom, email: user.email, role: user.role, demo: user.demo === true },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Connexion réussie.',
      token,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
        telephone: user.telephone,
        demo: user.demo === true
      }
    });
  } catch (err) {
    console.error('Erreur login:', err);
    res.status(500).json({ error: 'Erreur serveur lors de la connexion.' });
  }
});

/**
 * Changer son propre mot de passe (admin ou technicien)
 */
apiRouter.put('/auth/mot-de-passe', authenticateJWT, async (req, res) => {
  const { ancien, nouveau } = req.body;
  if (isDemo(req)) {
    return res.status(403).json({ error: 'Changement de mot de passe désactivé sur le compte démo.' });
  }
  if (!ancien || !nouveau || String(nouveau).length < 8) {
    return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
  }
  try {
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Compte introuvable.' });
    const stored = rows[0].password;
    const valid = /^\$2[aby]\$/.test(stored) ? await bcrypt.compare(ancien, stored) : ancien === stored;
    if (!valid) return res.status(400).json({ error: 'Mot de passe actuel incorrect.' });
    await pool.query('UPDATE users SET password = ?, updated_at = now() WHERE id = ?', [await bcrypt.hash(nouveau, 10), req.user.id]);
    res.json({ message: 'Mot de passe modifié.' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du changement de mot de passe.' });
  }
});

// =========================================================================
// 2. GESTION SUPER ADMINISTRATEUR (Création Techniciens, Dispatching, Suivi)
// =========================================================================

/**
 * Créer un compte technicien (Accessible uniquement par l'admin)
 */
apiRouter.post('/admin/techniciens', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, email, password, telephone } = req.body;

  if (!nom || !email || !password) {
    return res.status(400).json({ error: 'Nom, email et mot de passe sont obligatoires pour créer un compte.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Un compte existe déjà avec cette adresse email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (nom, email, password, role, telephone, demo) VALUES (?, ?, ?, ?, ?, ?)',
      [nom.trim(), cleanEmail, hashedPassword, 'technicien', telephone || null, isDemo(req)]
    );

    res.status(201).json({
      message: `Compte technicien créé avec succès pour ${nom}.`,
      user: {
        id: result.insertId,
        nom: nom.trim(),
        email: cleanEmail,
        role: 'technicien',
        telephone: telephone || null
      }
    });
  } catch (err) {
    console.error('Erreur création technicien:', err);
    res.status(500).json({ error: 'Erreur lors de la création du compte technicien.' });
  }
});

/**
 * Liste des techniciens pour l'admin
 */
apiRouter.get('/admin/techniciens', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, nom, email, role, telephone, created_at FROM users WHERE role = 'technicien' AND demo = ? ORDER BY nom ASC", [isDemo(req)]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la récupération des techniciens.' });
  }
});

/**
 * Modifier le mot de passe ou infos d'un technicien
 */
apiRouter.put('/admin/techniciens/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { nom, password, telephone } = req.body;

  // En démo, les comptes fournis gardent leur mot de passe pour les visiteurs suivants
  if (isDemo(req) && password) {
    return res.status(403).json({ error: 'Changement de mot de passe désactivé sur le compte démo.' });
  }

  try {
    if (password && password.trim()) {
      if (password.length < 6) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
      const hashed = await bcrypt.hash(password, 10);
      await pool.query("UPDATE users SET nom = COALESCE(?, nom), password = ?, telephone = COALESCE(?, telephone), updated_at = now() WHERE id = ? AND role = 'technicien' AND demo = ?", [nom || null, hashed, telephone ?? null, id, isDemo(req)]);
    } else {
      await pool.query("UPDATE users SET nom = COALESCE(?, nom), telephone = COALESCE(?, telephone), updated_at = now() WHERE id = ? AND role = 'technicien' AND demo = ?", [nom || null, telephone ?? null, id, isDemo(req)]);
    }
    res.json({ message: 'Compte technicien mis à jour.' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la modification.' });
  }
});

/**
 * Supprimer un compte technicien
 */
apiRouter.delete('/admin/techniciens/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    // On ne supprime que des techniciens : jamais un compte administrateur
    await pool.query("DELETE FROM users WHERE id = ? AND role = 'technicien' AND demo = ? AND NOT (demo AND email LIKE '%@demo.ma')", [req.params.id, isDemo(req)]);
    res.json({ message: 'Compte technicien supprimé.' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur suppression.' });
  }
});

/**
 * Récupérer toutes les missions avec suivi des anomalies et documents
 */
apiRouter.get('/admin/missions', authenticateJWT, requireAdmin, async (req, res) => {
  const { statut } = req.query;

  try {
    let sql = `
      SELECT 
        m.id, m.date, m.description, m.statut, m.motif_echec, m.document_intervention, m.publie, m.created_at,
        u.id as tech_id, u.nom as tech_nom, u.email as tech_email,
        h.id as hospital_id, h.nom as hospital_nom, h.adresse as hospital_adresse, 
        h.localisation_gps, h.contact_phone,
        vt.km_avant, vt.km_apres
      FROM missions m
      INNER JOIN users u ON m.tech_id = u.id
      INNER JOIN hospitals h ON m.hospital_id = h.id
      LEFT JOIN vehicules_trajets vt ON m.id = vt.mission_id
      WHERE u.demo = ?
    `;

    const params = [isDemo(req)];
    if (statut && statut !== 'ALL') {
      sql += ' AND m.statut = ?';
      params.push(statut);
    }
    sql += ' ORDER BY m.date DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur récupération des missions.' });
  }
});

/**
 * Assigner une nouvelle mission
 */
apiRouter.post('/admin/missions', authenticateJWT, requireAdmin, async (req, res) => {
  const { tech_id, hospital_nom, hospital_adresse, localisation_gps, contact_phone, date, description } = req.body;

  try {
    const [tech] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'technicien' AND demo = ?", [tech_id, isDemo(req)]);
    if (tech.length === 0) return res.status(404).json({ error: 'Technicien introuvable.' });
    const [hospResult] = await pool.query(
      'INSERT INTO hospitals (nom, adresse, localisation_gps, contact_phone) VALUES (?, ?, ?, ?)',
      [hospital_nom, hospital_adresse, localisation_gps, contact_phone]
    );

    const [missionResult] = await pool.query(
      'INSERT INTO missions (tech_id, hospital_id, date, description, statut) VALUES (?, ?, ?, ?, ?)',
      [tech_id, hospResult.insertId, date, description, 'non_realisee']
    );

    res.status(201).json({ message: 'Mission planifiée avec succès.', mission_id: missionResult.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Échec de planification.' });
  }
});

// =========================================================================
// 3. ESPACE TECHNICIEN : SEMAINE COMPLÈTE & RAPPORT AVEC DOCUMENT FACULTATIF
// =========================================================================

/**
 * Récupérer le planning de la semaine complète pour le technicien connecté
 */
apiRouter.get('/technicien/planning-semaine', authenticateJWT, async (req, res) => {
  const tech_id = req.user.id;
  const { date_debut, date_fin } = req.query;

  try {
    let sql = `
      SELECT 
        m.id, m.date, m.description, m.statut, m.motif_echec, m.document_intervention,
        h.nom as hospital_nom, h.adresse as hospital_adresse, 
        h.localisation_gps, h.contact_phone,
        vt.km_avant, vt.km_apres
      FROM missions m
      INNER JOIN hospitals h ON m.hospital_id = h.id
      LEFT JOIN vehicules_trajets vt ON m.id = vt.mission_id
      WHERE m.tech_id = ? AND m.publie = true
    `;

    const params = [tech_id];
    if (date_debut && date_fin) {
      sql += ' AND m.date BETWEEN ? AND ?';
      params.push(date_debut, date_fin);
    }
    sql += ' ORDER BY m.date ASC';

    const [missions] = await pool.query(sql, params);
    res.json(missions);
  } catch (err) {
    res.status(500).json({ error: 'Erreur chargement du planning de la semaine.' });
  }
});

/**
 * Soumettre le rapport d'intervention avec :
 * - Statut (réalisée, échouée, non réalisée)
 * - Motif obligatoire si échec
 * - Relevé kilométrique obligatoire (km_avant, km_apres)
 * - Document facultatif (PV de recette, fiche intervention signée, photo) via Multer
 */
apiRouter.post('/technicien/missions/:id/rapport', authenticateJWT, uploadJustificatif.single('document'), async (req, res) => {
  const { id } = req.params;
  const tech_id = req.user.id;
  const { statut, motif_echec, km_avant, km_apres } = req.body;

  if ((statut === 'echouee' || statut === 'non_realisee') && (!motif_echec || !motif_echec.trim())) {
    return res.status(400).json({ error: 'Le motif ou l explication du problème est obligatoire en cas de non aboutissement.' });
  }

  if (!km_avant || km_avant === '') {
    return res.status(400).json({ error: 'La saisie du kilométrage de départ est obligatoire.' });
  }

  if (!['realisee', 'echouee', 'non_realisee'].includes(statut)) {
    return res.status(400).json({ error: 'Statut invalide.' });
  }

  try {
    // Vérification de propriété
    const [verif] = await pool.query('SELECT id, document_intervention FROM missions WHERE id = ? AND tech_id = ?', [id, tech_id]);
    if (verif.length === 0) {
      return res.status(403).json({ error: 'Mission non trouvée ou non autorisée.' });
    }

    // Document facultatif
    const documentUrl = await saveUploadedFile(req.file);
    const finalDoc = documentUrl || verif[0].document_intervention;

    await pool.query(
      'UPDATE missions SET statut = ?, motif_echec = ?, document_intervention = ?, updated_at = now() WHERE id = ?',
      [statut, statut === 'realisee' ? null : motif_echec, finalDoc, id]
    );

    // Enregistrement des kilomètres
    const [trajet] = await pool.query('SELECT id FROM vehicules_trajets WHERE mission_id = ?', [id]);
    if (trajet.length > 0) {
      await pool.query('UPDATE vehicules_trajets SET km_avant = ?, km_apres = ? WHERE mission_id = ?', [km_avant, km_apres || null, id]);
    } else {
      await pool.query('INSERT INTO vehicules_trajets (tech_id, mission_id, km_avant, km_apres) VALUES (?, ?, ?, ?)', [tech_id, id, km_avant, km_apres || null]);
    }

    res.json({ message: 'Rapport validé avec succès.', document_url: finalDoc });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la validation du rapport.' });
  }
});

// =========================================================================
// 4. ESPACE TECHNICIEN : MES FRAIS (AVEC JUSTIFICATIFS UPLOADÉS)
// =========================================================================

apiRouter.get('/technicien/frais', authenticateJWT, async (req, res) => {
  const tech_id = req.user.id;
  try {
    const [rows] = await pool.query(`
      SELECT f.id, f.montant, f.type, f.fichier_justificatif, f.created_at,
             m.id as mission_id, m.date as mission_date, h.nom as hospital_nom
      FROM frais f
      LEFT JOIN missions m ON f.mission_id = m.id
      LEFT JOIN hospitals h ON m.hospital_id = h.id
      WHERE f.tech_id = ?
      ORDER BY f.created_at DESC
    `, [tech_id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Erreur récupération des frais.' });
  }
});

apiRouter.post('/technicien/frais', authenticateJWT, uploadJustificatif.single('justificatif'), async (req, res) => {
  const tech_id = req.user.id;
  const { mission_id, montant, type } = req.body;

  if (!montant || parseFloat(montant) <= 0) {
    return res.status(400).json({ error: 'Montant obligatoire.' });
  }

  if (!['hebergement', 'repas', 'transport', 'peage', 'autre'].includes(type)) {
    return res.status(400).json({ error: 'Type de frais invalide.' });
  }

  try {
    if (mission_id) {
      const [own] = await pool.query('SELECT id FROM missions WHERE id = ? AND tech_id = ?', [mission_id, tech_id]);
      if (own.length === 0) return res.status(403).json({ error: 'Mission non autorisée.' });
    }
    const fichierUrl = await saveUploadedFile(req.file);
    const [result] = await pool.query(
      'INSERT INTO frais (tech_id, mission_id, montant, type, fichier_justificatif) VALUES (?, ?, ?, ?, ?)',
      [tech_id, mission_id || null, parseFloat(montant), type, fichierUrl]
    );
    res.status(201).json({ message: 'Frais enregistré.', id: result.insertId, fichierUrl });
  } catch (err) {
    res.status(500).json({ error: 'Erreur enregistrement frais.' });
  }
});

// =========================================================================
// 5. ADMIN : NOTES DE FRAIS DE TOUS LES TECHNICIENS
// =========================================================================

apiRouter.get('/admin/frais', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT f.id, f.montant, f.type, f.fichier_justificatif, f.created_at,
             u.id as tech_id, u.nom as tech_nom,
             m.id as mission_id, m.date as mission_date, h.nom as hospital_nom
      FROM frais f
      INNER JOIN users u ON f.tech_id = u.id
      LEFT JOIN missions m ON f.mission_id = m.id
      LEFT JOIN hospitals h ON m.hospital_id = h.id
      WHERE u.demo = ?
      ORDER BY f.created_at DESC
    `, [isDemo(req)]);
    res.json(rows);
  } catch (err) {
    console.error('Erreur frais admin:', err);
    res.status(500).json({ error: 'Erreur récupération des frais.' });
  }
});

// =========================================================================
// 6. ADMIN : ENREGISTRER LE PLANNING D'UNE SEMAINE (brouillon ou publié)
// =========================================================================

apiRouter.put('/admin/planning', authenticateJWT, requireAdmin, async (req, res) => {
  const { tech_id, dates, jours, publie } = req.body;
  if (!tech_id || !Array.isArray(dates) || dates.length === 0 || !Array.isArray(jours)) {
    return res.status(400).json({ error: 'Technicien, dates et jours sont obligatoires.' });
  }
  const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  if (!dates.every(isDate) || !jours.every((j) => isDate(j.date) && dates.includes(j.date))) {
    return res.status(400).json({ error: 'Dates invalides.' });
  }

  const client = await pool.raw.connect();
  try {
    const { rows: tech } = await client.query("SELECT id FROM users WHERE id = $1 AND role = 'technicien' AND demo = $2", [tech_id, isDemo(req)]);
    if (tech.length === 0) return res.status(404).json({ error: 'Technicien introuvable.' });

    await client.query('BEGIN');
    // Les missions déjà commencées (rapport envoyé) sont conservées
    await client.query(
      `DELETE FROM missions WHERE tech_id = $1 AND date = ANY($2::date[])
         AND statut = 'non_realisee' AND document_intervention IS NULL
         AND NOT EXISTS (SELECT 1 FROM vehicules_trajets vt WHERE vt.mission_id = missions.id)`,
      [tech_id, dates]
    );
    let created = 0;
    for (const j of jours) {
      if (!j.hospital_nom || !j.hospital_nom.trim()) continue;
      const { rows: h } = await client.query(
        'INSERT INTO hospitals (nom, adresse, localisation_gps, contact_phone) VALUES ($1, $2, $3, $4) RETURNING id',
        [j.hospital_nom.trim(), (j.hospital_adresse || j.hospital_nom).trim(), j.localisation_gps || null, (j.contact_phone || 'Non renseigné').trim()]
      );
      await client.query(
        'INSERT INTO missions (tech_id, hospital_id, date, description, statut, publie) VALUES ($1, $2, $3, $4, $5, $6)',
        [tech_id, h[0].id, j.date, (j.description || 'Intervention').trim(), 'non_realisee', publie !== false]
      );
      created++;
    }
    await client.query('COMMIT');
    res.json({ message: publie === false ? 'Planning enregistré en brouillon.' : 'Planning publié.', created });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Erreur planning:', err);
    res.status(500).json({ error: "Erreur lors de l'enregistrement du planning." });
  } finally {
    client.release();
  }
});

// =========================================================================
// 7. FICHIERS (justificatifs, PV) : adresse aléatoire impossible à deviner
// =========================================================================

apiRouter.get('/fichiers/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT nom, mime, contenu FROM fichiers WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Fichier introuvable.' });
    res.setHeader('Content-Type', rows[0].mime);
    res.setHeader('Content-Disposition', `inline; filename="${rows[0].nom}"`);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.send(rows[0].contenu);
  } catch (err) {
    res.status(500).json({ error: 'Erreur lecture du fichier.' });
  }
});
