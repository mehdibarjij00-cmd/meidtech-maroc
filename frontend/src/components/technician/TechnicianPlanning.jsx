import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Phone, 
  Gauge, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Save, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  UploadCloud, 
  Paperclip, 
  Check, 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  Layers, 
  Clock 
} from 'lucide-react';
import DocumentPreviewModal from '../common/DocumentPreviewModal';

export default function TechnicianPlanning({ currentTech, missionsInitial }) {
  // Liste des jours pour la semaine courante (Lundi 26 Octobre au Dimanche 1er Novembre 2026)
  const currentWeekDays = [
    { label: 'Lun', date: '2026-10-26', dayNum: '26', name: 'Lundi 26 Octobre 2026' },
    { label: 'Mar', date: '2026-10-27', dayNum: '27', name: 'Mardi 27 Octobre 2026' },
    { label: 'Mer', date: '2026-10-28', dayNum: '28', name: 'Mercredi 28 Octobre 2026' },
    { label: 'Jeu', date: '2026-10-29', dayNum: '29', name: 'Jeudi 29 Octobre 2026' },
    { label: 'Ven', date: '2026-10-30', dayNum: '30', name: 'Vendredi 30 Octobre 2026' },
    { label: 'Sam', date: '2026-10-31', dayNum: '31', name: 'Samedi 31 Octobre 2026' },
    { label: 'Dim', date: '2026-11-01', dayNum: '01', name: 'Dimanche 1 Novembre 2026' }
  ];

  // Mode de visualisation : 'current_week' (par défaut), 'all_month' (tout le mois), ou 'other_week'
  const [viewMode, setViewMode] = useState('current_week'); // 'current_week' ou 'all_month'
  const [selectedDay, setSelectedDay] = useState('ALL');
  const [notification, setNotification] = useState(null);

  // État de la modal de visualisation directe intégrée
  const [previewDoc, setPreviewDoc] = useState({
    isOpen: false,
    title: '',
    fileName: '',
    url: ''
  });

  // Base des missions pour le technicien connecté (uniquement celles publiées par l'admin)
  const [missions, setMissions] = useState(() => {
    if (missionsInitial && missionsInitial.length > 0) {
      return missionsInitial;
    }
    return [
      // Semaine Actuelle (26 Octobre - 1er Novembre)
      {
        id: 1,
        date: '2026-10-26',
        jour_nom: 'Lundi 26 Octobre 2026',
        week: 'Semaine Actuelle (26 Oct - 01 Nov)',
        hospital_nom: 'CHU Ibn Sina - Rabat',
        hospital_adresse: 'Rue Souissi, Rabat',
        localisation_gps: 'https://maps.google.com/?q=33.9842,-6.8486',
        contact_phone: '+212 537 67 64 64 (Resp. Biomédical)',
        description: 'Remplacement switch baie radiologie et test redondance onduleurs.',
        statut: 'realisee',
        motif_echec: '',
        document_intervention: 'pv_recette_chru_rabat.pdf',
        document_file: null,
        km_avant: '142350',
        km_apres: '142435',
        isOpen: false
      },
      {
        id: 2,
        date: '2026-10-27',
        jour_nom: 'Mardi 27 Octobre 2026',
        week: 'Semaine Actuelle (26 Oct - 01 Nov)',
        hospital_nom: 'Hôpital Cheikh Khalifa - Casablanca',
        hospital_adresse: 'Boulevard Mohammed Taïeb Naciri, Hay Hassani, Casablanca',
        localisation_gps: 'https://maps.google.com/?q=33.5658,-7.6698',
        contact_phone: '+212 529 00 44 44 (Ingénieur Biomédical)',
        description: 'Mise à niveau firmware des stations de consultation cardiologie.',
        statut: 'echouee',
        motif_echec: 'Accès au local technique verrouillé par la sécurité de garde, badge non programmé.',
        document_intervention: null,
        document_file: null,
        km_avant: '142435',
        km_apres: '142580',
        isOpen: true
      },
      // Semaine Suivante validée par l'admin (02 Novembre - 08 Novembre)
      {
        id: 4,
        date: '2026-11-03',
        jour_nom: 'Mardi 3 Novembre 2026',
        week: 'Semaine Suivante (02 Nov - 08 Nov)',
        hospital_nom: 'CHU Hassan II - Fès',
        hospital_adresse: 'Route Sidi Harazem, Fès',
        localisation_gps: 'https://maps.google.com/?q=34.0205,-4.9602',
        contact_phone: '+212 535 61 90 00 (Direction Technique)',
        description: 'Installation et raccordement serveur PACS imagerie médicale bloc opératoire.',
        statut: 'non_realisee',
        motif_echec: '',
        document_intervention: null,
        document_file: null,
        km_avant: '',
        km_apres: '',
        isOpen: false
      },
      // Fin du mois validée par l'admin (09 Novembre - 15 Novembre)
      {
        id: 5,
        date: '2026-11-10',
        jour_nom: 'Mardi 10 Novembre 2026',
        week: 'Semaine 3 (09 Nov - 15 Nov)',
        hospital_nom: 'CHU Mohammed VI de Marrakech',
        hospital_adresse: 'Boulevard Allal El Fassi, Marrakech',
        localisation_gps: 'https://maps.google.com/?q=31.6578,-8.0210',
        contact_phone: '+212 524 30 07 00 (Équipe Biomédicale)',
        description: 'Audit et maintenance des passerelles DICOM bloc opératoire.',
        statut: 'non_realisee',
        motif_echec: '',
        document_intervention: null,
        document_file: null,
        km_avant: '',
        km_apres: '',
        isOpen: false
      }
    ];
  });

  // Détection des missions en dehors de la semaine actuelle
  const currentWeekDateStrs = currentWeekDays.map(d => d.date);
  const futureMissionsCount = missions.filter(m => !currentWeekDateStrs.includes(m.date)).length;
  const hasFutureValidatedMissions = futureMissionsCount > 0;

  // Filtrage selon le mode d'affichage choisi par le technicien
  const displayedMissions = missions.filter(m => {
    if (viewMode === 'current_week') {
      const inCurrentWeek = currentWeekDateStrs.includes(m.date);
      if (!inCurrentWeek) return false;
      return selectedDay === 'ALL' || m.date === selectedDay;
    } else {
      // Mode 'all_month' : afficher tout le mois validé
      return true;
    }
  });

  const toggleAccordion = (id) => {
    setMissions(missions.map(m => m.id === id ? { ...m, isOpen: !m.isOpen } : m));
  };

  const handleChange = (id, field, value) => {
    setMissions(missions.map(m => m.id === id ? { ...m, [field]: value } : m));
  };

  const handleDocumentChange = (id, file) => {
    setMissions(missions.map(m => m.id === id ? {
      ...m,
      document_file: file,
      document_intervention: file ? file.name : m.document_intervention
    } : m));
  };

  const handleSaveReport = (e, mission) => {
    e.preventDefault();

    if (!mission.km_avant || mission.km_avant === '') {
      alert('Erreur : La saisie du kilométrage avant le départ est obligatoire.');
      return;
    }

    if ((mission.statut === 'echouee' || mission.statut === 'non_realisee') && (!mission.motif_echec || !mission.motif_echec.trim())) {
      alert('Erreur : Veuillez renseigner le motif du problème ayant empêché la mission.');
      return;
    }

    setNotification(`✓ Rapport enregistré pour ${mission.hospital_nom}.`);
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-6 pb-24 font-sans text-slate-900">
      <div className="max-w-4xl mx-auto space-y-5">
        
        {/* En-tête Responsive Web & Mobile */}
        <header className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
              <span className="text-[11px] font-black uppercase tracking-wider text-blue-600">
                Planning Personnel • {currentTech?.nom}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              {viewMode === 'current_week' ? 'Mon Planning de la Semaine' : 'Planning du Mois Complet (Validé)'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {hasFutureValidatedMissions 
                ? `L'administrateur a validé ${futureMissionsCount} mission(s) sur les autres semaines du mois.` 
                : 'Seule la semaine actuelle est planifiée et validée pour le moment.'}
            </p>
          </div>

          {/* Boutons de bascule : Semaine Actuelle VS Tout le Mois */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 self-start md:self-auto text-xs font-bold gap-1">
            <button
              type="button"
              onClick={() => { setViewMode('current_week'); setSelectedDay('ALL'); }}
              className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 ${
                viewMode === 'current_week'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Semaine Actuelle</span>
            </button>

            {hasFutureValidatedMissions && (
              <button
                type="button"
                onClick={() => setViewMode('all_month')}
                className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 ${
                  viewMode === 'all_month'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Tout le Mois ({missions.length})</span>
              </button>
            )}
          </div>
        </header>

        {/* Ruban des Jours (affiché en mode Semaine Actuelle) */}
        {viewMode === 'current_week' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setSelectedDay('ALL')}
              className={`px-3 py-2.5 rounded-2xl text-xs font-black shrink-0 transition ${
                selectedDay === 'ALL'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Semaine complète
            </button>

            {currentWeekDays.map(d => {
              const count = missions.filter(m => m.date === d.date).length;
              const isSelected = selectedDay === d.date;

              return (
                <button
                  key={d.date}
                  onClick={() => setSelectedDay(d.date)}
                  className={`min-w-[62px] sm:flex-1 py-2 px-1 rounded-2xl flex flex-col items-center justify-center transition border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md font-bold'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider">{d.label}</span>
                  <span className="text-base font-black">{d.dayNum}</span>
                  {count > 0 && (
                    <span className={`text-[10px] px-1.5 rounded-full font-bold mt-0.5 ${
                      isSelected ? 'bg-blue-800 text-white' : 'bg-blue-50 text-blue-700'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Message d'Information Mode Mois */}
        {viewMode === 'all_month' && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Affichage de toutes les missions validées et publiées pour le mois complet ({missions.length} interventions).</span>
            </span>
            <button 
              onClick={() => setViewMode('current_week')}
              className="underline text-[11px] text-emerald-700 font-extrabold hover:text-emerald-900"
            >
              Revenir à la semaine
            </button>
          </div>
        )}

        {notification && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2 shadow-xs">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Liste des Cartes d'Intervention */}
        <div className="space-y-4">
          {displayedMissions.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-2">
              <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Aucune mission planifiée pour ce créneau</p>
              <p className="text-xs text-slate-400">L'administrateur n'a pas encore validé de mission pour cette date.</p>
            </div>
          ) : (
            displayedMissions.map((mission) => {
              const kmParcourus = (mission.km_apres && mission.km_avant)
                ? Number(mission.km_apres) - Number(mission.km_avant)
                : null;

              return (
                <div
                  key={mission.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden transition hover:border-slate-300"
                >
                  {/* Carte En-tête avec Jour & Semaine */}
                  <div
                    onClick={() => toggleAccordion(mission.id)}
                    className="p-4 sm:p-5 cursor-pointer hover:bg-slate-50 transition flex items-start justify-between border-b border-slate-100"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                          {mission.jour_nom || mission.date}
                        </span>

                        {viewMode === 'all_month' && mission.week && (
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                            {mission.week}
                          </span>
                        )}

                        {mission.statut === 'realisee' ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Réalisée
                          </span>
                        ) : mission.statut === 'echouee' ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Échouée
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Non réalisée
                          </span>
                        )}
                      </div>

                      <h2 className="text-base sm:text-lg font-black text-slate-900">{mission.hospital_nom}</h2>
                      <p className="text-xs text-slate-500">{mission.hospital_adresse}</p>
                    </div>

                    <button className="text-slate-400 p-1">
                      {mission.isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Gros Bouton GPS Direct et Contact Biomédical */}
                  <div className="p-3 sm:p-4 bg-slate-50/90 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs border-b border-slate-100">
                    <a
                      href={mission.localisation_gps || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mission.hospital_adresse || mission.hospital_nom)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <MapPin className="w-4 h-4 text-white" />
                      <span>Lancer Itinéraire GPS (Google Maps / Waze)</span>
                      <ExternalLink className="w-3.5 h-3.5 text-blue-200" />
                    </a>

                    <a
                      href={`tel:${mission.contact_phone}`}
                      className="py-2.5 px-4 bg-white hover:bg-slate-100 active:scale-98 text-slate-800 border border-slate-200 rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition"
                    >
                      <Phone className="w-4 h-4 text-emerald-600" />
                      <span>Appeler Contact ({mission.contact_phone})</span>
                    </a>
                  </div>

                  {/* Formulaire de Rapport Complet (Dépliable) */}
                  {mission.isOpen && (
                    <form onSubmit={(e) => handleSaveReport(e, mission)} className="p-4 sm:p-6 space-y-4 text-xs">
                      
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <span className="font-bold text-slate-700">Consigne technique :</span>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">{mission.description}</p>
                      </div>

                      {/* 1. Suivi Kilométrique Obligatoire */}
                      <div className="bg-blue-50/50 p-3.5 rounded-2xl border border-blue-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-blue-900 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                            <Gauge className="w-3.5 h-3.5 text-blue-600" /> Relevé Kilométrique (Véhicule) *
                          </span>
                          {kmParcourus !== null && kmParcourus >= 0 && (
                            <span className="font-black text-blue-700 bg-white px-2 py-0.5 rounded-lg border border-blue-200">
                              Trajet : +{kmParcourus} km
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-slate-500 font-bold block mb-1">Km Départ (avant) *</label>
                            <input
                              required
                              type="number"
                              placeholder="Ex: 142350"
                              value={mission.km_avant || ''}
                              onChange={(e) => handleChange(mission.id, 'km_avant', e.target.value)}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500 font-bold block mb-1">Km Retour (après)</label>
                            <input
                              type="number"
                              placeholder="Ex: 142435"
                              value={mission.km_apres || ''}
                              onChange={(e) => handleChange(mission.id, 'km_apres', e.target.value)}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. Statut de réalisation */}
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">Statut de la mission *</label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => handleChange(mission.id, 'statut', 'realisee')}
                            className={`py-2.5 rounded-xl font-bold flex flex-col items-center gap-1 border transition ${
                              mission.statut === 'realisee'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" /> Réalisée
                          </button>

                          <button
                            type="button"
                            onClick={() => handleChange(mission.id, 'statut', 'echouee')}
                            className={`py-2.5 rounded-xl font-bold flex flex-col items-center gap-1 border transition ${
                              mission.statut === 'echouee'
                                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <XCircle className="w-4 h-4" /> Échouée
                          </button>

                          <button
                            type="button"
                            onClick={() => handleChange(mission.id, 'statut', 'non_realisee')}
                            className={`py-2.5 rounded-xl font-bold flex flex-col items-center gap-1 border transition ${
                              mission.statut === 'non_realisee'
                                ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <AlertTriangle className="w-4 h-4" /> Non faite
                          </button>
                        </div>
                      </div>

                      {/* 3. Motif obligatoire si échec */}
                      {(mission.statut === 'echouee' || mission.statut === 'non_realisee') && (
                        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl space-y-1.5">
                          <label className="font-bold text-rose-900 block">
                            Motif ou problème rencontré (Obligatoire) *
                          </label>
                          <textarea
                            required
                            rows={3}
                            placeholder="Expliquez précisément ce qui a bloqué l'intervention..."
                            value={mission.motif_echec || ''}
                            onChange={(e) => handleChange(mission.id, 'motif_echec', e.target.value)}
                            className="w-full p-2.5 bg-white border border-rose-300 rounded-xl leading-relaxed"
                          />
                        </div>
                      )}

                      {/* 4. Import & Visualisation Directe du Document Joint */}
                      <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700 block">
                            Document d'intervention (Facultatif)
                          </span>
                          <span className="text-[10px] text-slate-400">PV signé, fiche, photo</span>
                        </div>

                        <label className="border-2 border-dashed border-slate-300 hover:border-blue-400 p-3 rounded-xl flex items-center justify-between cursor-pointer bg-white transition">
                          <div className="flex items-center gap-2 text-slate-600">
                            <UploadCloud className="w-4 h-4 text-blue-500" />
                            <span className="font-medium truncate max-w-[200px]">
                              {mission.document_intervention || 'Sélectionner un fichier (si disponible)'}
                            </span>
                          </div>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-1 rounded-lg">
                            Parcourir
                          </span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => handleDocumentChange(mission.id, e.target.files[0])}
                            className="hidden"
                          />
                        </label>

                        {/* Bouton de Visualisation DIRECTE SANS QUITTER LA PAGE */}
                        {mission.document_intervention && (
                          <div className="flex items-center justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({
                                isOpen: true,
                                title: `PV / Fiche : ${mission.hospital_nom}`,
                                fileName: mission.document_intervention,
                                url: mission.document_file ? URL.createObjectURL(mission.document_file) : '#'
                              })}
                              className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-blue-100 border border-blue-200 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Visualiser directement ici (Sans nouvel onglet)</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Validation */}
                      <button
                        type="submit"
                        className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition"
                      >
                        <Save className="w-4 h-4" />
                        <span>Enregistrer le Rapport d'Intervention</span>
                      </button>

                    </form>
                  )}

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Lecteur / Visionneuse Directe Intégrée */}
      <DocumentPreviewModal
        isOpen={previewDoc.isOpen}
        onClose={() => setPreviewDoc({ ...previewDoc, isOpen: false })}
        documentTitle={previewDoc.title}
        fileName={previewDoc.fileName}
        documentUrl={previewDoc.url}
      />

    </div>
  );
}
