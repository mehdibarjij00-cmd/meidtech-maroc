import React, { useState } from 'react';
import { 
  Calendar, 
  Building2, 
  MapPin, 
  Phone, 
  Save, 
  Download, 
  UploadCloud, 
  CheckCircle2, 
  Plus, 
  FileSpreadsheet,
  Check,
  Clock,
  AlertCircle
} from 'lucide-react';
import { moroccanHospitalsList } from '../../data/moroccoHospitals.js';

// Fonction utilitaire pour formater une date en nom de jour français complet (ex: Lundi 2 Novembre 2026)
function formatDayName(dateObj) {
  if (isNaN(dateObj.getTime())) return '';
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const str = dateObj.toLocaleDateString('fr-FR', options);
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Fonction pour générer 7 jours à partir d'une date (YYYY-MM-DD)
function generateWeekDays(startDateStr) {
  const parts = startDateStr.split('-');
  const start = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const days = [];

  for (let i = 0; i < 7; i++) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);

    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const day = String(current.getDate()).padStart(2, '0');
    const dateFormatted = `${year}-${month}-${day}`;

    days.push({
      jourNom: formatDayName(current),
      date: dateFormatted,
      hospitalNom: '',
      ville: '',
      adresse: '',
      localisationGps: '',
      contactPhone: '',
      description: '',
      isCustomHospital: false
    });
  }

  return days;
}

