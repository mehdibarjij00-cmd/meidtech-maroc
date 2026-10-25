import React, { useState } from 'react';
import { 
  Receipt, 
  Eye, 
  Download, 
  Search, 
  Filter, 
  Building2, 
  FileText, 
  CheckCircle2,
  Calendar,
  CreditCard,
  Utensils,
  Hotel,
  Car
} from 'lucide-react';
import DocumentPreviewModal from '../common/DocumentPreviewModal';

export default function AdminExpenses({ techniciens }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTech, setFilterTech] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  // État de la modal de visualisation directe
  const [previewDoc, setPreviewDoc] = useState({
    isOpen: false,
    title: '',
    fileName: '',
    url: ''
  });

  // Frais des techniciens en Dirham marocain (MAD)
  const [expenses, setExpenses] = useState([
    {
      id: 1,
      techNom: 'Lucas Dupont',
      hospitalNom: 'CHU Ibn Sina - Rabat',
      date: 'Lundi 26 Octobre 2026',
      type: 'repas',
      montant: 185.00, // en MAD
      ville: 'Rabat',
      description: 'Déjeuner restaurant de garde',
      fichier_justificatif: 'ticket_dejeuner_rabat_2610.jpg',
      fichier_url: '#'
    },
    {
      id: 2,
      techNom: 'Lucas Dupont',
      hospitalNom: 'Hôpital Cheikh Khalifa - Casablanca',
      date: 'Mardi 27 Octobre 2026',
      type: 'peage',
      montant: 95.00, // en MAD
      ville: 'Autoroute Rabat-Casa',
      description: 'Péage autoroute Bouznika Aller/Retour',
      fichier_justificatif: 'recu_peage_adm_casa.pdf',
      fichier_url: '#'
    },
    {
      id: 3,
      techNom: 'Lucas Dupont',
      hospitalNom: 'Clinique du Parc - Casablanca',
      date: 'Mercredi 28 Octobre 2026',
      type: 'hebergement',
      montant: 650.00, // en MAD
      ville: 'Casablanca',
      description: 'Hôtel Ibis Casa Voyageurs (1 nuit)',
      fichier_justificatif: 'facture_hotel_ibis_casa.pdf',
      fichier_url: '#'
    },
    {
      id: 4,
      techNom: 'Alexandre Mercier',
      hospitalNom: 'CHU Mohammed VI - Marrakech',
      date: 'Vendredi 30 Octobre 2026',
      type: 'transport',
      montant: 320.00, // en MAD
      ville: 'Marrakech',
      description: 'Plein carburant véhicule d intervention',
      fichier_justificatif: 'ticket_station_afriquia.jpg',
      fichier_url: '#'
    }
  ]);

  // Filtrage
  const filtered = expenses.filter(e => {
    const matchTech = filterTech === 'ALL' || e.techNom === filterTech;
    const matchType = filterType === 'ALL' || e.type === filterType;
    const matchSearch = e.hospitalNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        e.techNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        e.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchTech && matchType && matchSearch;
  });

  const totalMAD = filtered.reduce((sum, item) => sum + item.montant, 0);

  // Déclencher la visualisation sans téléchargement
  const handleOpenPreview = (expense) => {
    setPreviewDoc({
      isOpen: true,
      title: `Justificatif : ${expense.type.toUpperCase()} • ${expense.techNom}`,
      fileName: expense.fichier_justificatif,
      url: expense.fichier_url
    });
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full mb-1">
            <Receipt className="w-3.5 h-3.5" /> Notes de Frais & Justificatifs
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Suivi des Dépenses de Déplacement (MAD)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Contrôlez les justificatifs des techniciens, visualisez les tickets de caisse en ligne et suivez les budgets en Dirhams marocains.
          </p>
        </div>

        {/* Total Cumulé en Dirham Marocain MAD */}
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-right self-start sm:self-auto">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
            Total Dépenses Filtrées
          </span>
          <span className="text-2xl font-black text-emerald-800">
            {totalMAD.toFixed(2)} MAD
          </span>
        </div>
      </div>

      {/* Barre de Recherche et Filtres */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Rechercher par technicien, hôpital, motif..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 font-bold text-slate-600">
            <Filter className="w-3.5 h-3.5" />
            <span>Technicien :</span>
            <select
              value={filterTech}
              onChange={(e) => setFilterTech(e.target.value)}
              className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="ALL">Tous les techniciens</option>
              {techniciens.map(t => (
                <option key={t.id} value={t.nom}>{t.nom}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 font-bold text-slate-600">
            <span>Type :</span>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="ALL">Toutes catégories</option>
              <option value="repas">Repas</option>
              <option value="peage">Péage</option>
              <option value="hebergement">Hôtel / Hébergement</option>
              <option value="transport">Carburant / Transport</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table des Frais avec Bouton VISUALISER et Bouton TÉLÉCHARGER */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Technicien</th>
                <th className="py-3.5 px-4">Hôpital & Ville</th>
                <th className="py-3.5 px-4">Catégorie</th>
                <th className="py-3.5 px-4">Motif / Détail</th>
                <th className="py-3.5 px-4 font-black">Montant (MAD)</th>
                <th className="py-3.5 px-4 text-right">Actions Justificatif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition">
                  <td className="py-4 px-4 font-extrabold text-slate-700 whitespace-nowrap">
                    {item.date}
                  </td>

                  <td className="py-4 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {item.techNom}
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-800">{item.hospitalNom}</div>
                    <div className="text-slate-400 text-[11px]">{item.ville}</div>
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-slate-100 text-slate-700">
                      {item.type}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-slate-600 max-w-xs">
                    {item.description}
                  </td>

                  <td className="py-4 px-4 font-black text-sm text-emerald-700 whitespace-nowrap">
                    {item.montant.toFixed(2)} MAD
                  </td>

                  {/* Boutons Visualiser & Télécharger */}
                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    {item.fichier_justificatif ? (
                      <div className="inline-flex items-center gap-1.5">
                        {/* 1. VISUALISER (Sans télécharger) */}
                        <button
                          onClick={() => handleOpenPreview(item)}
                          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold flex items-center gap-1 transition active:scale-95"
                          title="Visualiser immédiatement à l'écran"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Visualiser</span>
                        </button>

                        {/* 2. TÉLÉCHARGER */}
                        <a
                          href={item.fichier_url}
                          download={item.fichier_justificatif}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl transition"
                          title="Télécharger le fichier"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Sans justificatif</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modale d'Aperçu / Visualisation Directe */}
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

