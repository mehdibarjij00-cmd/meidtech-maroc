import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_hospital_dispatch_key_2026';

/**
 * Middleware d'authentification JWT
 */
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Accès refusé. Jeton d\'authentification manquant.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Jeton expiré ou invalide.' });
    }
    req.user = user;
    next();
  });
};

/**
 * Middleware de contrôle d'accès basé sur les rôles
 */
export const requireRole = (allowedRole) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== allowedRole) {
      return res.status(403).json({ 
        error: `Accès interdit. Rôle ${allowedRole} requis.` 
      });
    }
    next();
  };
};

