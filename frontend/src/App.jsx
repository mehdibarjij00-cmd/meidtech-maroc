import React, { useState, useEffect, useCallback } from 'react';
import { apiCall, wakeServer } from './config/api';
import { normalizeMission } from './utils/dates';
import Login from './components/auth/Login.jsx';
import AdminDashboard from './components/admin/AdminDashboard.jsx';
import AdminPlanningWeekly from './components/admin/AdminPlanningWeekly.jsx';
import AdminExpenses from './components/admin/AdminExpenses.jsx';
import AdminTechnicians from './components/admin/AdminTechnicians.jsx';
import TechnicianPlanning from './components/technician/TechnicianPlanning.jsx';
import TechnicianExpenses from './components/technician/TechnicianExpenses.jsx';
import InstallPwaBanner from './components/common/InstallPwaBanner.jsx';
import ChangePasswordModal from './components/common/ChangePasswordModal.jsx';
import { 
  Calendar, 
  Receipt, 
  ShieldCheck, 
  LogOut, 
  UserCheck, 
  LayoutDashboard, 
  Users, 
  Clock,
  KeyRound
} from 'lucide-react';

export default function App() {
  // Session utilisateur
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('meditech_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem('meditech_token') || null;
  });

  // Pages Admin : 'dashboard' (Interventions), 'planning' (Semaine complète), 'expenses' (Frais MAD), 'technicians' (Comptes)
  const [adminTab, setAdminTab] = useState('dashboard');

  // Pages Technicien : 'planning' ou 'expenses'
  const [techTab, setTechTab] = useState('planning');

  // Techniciens et missions : chargés depuis le serveur (partagés entre tous les appareils)
  const [techniciens, setTechniciens] = useState([]);
  const [missions, setMissions] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [serverState, setServerState] = useState('ok'); // 'ok' | 'waking' | 'down'
  const [showPassword, setShowPassword] = useState(false);

  const refreshAdminData = useCallback(async () => {
    try {
      const [techs, mis] = await Promise.all([apiCall('/admin/techniciens'), apiCall('/admin/missions')]);
      setTechniciens(techs);
      setMissions(mis.map(normalizeMission));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  // Réveil du serveur dès l'ouverture, et suivi de son état pour le bandeau
  useEffect(() => {
    const onServer = (e) => setServerState(e.detail);
    const onExpired = () => handleLogout();
    window.addEventListener('meditech:server', onServer);
    window.addEventListener('meditech:session-expired', onExpired);
    wakeServer();
    return () => {
      window.removeEventListener('meditech:server', onServer);
      window.removeEventListener('meditech:session-expired', onExpired);
    };
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'admin') refreshAdminData();
  }, [currentUser, refreshAdminData]);

  // Protection contre le retour arrière après déconnexion
  useEffect(() => {
    const handlePopState = () => {
      if (!localStorage.getItem('meditech_user')) {
        window.history.pushState(null, document.title, window.location.href);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleLoginSuccess = (user, token) => {
    setCurrentUser(user);
    setAuthToken(token);
    localStorage.setItem('meditech_user', JSON.stringify(user));
    localStorage.setItem('meditech_token', token);
  };

  // Déconnexion complète et irréversible sans ressaisie
  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem('meditech_user');
    localStorage.removeItem('meditech_token');
    sessionStorage.clear();
    // Bloquer l'historique
    window.history.pushState(null, '', '/');
  };

  // Enregistrement du planning d'une semaine par l'admin (brouillon ou publié)
  const handleSaveWeeklySchedule = async (techId, weeklyDays, isPublishedState = true) => {
    await apiCall('/admin/planning', 'PUT', {
      tech_id: Number(techId),
      dates: weeklyDays.map(d => d.date),
      publie: isPublishedState,
      jours: weeklyDays
        .filter(d => d.hospitalNom && d.hospitalNom.trim())
        .map(d => ({
          date: d.date,
          hospital_nom: d.hospitalNom,
          hospital_adresse: d.adresse || d.ville,
          localisation_gps: d.localisationGps,
          contact_phone: d.contactPhone,
          description: d.description,
        })),
    });
    await refreshAdminData();
  };

  // Bandeau affiché pendant le réveil du serveur gratuit
  const serverBanner = serverState !== 'ok' && (
    <div className={`px-3 py-2 text-center text-xs font-bold ${serverState === 'waking' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
      {serverState === 'waking'
        ? 'Le serveur se réveille, cela peut prendre jusqu\'à une minute…'
        : 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.'}
    </div>
  );

  // 1. SI NON CONNECTÉ -> Page de Login stricte
  if (!currentUser) {
    return (
      <>
        {serverBanner}
        <Login onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col font-sans bg-slate-100 text-slate-900">
      
      {serverBanner}
      {currentUser.demo && (
        <div className="px-3 py-1.5 text-center text-[11px] font-bold bg-indigo-100 text-indigo-800">
          Mode démo : données fictives, remises à zéro régulièrement.
        </div>
      )}
      {loadError && isAdmin && (
        <div className="px-3 py-2 text-center text-xs font-bold bg-rose-100 text-rose-800">
          {loadError} <button onClick={refreshAdminData} className="underline ml-1">Réessayer</button>
        </div>
      )}

      {showPassword && <ChangePasswordModal onClose={() => setShowPassword(false)} />}

      {/* Bannière d'Installation Mobile PWA en 1 Clic */}
      <InstallPwaBanner />

      {/* Barre de Navigation Principale Responsive */}
      <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-md">
        
        {/* Ligne 1 : Identité & Déconnexion */}
        <div className="px-3 sm:px-6 py-2.5 flex items-center justify-between border-b border-slate-800 lg:border-none">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span className="font-extrabold tracking-tight text-sm hidden sm:inline">MediTech Dispatch Maroc</span>
              <span className="font-extrabold tracking-tight text-sm sm:hidden">MediTech</span>
            </div>

            <div className="h-4 w-[1px] bg-slate-700 hidden sm:block"></div>

            {/* Badge utilisateur connecté */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded-xl border border-slate-700 text-xs">
              <UserCheck className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-bold text-slate-200 truncate max-w-[90px] sm:max-w-none">{currentUser.nom}</span>
              <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase ml-1 ${
                isAdmin ? 'bg-indigo-600 text-indigo-100' : 'bg-emerald-600 text-emerald-100'
              }`}>
                {isAdmin ? 'Admin' : 'Tech'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
          {/* Changer son mot de passe (désactivé en démo) */}
          {!currentUser.demo && (
            <button
              onClick={() => setShowPassword(true)}
              title="Changer mon mot de passe"
              className="p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl transition flex items-center gap-1.5 text-xs font-bold shrink-0"
            >
              <KeyRound className="w-4 h-4 text-blue-300" />
              <span className="hidden sm:inline">Mot de passe</span>
            </button>
          )}

          {/* Bouton de Déconnexion Sécurisé */}
          <button
            onClick={handleLogout}
            title="Se déconnecter de la session"
            className="p-1.5 sm:p-2 bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 border border-slate-700 rounded-xl transition flex items-center gap-1.5 text-xs font-bold shrink-0 ml-2"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span className="hidden sm:inline">Quitter</span>
          </button>
          </div>
        </div>

        {/* Ligne 2 : Menu de Navigation Adapté au Rôle */}
        <div className="px-3 sm:px-6 py-2 bg-slate-900/95 overflow-x-auto no-scrollbar flex items-center justify-start lg:justify-center">
          
          {/* NAVIGATION ADMINISTRATEUR : Pages séparées */}
          {isAdmin ? (
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs font-bold gap-1 shrink-0">
              <button
                onClick={() => setAdminTab('dashboard')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  adminTab === 'dashboard' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Supervision des interventions et anomalies"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Interventions</span>
              </button>

              <button
                onClick={() => setAdminTab('planning')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  adminTab === 'planning' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Planifier toute la semaine en un clic"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Planning Hebdo</span>
              </button>

              <button
                onClick={() => setAdminTab('expenses')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  adminTab === 'expenses' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Notes de frais en MAD"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Frais (MAD)</span>
              </button>

              <button
                onClick={() => setAdminTab('technicians')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  adminTab === 'technicians' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Gérer les comptes techniciens"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Utilisateurs</span>
              </button>
            </div>
          ) : (
            /* NAVIGATION TECHNICIEN : Mon Planning vs Mes Frais */
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs font-bold gap-1 shrink-0">
              <button
                onClick={() => setTechTab('planning')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  techTab === 'planning' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Mon Planning</span>
              </button>

              <button
                onClick={() => setTechTab('expenses')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  techTab === 'expenses' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Mes Frais (MAD)</span>
              </button>
            </div>
          )}
        </div>

      </header>

      {/* Pages Séparées selon la Navigation et le Rôle */}
      <main className="flex-1">
        {isAdmin ? (
          <>
            {adminTab === 'dashboard' && (
              <AdminDashboard 
                techniciens={techniciens} 
                missions={missions} 
                onNavigateToPlanning={() => setAdminTab('planning')}
              />
            )}
            {adminTab === 'planning' && (
              <AdminPlanningWeekly 
                techniciens={techniciens} 
                missions={missions}
                onSavePlanning={handleSaveWeeklySchedule} 
              />
            )}
            {adminTab === 'expenses' && (
              <AdminExpenses 
                techniciens={techniciens} 
              />
            )}
            {adminTab === 'technicians' && (
              <AdminTechnicians 
                techniciens={techniciens} 
                onUpdateTechniciens={() => refreshAdminData()} 
              />
            )}
          </>
        ) : (
          techTab === 'planning' ? (
            <TechnicianPlanning currentTech={currentUser} />
          ) : (
            <TechnicianExpenses currentTech={currentUser} />
          )
        )}
      </main>

    </div>
  );
}
