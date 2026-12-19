import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { pool } from '../config/db.js';

// Types autorisés : photos de tickets et reçus PDF
const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Format invalide. Seuls les fichiers JPG, PNG, WEBP et PDF sont acceptés.'), false);
};

// Fichier gardé en mémoire puis enregistré en base (le disque de Render est effacé à chaque redémarrage)
export const uploadJustificatif = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 Mo
});

/** Enregistre le fichier reçu et renvoie l'adresse pour le consulter. */
export const saveUploadedFile = async (file) => {
  if (!file) return null;
  const id = crypto.randomBytes(16).toString('hex'); // impossible à deviner
  const ext = path.extname(file.originalname).toLowerCase();
  const nom = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) + ext;
  await pool.query('INSERT INTO fichiers (id, nom, mime, contenu) VALUES (?, ?, ?, ?) RETURNING id', [
    id, nom, file.mimetype, file.buffer,
  ]);
  return `/api/fichiers/${id}`;
};
