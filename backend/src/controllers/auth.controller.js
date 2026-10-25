import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

export const register = async (req, res) => {
  try {
    const { nom, email, password, role, telephone } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({ message: 'Nom, email et mot de passe sont obligatoires.' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Un compte existe déjà avec cette adresse email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        nom,
        email,
        password: hashedPassword,
        role: role === 'ADMIN' ? 'ADMIN' : 'TECHNICIEN',
        telephone
      },
      select: { id: true, nom: true, email: true, role: true, telephone: true }
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'meditech_super_secret_jwt_key_2026',
      { expiresIn: '7d' }
    );

    res.status(201).json({ message: 'Utilisateur créé avec succès.', user, token });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de l\'enregistrement.', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'meditech_super_secret_jwt_key_2026',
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
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la connexion.', error: error.message });
  }
};

export const getTechnicians = async (req, res) => {
  try {
    const techs = await prisma.user.findMany({
      where: { role: 'TECHNICIEN' },
      select: { id: true, nom: true, email: true, telephone: true, createdAt: true }
    });
    res.json(techs);
  } catch (error) {
    res.status(500).json({ message: 'Erreur récupération techniciens.', error: error.message });
  }
};
