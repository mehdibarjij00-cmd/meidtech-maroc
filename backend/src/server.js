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

// ─── CORS : Configuration très permissive pour Production Web & APK ──────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'https://meditech-dispatch-maroc.vercel.app',
  'capacitor://localhost',
  'http://localhost',
  'ionic://localhost'
];

app.use(cors({
  origin: function (origin, callback) {
    // Si l'origine n'est pas fournie (cas des requêtes mobiles natives APK ou Postman) => on accepte
    if (!origin) return callback(null, true);

    // Si l'origine est dans notre liste d'autorisés => on accepte
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    }

    // Si l'origine se termine par vercel.app (tous les sous-domaines vercel) => on accepte
    if (origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }

    // Par défaut, pour éviter les blocages intempestifs sur d'autres navigateurs
    return callback(null, true);
  },
  credentials: true,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  allowedHeaders: 'Content-Type, Authorization, X-Requested-With, Accept',
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

// Configuration pour éviter que les requêtes CORS "preflight" (OPTIONS) ne soient rejetées
app.options('*', cors());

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
