import React, { useState, useEffect } from 'react';
import {
  Receipt, 
  UploadCloud, 
  FileText, 
  Download, 
  Trash2, 
  Plus, 
  Utensils, 
  Hotel, 
  Car, 
  CreditCard,
  Building2,
  CheckCircle2,
  Paperclip,
  Eye
} from 'lucide-react';
import DocumentPreviewModal from '../common/DocumentPreviewModal';
import { apiCall, apiUpload, API_BASE_URL } from '../../config/api';

export default function TechnicianExpenses({ currentTech }) {
  const [expenses, setExpenses] = useState([]);
  const [missions, setMissions] = useState([]);

  // Remplacé les frais et missions initiaux par un chargement depuis l'API
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [fraisData, missionsData] = await Promise.all([
        apiCall('/technicien/frais'),
        apiCall('/technicien/planning-semaine')
      ]);
      setExpenses(fraisData);
      setMissions(missionsData);
    } catch (err) {
      console.error(err);
    }
  };

  const [type, setType] = useState('repas');
  const [montant, setMontant] = useState('');
  const [missionId, setMissionId] = useState('1');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  // État de la modal de visualisation directe
  const [previewDoc, setPreviewDoc] = useState({
    isOpen: false,
    title: '',
    fileName: '',
    url: ''
  });

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!montant || parseFloat(montant) <= 0) {
      alert('Veuillez renseigner un montant de dépense valide.');
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('montant', montant);
      if (missionId) formData.append('mission_id', missionId);
      if (selectedFile) formData.append('justificatif', selectedFile);

      await apiUpload('/technicien/frais', formData);

      // Recharger les frais depuis la BDD
      await fetchData();

      setIsUploading(false);
      setMontant('');
      setSelectedFile(null);
      setSuccessMsg('Frais de déplacement et justificatif enregistrés !');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (error) {
      alert(`Erreur : ${error.message}`);
      setIsUploading(false);
    }
  };

  const totalFrais = expenses.reduce((s, e) => s + parseFloat(e.montant || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-6 pb-24 font-sans text-slate-900">
      <div className="max-w-4xl mx-auto space-y-5">
        
        {/* En-tête Responsive Web & Mobile */}
        <header className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 block">
              Notes de Frais • {currentTech?.nom}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Justification des Déplacements
            </h1>
            <p className="text-xs text-slate-500">
              Déclarez vos frais réels (péage, hébergement, restauration) avec photo du ticket ou reçu PDF.
            </p>
          </div>

          <div className="bg-emerald-50 px-4 py-2.5 rounded-2xl border border-emerald-200 self-start sm:self-auto text-right">
            <span className="text-[10px] font-bold uppercase text-emerald-700 block">Total Dépenses Validées</span>
            <span className="text-lg font-black text-emerald-800">{totalFrais.toFixed(2)} MAD</span>
          </div>
        </header>

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Layout 2 Colonnes sur PC / 1 Colonne sur Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Formulaire de Déclaration */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4 text-xs">
            <div className="flex items-center gap-2 font-black text-slate-900 text-sm">
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Nouvelle Dépense de Déplacement</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Catégorie *</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'repas', label: 'Repas', icon: Utensils },
                    { id: 'hebergement', label: 'Hôtel', icon: Hotel },
                    { id: 'transport', label: 'Carburant', icon: Car },
                    { id: 'peage', label: 'Péage', icon: CreditCard }
                  ].map(item => {
                    const Icon = item.icon;
                    const isSelected = type === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setType(item.id)}
                        className={`p-2.5 rounded-2xl flex flex-col items-center gap-1 border transition ${
                          isSelected 
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm font-bold' 
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Montant TTC (MAD) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mission liée</label>
                  <select
                    value={missionId}
                    onChange={(e) => setMissionId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    <option value="">(Hors mission / Indépendant)</option>
                    {missions.map(m => (
                      <option key={m.id} value={m.id}>{m.hospital_nom}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Upload de justificatif avec Multer */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Justificatif de frais (Photo ticket, reçu péage, facture PDF)
                </label>

                <label className="border-2 border-dashed border-slate-300 hover:border-blue-400 p-4 rounded-2xl flex flex-col items-center justify-center cursor-pointer bg-slate-50 transition">
                  <UploadCloud className="w-6 h-6 text-blue-500 mb-1" />
                  <span className="font-bold text-slate-800 text-xs text-center">
                    {selectedFile ? selectedFile.name : 'Sélectionner la photo ou le reçu'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, PDF (max 10 Mo)</span>
                  
                  <input 
                    type="file" 
                    accept="image/*,application/pdf"
                    onChange={handleFileChange} 
                    className="hidden" 
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
              >
                <Receipt className="w-4 h-4" />
                <span>{isUploading ? 'Téléversement...' : 'Enregistrer le Justificatif'}</span>
              </button>
            </form>
          </div>

          {/* Liste des Justificatifs Déclarés */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block px-1">
              Historique de mes justificatifs ({expenses.length})
            </span>

            <div className="space-y-2.5">
              {expenses.map((item) => (
                <div key={item.id} className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-slate-100 rounded-2xl text-slate-700 font-black uppercase text-[10px]">
                      {item.type}
                    </div>
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">{parseFloat(item.montant).toFixed(2)} MAD</div>
                      <div className="text-slate-400 text-xs">{item.hospital_nom || 'Hors mission'} • {new Date(item.created_at).toLocaleDateString()}</div>
                      
                      {item.fichier_justificatif ? (
                        <div className="flex items-center gap-1 text-blue-600 font-bold text-[11px] mt-1">
                          <Paperclip className="w-3 h-3" />
                          <span>{item.fichier_justificatif.split('/').pop()}</span>
                        </div>
                      ) : (
                        <span className="text-amber-600 text-[10px]">Sans pièce jointe</span>
                      )}
                    </div>
                  </div>

                  {item.fichier_justificatif && (
                    <div className="flex items-center gap-1.5">
                      {/* Bouton VISUALISER SANS TÉLÉCHARGER */}
                      <button
                        type="button"
                        onClick={() => setPreviewDoc({
                          isOpen: true,
                          title: `Reçu ${item.type.toUpperCase()} • ${item.montant} MAD`,
                          fileName: item.fichier_justificatif.split('/').pop(),
                          url: `${API_BASE_URL}${item.fichier_justificatif}`
                        })}
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl font-bold text-xs flex items-center gap-1 border border-blue-200 transition"
                        title="Visualiser le ticket"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Visualiser</span>
                      </button>

                      {/* Bouton TÉLÉCHARGER */}
                      <a
                        href={`${API_BASE_URL}${item.fichier_justificatif}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition"
                        title="Télécharger"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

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
