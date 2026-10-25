import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Filter, 
  Search, 
  ExternalLink,
  Gauge,
  FileText,
  Eye,
  Download
} from 'lucide-react';
import DocumentPreviewModal from '../common/DocumentPreviewModal';

export default function AdminDashboard({ techniciens, missions, onNavigateToPlanning }) {
  const [filterStatut, setFilterStatut] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modale de prévisualisation
  const [previewDoc, setPreviewDoc] = useState({
    isOpen: false,
    title: '',
    fileName: '',
    url: ''
  });

  const filteredMissions = missions.filter(m => {
    const matchStatus = filterStatut === 'ALL' || m.statut === filterStatut;
    const matchSearch = m.hospital_nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        m.tech_nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (m.motif_echec && m.motif_echec.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchStatus && matchSearch;
  });

  const handleOpenDoc = (mission) => {
    setPreviewDoc({
      isOpen: true,
      title: `PV d'Intervention : ${mission.hospital_nom}`,
      fileName: mission.document_intervention,
      url: mission.document_url
    });
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* En-tête */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full mb-1">
            <Building2 className="w-3.5 h-3.5" /> Supervision en Direct
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Interventions des Techniciens & Suivi des Anomalies
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Suivez les passages en milieu hospitalier au Maroc, visualisez les PV d'intervention signés et les motifs d'échec.
          </p>
        </div>

        <button
          onClick={onNavigateToPlanning}
          className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition active:scale-95 self-start sm:self-auto"
        >
          + Planifier la Semaine Complète
        </button>
      </div>

      {/* Cartes Filtres de Statut */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { key: 'ALL', label: 'Toutes les Missions', count: missions.length, color: 'text-slate-800', bg: 'border-slate-200' },
          { key: 'realisee', label: 'Missions Réalisées', count: missions.filter(m => m.statut === 'realisee').length, color: 'text-emerald-700', bg: 'border-emerald-200 bg-emerald-50/40' },
          { key: 'echouee', label: 'Missions Échouées (Anomalies)', count: missions.filter(m => m.statut === 'echouee').length, color: 'text-rose-700', bg: 'border-rose-200 bg-rose-50/40' },
          { key: 'non_realisee', label: 'Non Réalisées', count: missions.filter(m => m.statut === 'non_realisee').length, color: 'text-amber-700', bg: 'border-amber-200 bg-amber-50/40' }
        ].map(item => (
          <button
            key={item.key}
            onClick={() => setFilterStatut(item.key)}
            className={`p-4 rounded-2xl border text-left transition ${item.bg} ${
              filterStatut === item.key ? 'ring-2 ring-blue-500 shadow-sm' : ''
            }`}
          >
            <span className="text-[11px] font-bold text-slate-500 uppercase block">{item.label}</span>
            <p className={`text-2xl font-black mt-1 ${item.color}`}>{item.count}</p>
          </button>
        ))}
      </div>

      {/* Barre de Recherche et Filtres */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Rechercher hôpital, technicien, ville, anomalie..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <Filter className="w-4 h-4 text-slate-400" />
          <span>Statut :</span>
          <select
            value={filterStatut}
            onChange={(e) => setFilterStatut(e.target.value)}
            className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="realisee">Réalisées</option>
            <option value="echouee">Échouées (Anomalies)</option>
            <option value="non_realisee">Non réalisées</option>
          </select>
        </div>
      </div>

      {/* Tableau des Interventions */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Date & Jour</th>
                <th className="py-3.5 px-4">Technicien</th>
                <th className="py-3.5 px-4">Hôpital (Maroc) & GPS</th>
                <th className="py-3.5 px-4">Contact Biomédical</th>
                <th className="py-3.5 px-4">Statut & Motif d'Anomalie</th>
                <th className="py-3.5 px-4">Document / PV d'Intervention</th>
                <th className="py-3.5 px-4">Kilométrage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMissions.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 transition">
                  <td className="py-4 px-4 font-extrabold text-slate-800 whitespace-nowrap">
                    {m.jour_nom || m.date}
                  </td>

                  <td className="py-4 px-4 font-bold text-blue-600 whitespace-nowrap">
                    {m.tech_nom}
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">{m.hospital_nom}</div>
                    <div className="text-slate-400 text-[11px] mt-0.5">{m.hospital_adresse}</div>
                    {m.localisation_gps && (
                      <a
                        href={m.localisation_gps}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline mt-1"
                      >
                        <MapPin className="w-3 h-3 text-blue-500" />
                        <span>Lien GPS / Waze</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700 font-medium">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <span>{m.contact_phone}</span>
                    </div>
                  </td>

                  <td className="py-4 px-4 max-w-xs">
                    {m.statut === 'realisee' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Réalisée
                      </span>
                    ) : m.statut === 'echouee' ? (
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3.5 h-3.5" /> Échouée
                        </span>
                        <div className="p-2 bg-rose-50/80 border border-rose-200 rounded-lg text-[11px] text-rose-900 font-medium leading-tight">
                          <strong>Motif d'échec :</strong> {m.motif_echec}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5" /> Non réalisée
                      </span>
                    )}
                  </td>

                  {/* Document d'intervention avec bouton VISUALISER (Œil) et TÉLÉCHARGER */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    {m.document_intervention ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenDoc(m)}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold flex items-center gap-1 transition"
                          title="Visualiser le PV sans télécharger"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Visualiser PV</span>
                        </button>

                        <a
                          href={m.document_url || '#'}
                          download={m.document_intervention}
                          className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200"
                          title="Télécharger"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Aucun document joint</span>
                    )}
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap">
                    {m.km_avant ? (
                      <div className="text-slate-700 font-medium">
                        <span className="flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-slate-400" />
                          <span>{m.km_avant} km → {m.km_apres ? `${m.km_apres} km` : 'En cours'}</span>
                        </span>
                        {m.km_apres && (
                          <span className="font-bold text-blue-600 block text-[11px] mt-0.5">
                            Trajet : +{m.km_apres - m.km_avant} km
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal d'aperçu de document */}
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
