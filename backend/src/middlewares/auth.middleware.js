import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token d\'authentification manquant ou invalide.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'meditech_super_secret_jwt_key_2026');

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, nom: true, email: true, role: true, telephone: true }
    });

    if (!user) {
      return res.status(401).json({ message: 'Utilisateur non trouvé ou compte supprimé.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Session invalide ou expirée.', error: error.message });
  }
};

export const requireRole = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) {
    return res.status(403).json({ message: `Accès non autorisé. Rôle requis : ${role}` });
  }
  next();
};
