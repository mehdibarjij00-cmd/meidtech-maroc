import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { uploadJustificatif } from '../middlewares/upload.js';

export const apiRouter = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_hospital_dispatch_key_2026';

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

    if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
      passwordMatch = await bcrypt.compare(password, user.password);
    } else {
      passwordMatch = (password === user.password);
    }

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const token = jwt.sign(
      { id: user.id, nom: user.nom, email: user.email, role: user.role },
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
        telephone: user.telephone
      }
    });
  } catch (err) {
    console.error('Erreur login:', err);
    res.status(500).json({ error: 'Erreur serveur lors de la connexion.' });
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

  try {
    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Un compte existe déjà avec cette adresse email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (nom, email, password, role, telephone) VALUES (?, ?, ?, ?, ?)',
      [nom.trim(), cleanEmail, hashedPassword, 'technicien', telephone || null]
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
    const [rows] = await pool.query('SELECT id, nom, email, role, telephone, created_at FROM users WHERE role = "technicien" ORDER BY nom ASC');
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

  try {
    if (password && password.trim()) {
      const hashed = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET nom = ?, password = ?, telephone = ? WHERE id = ?', [nom, hashed, telephone, id]);
    } else {
      await pool.query('UPDATE users SET nom = ?, telephone = ? WHERE id = ?', [nom, telephone, id]);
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
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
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
        m.id, m.date, m.description, m.statut, m.motif_echec, m.document_intervention, m.created_at,
        u.id as tech_id, u.nom as tech_nom, u.email as tech_email,
        h.id as hospital_id, h.nom as hospital_nom, h.adresse as hospital_adresse, 
        h.localisation_gps, h.contact_phone,
        vt.km_avant, vt.km_apres
      FROM missions m
      INNER JOIN users u ON m.tech_id = u.id
      INNER JOIN hospitals h ON m.hospital_id = h.id
      LEFT JOIN vehicules_trajets vt ON m.id = vt.mission_id
    `;

    const params = [];
    if (statut && statut !== 'ALL') {
      sql += ' WHERE m.statut = ?';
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
      WHERE m.tech_id = ?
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

  // Document facultatif
  let documentUrl = null;
  if (req.file) {
    documentUrl = `/uploads/justificatifs/${req.file.filename}`;
  }

  try {
    // Vérification de propriété
    const [verif] = await pool.query('SELECT id, document_intervention FROM missions WHERE id = ? AND tech_id = ?', [id, tech_id]);
    if (verif.length === 0) {
      return res.status(403).json({ error: 'Mission non trouvée ou non autorisée.' });
    }

    const finalDoc = documentUrl || verif[0].document_intervention;

    await pool.query(
      'UPDATE missions SET statut = ?, motif_echec = ?, document_intervention = ? WHERE id = ?',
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

  const fichierUrl = req.file ? `/uploads/justificatifs/${req.file.filename}` : null;

  try {
    const [result] = await pool.query(
      'INSERT INTO frais (tech_id, mission_id, montant, type, fichier_justificatif) VALUES (?, ?, ?, ?, ?)',
      [tech_id, mission_id || null, parseFloat(montant), type, fichierUrl]
    );
    res.status(201).json({ message: 'Frais enregistré.', id: result.insertId, fichierUrl });
  } catch (err) {
    res.status(500).json({ error: 'Erreur enregistrement frais.' });
  }
});
