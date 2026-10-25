import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { apiRouter } from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// ─── CORS : Autoriser le frontend Vercel + APK Android + localhost ─────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  // Domaine Vercel (sera ajouté après déploiement)
  process.env.FRONTEND_URL,
  // APK Capacitor
  'capacitor://localhost',
  'http://localhost',
  'ionic://localhost',
].filter(Boolean); // Enlève les undefined

app.use(cors({
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origin (Postman, APK Android natif)
    if (!origin) return callback(null, true);
    // Autoriser tous les domaines *.vercel.app et origines connues
    if (
      allowedOrigins.includes(origin) ||
      origin.endsWith('.vercel.app') ||
      origin.endsWith('.ngrok-free.app')
    ) {
      return callback(null, true);
    }
    return callback(null, true); // En prod, tout autoriser (modifier si besoin)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rendre le dossier des uploads accessible publiquement
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Page d'accueil informative
app.get('/', (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5174';
  res.send(`
    <div style="font-family:sans-serif;max-width:600px;margin:40px auto;padding:25px;border-radius:16px;background:#f8fafc;border:1px solid #e2e8f0;color:#1e293b;">
      <h2 style="color:#2563eb;margin-top:0;">🏥 MediTech Dispatch API — Production</h2>
      <p>✅ API Express active · Base MySQL connectée · Prêt pour l'APK Android et le web.</p>

      <div style="background:#fff;padding:18px;border-radius:12px;border:1px solid #cbd5e1;margin:20px 0;">
        <p style="margin:0 0 10px 0;font-weight:bold;color:#0f172a;">👉 Interface web (React) :</p>
        <p style="margin:0;font-size:16px;"><a href="${frontendUrl}" style="color:#2563eb;font-weight:bold;">${frontendUrl}</a></p>
      </div>

      <div style="font-size:13px;color:#64748b;line-height:1.8;">
        <strong>Endpoints disponibles :</strong><br/>
        • <code>POST /api/auth/login</code> (Authentification JWT)<br/>
        • <code>GET /api/admin/missions</code> (Suivi interventions)<br/>
        • <code>GET /api/technicien/planning-semaine</code> (Planning hebdo)<br/>
        • <code>POST /api/technicien/frais</code> (Frais + upload reçu)<br/>
        • <code>GET /health</code> (Status serveur)
      </div>
    </div>
  `);
});

// Montage des routes API
app.use('/api', apiRouter);

// Health check (utilisé par Railway pour vérifier que le service tourne)
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'MediTech Dispatch API',
    database: 'MySQL',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ [MediTech API] Serveur démarré sur port ${PORT}`);
  console.log(`   Environnement: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
