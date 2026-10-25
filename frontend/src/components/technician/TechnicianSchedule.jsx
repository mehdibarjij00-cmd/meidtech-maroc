import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Navigation, 
  CheckCircle, 
  AlertCircle, 
  XCircle, 
  Clock, 
  ChevronRight, 
  FileText, 
  Receipt,
  Phone
} from 'lucide-react';
import InterventionReportModal from './InterventionReportModal';

export default function TechnicianSchedule() {
  // Liste des jours de la semaine courante
  const weekDays = [
    { label: 'Lun', dateStr: '2026-10-26', dayNum: '26', count: 1 },
    { label: 'Mar', dateStr: '2026-10-27', dayNum: '27', count: 2 },
    { label: 'Mer', dateStr: '2026-10-28', dayNum: '28', count: 1 },
    { label: 'Jeu', dateStr: '2026-10-29', dayNum: '29', count: 0 },
    { label: 'Ven', dateStr: '2026-10-30', dayNum: '30', count: 1 }
  ];

  const [selectedDay, setSelectedDay] = useState('2026-10-26');
  const [activeMissionForReport, setActiveMissionForReport] = useState(null);

  // Missions pour le technicien connecté
  const [missions, setMissions] = useState([
    {
      id: 'ms-1',
      dateIntervention: '2026-10-26',
      hospital: {
        nom: 'CHRU Morvan - Pôle Imagerie',
        ville: 'Brest',
        adresse: '5 Avenue Foch, 29200 Brest',
        telephone: '02 98 22 33 44'
      },
      descriptionInitiale: 'Remplacement du switch cœur de baie serveur radiologie et test de redondance onduleurs APC.',
      statutGeneral: 'COMPLETED',
      rapport: {
        passageEffectue: true,
        missionRealisee: 'SUCCESS',
        description: 'Switch remplacé avec succès, liaison fibre validée.',
        materielManquant: ''
      },
      expenses: [
        { id: 'exp-1', ville: 'Brest', categorieFrais: 'MEAL', montant: 22.50, description: 'Déjeuner' }
      ]
    },
    {
      id: 'ms-2',
      dateIntervention: '2026-10-27',
      hospital: {
        nom: 'Centre Hospitalier Intercommunal',
        ville: 'Quimper',
        adresse: '14 Avenue Yves Thépot, 29000 Quimper',
        telephone: '02 98 52 60 60'
      },
      descriptionInitiale: 'Installation passerelle DICOM et paramétrage des postes de consultation bloc cardiologie.',
      statutGeneral: 'PLANNED',
      rapport: null,
      expenses: []
    },
    {
      id: 'ms-3',
      dateIntervention: '2026-10-27',
      hospital: {
        nom: 'Polyclinique Quimper Sud',
        ville: 'Quimper',
        adresse: '21 Rue Gustave Flaubert, 29000 Quimper',
        telephone: '02 98 98 33 00'
      },
      descriptionInitiale: 'Diagnostic perte de paquets sur le PACS échographie.',
      statutGeneral: 'PLANNED',
      rapport: null,
      expenses: []
    },
    {
      id: 'ms-4',
      dateIntervention: '2026-10-28',
      hospital: {
        nom: 'Hôpital Morlaix - Site Principal',
        ville: 'Morlaix',
        adresse: '15 Rue de Kersaint Gilly, 29600 Morlaix',
        telephone: '02 98 62 61 62'
      },
      descriptionInitiale: 'Mise à niveau firmware firmware stations scanners Siemens.',
      statutGeneral: 'PLANNED',
      rapport: null,
      expenses: []
    },
    {
      id: 'ms-5',
      dateIntervention: '2026-10-30',
      hospital: {
        nom: 'Clinique Pasteur',
        ville: 'Brest',
        adresse: '32 Rue Auguste Kervern, 29200 Brest',
        telephone: '02 98 31 30 00'
      },
      descriptionInitiale: 'Contrôle périodique de conformité réseau médical ISO 27001.',
      statutGeneral: 'PLANNED',
      rapport: null,
      expenses: []
    }
  ]);

  // Filtrer les missions pour le jour sélectionné
  const dayMissions = missions.filter(m => m.dateIntervention === selectedDay);

  // Mise à jour de la mission suite au remplissage du rapport
  const handleReportSaved = (updatedMissionId, reportData, newExpenses) => {
    setMissions(prev => prev.map(m => {
      if (m.id === updatedMissionId) {
        return {
          ...m,
          rapport: reportData,
          expenses: [...m.expenses, ...newExpenses],
          statutGeneral: reportData.missionRealisee === 'SUCCESS' ? 'COMPLETED' : 'IN_PROGRESS'
        };
      }
      return m;
    }));
    setActiveMissionForReport(null);
  };

  // Redirection GPS native mobile
  const openGPS = (address) => {
    const encoded = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encoded}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-20 font-sans">
      
      {/* Header Mobile Sticky */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-blue-600 text-xs font-bold uppercase tracking-wider">
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Planning Hebdomadaire</span>
            </div>
            <h1 className="text-lg font-extrabold text-slate-800">Mes Interventions</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-semibold text-slate-500">En ligne</span>
          </div>
        </div>

        {/* Sélecteur de Jours Mobile-First */}
        <div className="max-w-md mx-auto mt-3 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar py-1">
          {weekDays.map((day) => {
            const isSelected = selectedDay === day.dateStr;
            return (
              <button
                key={day.dateStr}
                onClick={() => setSelectedDay(day.dateStr)}
                className={`flex-1 min-w-[58px] py-2.5 px-1 rounded-xl flex flex-col items-center justify-center transition-all duration-200 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.03]'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                <span className="text-[11px] font-medium uppercase tracking-wider">{day.label}</span>
                <span className={`text-base font-black ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                  {day.dayNum}
                </span>
                {day.count > 0 && (
                  <span className={`text-[10px] px-1.5 rounded-full mt-0.5 font-bold ${
                    isSelected ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {day.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Contenu principal : Liste des missions du jour */}
      <main className="max-w-md mx-auto p-4 space-y-4">
        {dayMissions.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 shadow-sm mt-6">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-700">Aucune mission assignée</h3>
            <p className="text-xs text-slate-400 mt-1">
              Vous n'avez pas d'intervention planifiée pour cette journée.
            </p>
          </div>
        ) : (
          dayMissions.map((mission, index) => {
            const hasReport = Boolean(mission.rapport);
            const totalFrais = mission.expenses.reduce((s, e) => s + e.montant, 0);

            return (
              <div 
                key={mission.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:border-blue-300"
              >
                {/* En-tête de carte : Statut & Badge */}
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Mission #{index + 1}
                  </span>

                  {hasReport ? (
                    mission.rapport.missionRealisee === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle className="w-3.5 h-3.5" /> Réalisée
                      </span>
                    ) : mission.rapport.missionRealisee === 'PARTIAL' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        <AlertCircle className="w-3.5 h-3.5" /> Partielle
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3.5 h-3.5" /> Échouée
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      <Clock className="w-3.5 h-3.5" /> À effectuer
                    </span>
                  )}
                </div>

                {/* Corps de la carte */}
                <div className="p-4 space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 leading-snug">
                      {mission.hospital.nom}
                    </h2>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{mission.hospital.adresse}</span>
                    </p>
                  </div>

                  {/* Boutons d'action rapide : Itinéraire GPS & Téléphone */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => openGPS(mission.hospital.adresse)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition active:scale-95 border border-blue-100"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Itinéraire GPS</span>
                    </button>

                    {mission.hospital.telephone && (
                      <a
                        href={`tel:${mission.hospital.telephone}`}
                        className="inline-flex items-center justify-center py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition border border-slate-200"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Nature de l'intervention */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                    <div className="font-bold text-slate-700 mb-0.5">Nature de l'intervention :</div>
                    <p className="text-slate-600 leading-relaxed">{mission.descriptionInitiale}</p>
                  </div>

                  {/* Résumé frais si existants */}
                  {totalFrais > 0 && (
                    <div className="flex items-center justify-between text-xs px-2 py-1 bg-emerald-50/60 rounded-lg text-emerald-800">
                      <span className="flex items-center gap-1">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Frais enregistrés :</span>
                      </span>
                      <span className="font-black">{totalFrais.toFixed(2)} €</span>
                    </div>
                  )}
                </div>

                {/* Footer de carte : Bouton principal mobile */}
                <div className="p-3 bg-slate-50/60 border-t border-slate-100">
                  <button
                    onClick={() => setActiveMissionForReport(mission)}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-98 ${
                      hasReport
                        ? 'bg-slate-800 hover:bg-slate-900 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>{hasReport ? 'Modifier le Rapport & Frais' : 'Remplir le Rapport d\'Intervention'}</span>
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Modal / Tiroir de Rapport & Frais */}
      {activeMissionForReport && (
        <InterventionReportModal
          mission={activeMissionForReport}
          onClose={() => setActiveMissionForReport(null)}
          onSave={handleReportSaved}
        />
      )}

    </div>
  );
}

