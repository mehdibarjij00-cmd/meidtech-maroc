import React, { useState, useEffect } from 'react';
import Login from './components/auth/Login.jsx';
import AdminDashboard from './components/admin/AdminDashboard.jsx';
import AdminPlanningWeekly from './components/admin/AdminPlanningWeekly.jsx';
import AdminExpenses from './components/admin/AdminExpenses.jsx';
import AdminTechnicians from './components/admin/AdminTechnicians.jsx';
import TechnicianPlanning from './components/technician/TechnicianPlanning.jsx';
import TechnicianExpenses from './components/technician/TechnicianExpenses.jsx';
import InstallPwaBanner from './components/common/InstallPwaBanner.jsx';
import { 
  Calendar, 
  Receipt, 
  ShieldCheck, 
  LogOut, 
  UserCheck, 
  LayoutDashboard, 
  Users, 
  Clock 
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

  // État partagé des techniciens
  const [techniciens, setTechniciens] = useState(() => {
    const savedCustom = JSON.parse(localStorage.getItem('meditech_custom_users') || '[]');
    return [
      { id: 2, nom: 'Lucas Dupont', email: 'lucas.dupont@meditech.fr', telephone: '+212 6 12 34 56 78', role: 'technicien' },
      { id: 3, nom: 'Alexandre Mercier', email: 'alexandre@meditech.fr', telephone: '+212 6 98 76 54 32', role: 'technicien' },
      ...savedCustom
    ];
  });

  // État partagé des missions de tout le mois
  const [missions, setMissions] = useState([
    {
      id: 1,
      jour_nom: 'Lundi 26 Octobre 2026',
      date: '2026-10-26',
      week: 'Semaine Actuelle (26 Oct - 01 Nov)',
      tech_id: 2,
      tech_nom: 'Lucas Dupont',
      hospital_nom: 'CHU Ibn Sina - Rabat',
      hospital_adresse: 'Rue Souissi, Rabat',
      localisation_gps: 'https://maps.google.com/?q=33.9842,-6.8486',
      contact_phone: '+212 537 67 64 64 (Resp. Biomédical)',
      description: 'Remplacement switch baie radiologie et test redondance onduleurs.',
      statut: 'realisee',
      isPublished: true,
      motif_echec: null,
      document_intervention: 'pv_recette_chru_rabat.pdf',
      document_url: '#',
      km_avant: 142350,
      km_apres: 142435
    },
    {
      id: 2,
      jour_nom: 'Mardi 27 Octobre 2026',
      date: '2026-10-27',
      week: 'Semaine Actuelle (26 Oct - 01 Nov)',
      tech_id: 2,
      tech_nom: 'Lucas Dupont',
      hospital_nom: 'Hôpital Cheikh Khalifa - Casablanca',
      hospital_adresse: 'Boulevard Mohammed Taïeb Naciri, Hay Hassani, Casablanca',
      localisation_gps: 'https://maps.google.com/?q=33.5658,-7.6698',
      contact_phone: '+212 529 00 44 44 (Ingénieur Biomédical)',
      description: 'Mise à niveau firmware des stations de consultation cardiologie.',
      statut: 'echouee',
      isPublished: true,
      motif_echec: 'Accès au local technique verrouillé par la sécurité de garde, badge non programmé.',
      document_intervention: null,
      document_url: null,
      km_avant: 142435,
      km_apres: 142580
    },
    {
      id: 3,
      jour_nom: 'Mardi 3 Novembre 2026',
      date: '2026-11-03',
      week: 'Semaine Suivante (02 Nov - 08 Nov)',
      tech_id: 2,
      tech_nom: 'Lucas Dupont',
      hospital_nom: 'CHU Hassan II - Fès',
      hospital_adresse: 'Route Sidi Harazem, Fès',
      localisation_gps: 'https://maps.google.com/?q=34.0205,-4.9602',
      contact_phone: '+212 535 61 90 00 (Direction Technique)',
      description: 'Installation et raccordement serveur PACS imagerie médicale.',
      statut: 'non_realisee',
      isPublished: true,
      motif_echec: null,
      document_intervention: null,
      document_url: null,
      km_avant: null,
      km_apres: null
    },
    {
      id: 4,
      jour_nom: 'Mardi 10 Novembre 2026',
      date: '2026-11-10',
      week: 'Semaine 3 (09 Nov - 15 Nov)',
      tech_id: 2,
      tech_nom: 'Lucas Dupont',
      hospital_nom: 'CHU Mohammed VI de Marrakech',
      hospital_adresse: 'Boulevard Allal El Fassi, Marrakech',
      localisation_gps: 'https://maps.google.com/?q=31.6578,-8.0210',
      contact_phone: '+212 524 30 07 00 (Équipe Biomédicale)',
      description: 'Audit réseau local et maintenance passerelle DICOM bloc opératoire.',
      statut: 'non_realisee',
      isPublished: true,
      motif_echec: null,
      document_intervention: null,
      document_url: null,
      km_avant: null,
      km_apres: null
    }
  ]);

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

  // Mise à jour du planning hebdomadaire par l'admin (avec conservation multi-semaines et gestion Brouillon / Publié)
  const handleSaveWeeklySchedule = (techId, weeklyDays, isPublishedState = true) => {
    const tech = techniciens.find(t => t.id === Number(techId));
    
    // Dates de la semaine en cours d'enregistrement
    const savedDates = weeklyDays.map(d => d.date);

    const newMissionsFromWeek = weeklyDays
      .filter(d => d.hospitalNom && d.hospitalNom.trim())
      .map((d, index) => ({
        id: Date.now() + index,
        jour_nom: d.jourNom,
        date: d.date,
        tech_id: Number(techId),
        tech_nom: tech ? tech.nom : 'Technicien',
        hospital_nom: d.hospitalNom,
        hospital_adresse: d.adresse || d.ville,
        localisation_gps: d.localisationGps,
        contact_phone: d.contactPhone || 'Non renseigné',
        description: d.description,
        statut: 'non_realisee',
        isPublished: isPublishedState, // true = visible par le technicien, false = brouillon admin
        motif_echec: null,
        document_intervention: null,
        document_url: null,
        km_avant: null,
        km_apres: null
      }));

    // On retire uniquement les anciennes missions de CE technicien sur CES dates précises, et on conserve toutes les autres semaines !
    const remainingMissions = missions.filter(m => !(m.tech_id === Number(techId) && savedDates.includes(m.date)));
    
    setMissions([...newMissionsFromWeek, ...remainingMissions]);
    setAdminTab('dashboard'); // Rediriger vers la supervision des interventions
  };

  // 1. SI NON CONNECTÉ -> Page de Login stricte
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col font-sans bg-slate-100 text-slate-900">
      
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
                onUpdateTechniciens={setTechniciens} 
              />
            )}
          </>
        ) : (
          techTab === 'planning' ? (
            <TechnicianPlanning 
              currentTech={currentUser} 
              missionsInitial={missions.filter(m => m.tech_id === currentUser.id && m.isPublished !== false)}
            />
          ) : (
            <TechnicianExpenses currentTech={currentUser} />
          )
        )}
      </main>

    </div>
  );
}
