import React, { useState, useEffect } from 'react';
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
import { apiCall, API_BASE_URL } from '../../config/api';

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
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    fetchFrais();
  }, []);

  const fetchFrais = async () => {
    try {
      const data = await apiCall('/admin/frais');
      setExpenses(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Filtrage
  const filtered = expenses.filter(e => {
    const matchTech = filterTech === 'ALL' || e.tech_nom === filterTech;
    const matchType = filterType === 'ALL' || e.type === filterType;
    const hospitalName = e.hospital_nom || '';
    const matchSearch = hospitalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        e.tech_nom.toLowerCase().includes(searchTerm.toLowerCase());
    return matchTech && matchType && matchSearch;
  });

  const totalMAD = filtered.reduce((sum, item) => sum + parseFloat(item.montant || 0), 0);

  // Déclencher la visualisation sans téléchargement
  const handleOpenPreview = (expense) => {
    setPreviewDoc({
      isOpen: true,
      title: `Justificatif : ${expense.type.toUpperCase()} • ${expense.tech_nom}`,
      fileName: expense.fichier_justificatif.split('/').pop(),
      url: `${API_BASE_URL}${expense.fichier_justificatif}`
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
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>

                  <td className="py-4 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {item.tech_nom}
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-800">{item.hospital_nom || 'Hors mission'}</div>
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-slate-100 text-slate-700">
                      {item.type}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-slate-600 max-w-xs">
                    Frais de {item.type}
                  </td>

                  <td className="py-4 px-4 font-black text-sm text-emerald-700 whitespace-nowrap">
                    {parseFloat(item.montant).toFixed(2)} MAD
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
                          href={`${API_BASE_URL}${item.fichier_justificatif}`}
                          target="_blank"
                          rel="noreferrer"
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