export default function AdminPlanningWeekly({ techniciens, onSavePlanning }) {
  // Liste triée par ordre alphabétique (A-Z)
  const [hospitals] = useState(moroccanHospitalsList);

  const [selectedTechId, setSelectedTechId] = useState(techniciens[0]?.id || 2);
  
  // Date de début de semaine choisie librement par l'admin (Lundi)
  const [selectedStartDate, setSelectedStartDate] = useState('2026-10-26');
  
  // Planning des 7 jours
  const [weeklySchedule, setWeeklySchedule] = useState(() => {
    const days = generateWeekDays('2026-10-26');
    days[0].hospitalNom = 'CHU Ibn Sina';
    days[0].ville = 'Rabat';
    days[0].adresse = 'Rue Souissi, Rabat';
    days[0].localisationGps = 'https://maps.google.com/?q=33.9842,-6.8486';
    days[0].contactPhone = '+212 537 67 64 64 (Resp. Biomédical)';
    days[0].description = 'Remplacement switch baie radiologie et test redondance onduleurs';

    days[1].hospitalNom = 'Hôpital Cheikh Khalifa Ben Zayed';
    days[1].ville = 'Casablanca';
    days[1].adresse = 'Boulevard Mohammed Taïeb Naciri, Hay Hassani, Casablanca';
    days[1].localisationGps = 'https://maps.google.com/?q=33.5658,-7.6698';
    days[1].contactPhone = '+212 529 00 44 44 (Ingénieur Biomédical)';
    days[1].description = 'Mise à niveau firmware des stations de consultation cardiologie';

    days[3].hospitalNom = 'CHU Hassan II';
    days[3].ville = 'Fès';
    days[3].adresse = 'Route Sidi Harazem, Fès';
    days[3].localisationGps = 'https://maps.google.com/?q=34.0205,-4.9602';
    days[3].contactPhone = '+212 535 61 90 00 (Direction Technique)';
    days[3].description = 'Audit câblage réseau et installation baie bloc opératoire';
    return days;
  });

  // Statut : false = Brouillon en attente de décision, true = Publié
  const [isPublished, setIsPublished] = useState(true);
  const [notification, setNotification] = useState(null);

  // Recalculer les 7 jours quand l'admin change la date manuellement dans le date-picker
  const handleStartDateChange = (newDate) => {
    if (!newDate) return;
    setSelectedStartDate(newDate);
    const newDays = generateWeekDays(newDate);
    setWeeklySchedule(newDays);
    setIsPublished(false); // Tout nouveau planning commence en attente / brouillon
  };

  // Sélection d'un hôpital dans la liste déroulante
  const handleSelectHospital = (index, hospName) => {
    const updated = [...weeklySchedule];

    if (hospName === 'CUSTOM_NEW') {
      updated[index].isCustomHospital = true;
      updated[index].hospitalNom = '';
      updated[index].ville = '';
      updated[index].adresse = '';
      updated[index].localisationGps = '';
      updated[index].contactPhone = '';
    } else {
      const found = hospitals.find(h => h.nom === hospName);
      if (found) {
        updated[index].isCustomHospital = false;
        updated[index].hospitalNom = found.nom;
        updated[index].ville = found.ville;
        updated[index].adresse = found.adresse;
        updated[index].localisationGps = found.localisation_gps;
        updated[index].contactPhone = found.contact_phone;
      }
    }
    setWeeklySchedule(updated);
  };

  const handleDayFieldChange = (index, field, value) => {
    const updated = [...weeklySchedule];
    updated[index][field] = value;
    setWeeklySchedule(updated);
  };

  // Sauvegarde (Brouillon ou Validation officielle)
  const handleSave = (publishState) => {
    const tech = techniciens.find(t => t.id === Number(selectedTechId));
    setIsPublished(publishState);

    if (onSavePlanning) {
      onSavePlanning(selectedTechId, weeklySchedule, publishState);
    }

    if (publishState) {
      setNotification(`✓ Planning de la semaine (${weeklySchedule[0]?.date}) VALIDÉ & PUBLIÉ pour ${tech ? tech.nom : 'le technicien'} !`);
    } else {
      setNotification(`✓ Planning de la semaine (${weeklySchedule[0]?.date}) enregistré en BROUILLON (en attente de votre validation).`);
    }

    setTimeout(() => setNotification(null), 5000);
  };

  // EXPORT EXCEL (.csv encodé en UTF-8 BOM pour Microsoft Excel & Google Sheets)
  const handleExportExcel = () => {
    const tech = techniciens.find(t => t.id === Number(selectedTechId));
    const headers = [
      'Jour',
      'Date (YYYY-MM-DD)',
      'Technicien',
      'Hopital',
      'Ville',
      'Adresse',
      'Lien GPS',
      'Contact',
      'Description'
    ];

    const rows = weeklySchedule.map(j => [
      `"${j.jourNom.replace(/"/g, '""')}"`,
      `"${j.date}"`,
      `"${(tech ? tech.nom : 'Technicien').replace(/"/g, '""')}"`,
      `"${(j.hospitalNom || '').replace(/"/g, '""')}"`,
      `"${(j.ville || '').replace(/"/g, '""')}"`,
      `"${(j.adresse || '').replace(/"/g, '""')}"`,
      `"${(j.localisationGps || '').replace(/"/g, '""')}"`,
      `"${(j.contactPhone || '').replace(/"/g, '""')}"`,
      `"${(j.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Planning_${selectedStartDate}_${tech ? tech.nom.replace(/\s+/g, '_') : 'Tech'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // IMPORT EXCEL AVEC PRISE EN COMPTE IMMÉDIATE DES NOUVELLES DATES ET INFOS
  const handleImportExcel = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target.result;
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');

        if (lines.length > 1) {
          // Détection automatique du séparateur (point-virgule, virgule ou tabulation)
          const firstDataLine = lines[1];
          let sep = ';';
          if (firstDataLine.includes(';') && !firstDataLine.includes('\t')) sep = ';';
          else if (firstDataLine.includes('\t')) sep = '\t';
          else if (firstDataLine.includes(',')) sep = ',';

          // Extraction propre des lignes
          const parsedDays = [];
          for (let i = 1; i < lines.length && parsedDays.length < 7; i++) {
            // Expression régulière pour séparer en respectant les guillemets
            const regex = new RegExp(`(?:^|${sep})(\"(?:[^\"]|\"\")*\"|[^${sep}]*)`, 'g');
            const cols = [];
            let match;
            while ((match = regex.exec(lines[i])) !== null) {
              let val = match[1] || '';
              if (val.startsWith('"') && val.endsWith('"')) {
                val = val.substring(1, val.length - 1).replace(/""/g, '"');
              }
              cols.push(val.trim());
            }

            if (cols.length >= 2) {
              const rawDate = cols[1] || ''; // Date (YYYY-MM-DD)
              let dateObj = new Date(rawDate);
              if (isNaN(dateObj.getTime()) && rawDate.includes('/')) {
                // Gestion format DD/MM/YYYY
                const parts = rawDate.split('/');
                if (parts.length === 3) dateObj = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
              }

              const validDateStr = !isNaN(dateObj.getTime()) 
                ? `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`
                : rawDate;

              const dayName = !isNaN(dateObj.getTime()) ? formatDayName(dateObj) : (cols[0] || `Jour ${i}`);

              parsedDays.push({
                jourNom: dayName,
                date: validDateStr,
                hospitalNom: cols[3] || '',
                ville: cols[4] || '',
                adresse: cols[5] || '',
                localisationGps: cols[6] || '',
                contactPhone: cols[7] || '',
                description: cols[8] || '',
                isCustomHospital: false
              });
            }
          }

          if (parsedDays.length > 0) {
            // 1. Mettre à jour la date de début de semaine à partir de la première date importée
            const firstDate = parsedDays[0].date;
            if (firstDate && firstDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
              setSelectedStartDate(firstDate);
            }

            // 2. Si moins de 7 jours dans le fichier, compléter les jours manquants
            while (parsedDays.length < 7) {
              const lastDate = new Date(parsedDays[parsedDays.length - 1].date);
              lastDate.setDate(lastDate.getDate() + 1);
              const nextDateStr = `${lastDate.getFullYear()}-${String(lastDate.getMonth() + 1).padStart(2, '0')}-${String(lastDate.getDate()).padStart(2, '0')}`;
              parsedDays.push({
                jourNom: formatDayName(lastDate),
                date: nextDateStr,
                hospitalNom: '',
                ville: '',
                adresse: '',
                localisationGps: '',
                contactPhone: '',
                description: '',
                isCustomHospital: false
              });
            }

            // 3. Charger le planning importé immédiatement dans l'écran
            setWeeklySchedule(parsedDays);

            // 4. Mettre en statut "En attente / Brouillon" pour laisser le choix à l'admin
            setIsPublished(false);

            setNotification(
              `✓ Fichier importé avec succès ! Les 7 jours avec vos dates modifiées (${parsedDays[0].date} au ${parsedDays[6].date}) sont affichés ci-dessous. Vous pouvez les ajuster, puis cliquer sur "Valider & Publier" ou "Garder en Brouillon".`
            );
          }
        }
      } catch (err) {
        console.error('Erreur import:', err);
        alert('Erreur lors du traitement du fichier importé. Vérifiez le format.');
      }
    };
    reader.readAsText(file, 'UTF-8');

    // Réinitialiser la valeur de l'input pour permettre de réimporter le même fichier si modifié
    e.target.value = '';
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* En-tête Responsive */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full mb-1">
            <Calendar className="w-3.5 h-3.5" /> Dispatching Hebdomadaire
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Planification & Import de Semaine
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Exportez le planning, modifiez les dates sous Excel et réimportez-le : il s'affiche immédiatement pour validation ou mise en attente.
          </p>
        </div>

        {/* Actions Import / Export Excel */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer py-2.5 px-4 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 shadow-sm transition flex items-center gap-1.5 active:scale-95">
            <UploadCloud className="w-4 h-4 text-blue-600" />
            <span>Importer Planning Excel (.csv)</span>
            <input type="file" accept=".csv, .txt, .xlsx, .xls" onChange={handleImportExcel} className="hidden" />
          </label>

          <button
            onClick={handleExportExcel}
            className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Exporter en Excel</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-start gap-2.5 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">{notification}</div>
        </div>
      )}

      {/* Barre de Configuration : Technicien, Date Début & Statut */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        
        {/* 1. Technicien */}
        <div>
          <label className="font-extrabold text-slate-700 block mb-1.5">1. Technicien concerné *</label>
          <select
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800"
          >
            {techniciens.map(t => (
              <option key={t.id} value={t.id}>{t.nom} ({t.email})</option>
            ))}
          </select>
        </div>

        {/* 2. Date Début de Semaine (Automatiquement ajustée à l'import) */}
        <div>
          <label className="font-extrabold text-slate-700 block mb-1.5">
            2. Date de début de la semaine *
          </label>
          <input
            type="date"
            value={selectedStartDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            className="w-full p-2.5 bg-blue-50 border border-blue-200 rounded-xl font-black text-sm text-blue-900"
          />
          <span className="text-[11px] text-slate-500 font-medium mt-1 block">
            Semaine du {weeklySchedule[0]?.date} au {weeklySchedule[6]?.date}
          </span>
        </div>

        {/* 3. Statut Actuel du Planning */}
        <div className="flex flex-col justify-center bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <span className="font-extrabold text-slate-700 block mb-1">Statut de cette semaine :</span>
          {isPublished ? (
            <div className="flex items-center gap-1.5 text-emerald-700 font-black text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>VALIDÉ & PUBLIÉ (Visible par le technicien)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-700 font-black text-xs">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>EN ATTENTE / BROUILLON (À valider ci-dessous)</span>
            </div>
          )}
        </div>

      </div>

      {/* Détail des 7 Jours Affichés avec Possibilité de Modification Directe */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Informations du Planning ({weeklySchedule[0]?.jourNom} au {weeklySchedule[6]?.jourNom})
            </h2>
            <p className="text-xs text-slate-500">
              Les missions importées sont affichées ci-dessous avec leurs dates. Vous pouvez modifier chaque champ avant de valider.
            </p>
          </div>

          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 hidden sm:inline">
            {weeklySchedule.filter(d => d.hospitalNom).length} intervention(s) programmée(s)
          </span>
        </div>

        <div className="space-y-4">
          {weeklySchedule.map((day, idx) => (
            <div
              key={idx}
              className={`p-4 sm:p-5 rounded-3xl border transition ${
                day.hospitalNom ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50/70 border-dashed border-slate-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-black text-sm sm:text-base text-slate-900">{day.jourNom}</span>
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg ml-2">
                      {day.date}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {day.hospitalNom ? (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Intervention programmée
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400 italic">
                      Journée libre / Repos
                    </span>
                  )}

                  {day.hospitalNom && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...weeklySchedule];
                        updated[idx].hospitalNom = '';
                        updated[idx].ville = '';
                        updated[idx].adresse = '';
                        updated[idx].localisationGps = '';
                        updated[idx].contactPhone = '';
                        updated[idx].description = '';
                        setWeeklySchedule(updated);
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-rose-600 ml-2"
                    >
                      Effacer
                    </button>
                  )}
                </div>
              </div>

              {/* Sélection d'Hôpital avec Navigation Alphabétique */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Établissement de Santé (Tapez une lettre : M, C, H...)
                  </label>

                  <select
                    value={day.isCustomHospital ? 'CUSTOM_NEW' : (day.hospitalNom || '')}
                    onChange={(e) => handleSelectHospital(idx, e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-900 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Aucun établissement (Repos) --</option>
                    
                    <optgroup label="🇲🇦 Hôpitaux et Cliniques du Maroc (Triés par Ordre Alphabétique)">
                      {hospitals.map((h, i) => (
                        <option key={i} value={h.nom}>
                          {h.nom} — ({h.ville} • {h.type})
                        </option>
                      ))}
                    </optgroup>

                    <optgroup label="➕ Établissement personnalisé">
                      <option value="CUSTOM_NEW">+ Ajouter un autre hôpital ou clinique (saisie manuelle)</option>
                    </optgroup>
                  </select>
                </div>

                {/* Nom d'hôpital ou Ville */}
                {day.isCustomHospital ? (
                  <div>
                    <label className="font-bold text-blue-700 block mb-1">Nom de l'hôpital personnalisé *</label>
                    <input
                      required
                      type="text"
                      placeholder="Saisissez le nom de l'établissement"
                      value={day.hospitalNom}
                      onChange={(e) => handleDayFieldChange(idx, 'hospitalNom', e.target.value)}
                      className="w-full p-2.5 bg-blue-50 border border-blue-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Ville</label>
                    <input
                      type="text"
                      placeholder="Ville de l'établissement"
                      value={day.ville}
                      onChange={(e) => handleDayFieldChange(idx, 'ville', e.target.value)}
                      className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 text-xs font-semibold"
                    />
                  </div>
                )}
              </div>

              {/* Adresse, GPS et Contact Biomédical */}
              {day.hospitalNom && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Adresse postale</label>
                    <input
                      type="text"
                      value={day.adresse}
                      onChange={(e) => handleDayFieldChange(idx, 'adresse', e.target.value)}
                      placeholder="Adresse au Maroc"
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Lien / Coordonnées GPS</label>
                    <input
                      type="text"
                      value={day.localisationGps}
                      onChange={(e) => handleDayFieldChange(idx, 'localisationGps', e.target.value)}
                      placeholder="https://maps.google.com/?q=..."
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Contact Biomédical sur place</label>
                    <input
                      type="text"
                      value={day.contactPhone}
                      onChange={(e) => handleDayFieldChange(idx, 'contactPhone', e.target.value)}
                      placeholder="+212 5... ou 06..."
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Nature de l'intervention */}
              {day.hospitalNom && (
                <div className="mt-3 text-xs">
                  <label className="font-bold text-slate-700 block mb-1">
                    Nature de l'intervention technique ou médicale *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Ex: Remplacement switch baie radiologie, paramétrage PACS..."
                    value={day.description}
                    onChange={(e) => handleDayFieldChange(idx, 'description', e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Barre Flottante : Valider ou Laisser en Attente */}
        <div className="sticky bottom-4 z-20 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-medium text-center sm:text-left">
            <span>Planning prêt : <strong>Semaine du {weeklySchedule[0]?.date} au {weeklySchedule[6]?.date}</strong></span><br />
            <span className="text-[11px] text-slate-400">
              Vous pouvez valider pour publication immédiate ou enregistrer en brouillon en attente.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* 1. Laisser en attente / Brouillon */}
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="flex-1 sm:flex-none px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Garder en Attente (Brouillon)</span>
            </button>

            {/* 2. Valider et Publier */}
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="flex-1 sm:flex-none px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition active:scale-95"
            >
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Valider & Publier pour le Technicien</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
