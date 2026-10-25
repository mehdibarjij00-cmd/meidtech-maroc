import React, { useState } from 'react';
import { 
  X, 
  CheckCircle, 
  AlertCircle, 
  XCircle, 
  Plus, 
  Trash2, 
  Receipt, 
  Building2, 
  Save, 
  HelpCircle,
  Car,
  Hotel,
  Utensils,
  CreditCard
} from 'lucide-react';

export default function InterventionReportModal({ mission, onClose, onSave }) {
  // États du rapport
  const [passageEffectue, setPassageEffectue] = useState(
    mission.rapport ? mission.rapport.passageEffectue : true
  );

  const [missionRealisee, setMissionRealisee] = useState(
    mission.rapport ? mission.rapport.missionRealisee : 'SUCCESS'
  );

  const [description, setDescription] = useState(
    mission.rapport ? mission.rapport.description : ''
  );

  const [materielManquant, setMaterielManquant] = useState(
    mission.rapport ? (mission.rapport.materielManquant || '') : ''
  );

  // État des frais de déplacement
  const [expenses, setExpenses] = useState(
    mission.expenses && mission.expenses.length > 0
      ? mission.expenses.map(e => ({ ...e }))
      : []
  );

  // Nouvel item de dépense temporaire
  const [newExpense, setNewExpense] = useState({
    categorieFrais: 'MEAL',
    montant: '',
    ville: mission.hospital.ville || '',
    description: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Ajout d'une ligne de frais
  const handleAddExpense = () => {
    if (!newExpense.montant || parseFloat(newExpense.montant) <= 0) {
      setErrorMsg('Veuillez renseigner un montant de frais valide.');
      return;
    }

    setExpenses(prev => [
      ...prev,
      {
        ...newExpense,
        id: `temp-${Date.now()}`,
        montant: parseFloat(newExpense.montant)
      }
    ]);

    // Réinitialisation du sous-formulaire frais
    setNewExpense({
      categorieFrais: 'MEAL',
      montant: '',
      ville: mission.hospital.ville || '',
      description: ''
    });
    setErrorMsg('');
  };

  // Suppression d'une ligne de frais
  const handleRemoveExpense = (indexToRemove) => {
    setExpenses(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Total des frais calculé en temps réel
  const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.montant || 0), 0);

  // Soumission finale du rapport
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!description.trim()) {
      setErrorMsg('Veuillez renseigner un compte-rendu ou une description de l\'intervention.');
      return;
    }

    if ((missionRealisee === 'PARTIAL' || missionRealisee === 'FAILED') && !materielManquant.trim()) {
      setErrorMsg('Merci de préciser le matériel manquant ou l\'action bloquante pour cette mission non finalisée.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        passageEffectue,
        missionRealisee,
        description,
        materielManquant: materielManquant.trim() || null,
        expenses
      };

      // Appel API en production : await axios.post(`/api/technician/missions/${mission.id}/report`, payload);
      setTimeout(() => {
        setIsSubmitting(false);
        onSave(mission.id, payload, expenses);
      }, 700);

    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg('Erreur lors de l\'enregistrement du rapport. Réessayez.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-end sm:items-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-xl max-h-[92vh] sm:rounded-3xl rounded-t-3xl flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300">
        
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10 rounded-t-3xl">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-blue-600 font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>{mission.hospital.nom}</span>
            </div>
            <h2 className="text-lg font-black text-slate-800">Rapport d'Intervention</h2>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition active:scale-90"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps défilable */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1 text-sm">
          
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1 : Statut de passage */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
              1. Passage à l'Hôpital
            </label>
            <p className="text-xs text-slate-500">Êtes-vous physiquement passé dans l'établissement ?</p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPassageEffectue(true)}
                className={`py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 border transition ${
                  passageEffectue 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>Oui, présent sur site</span>
              </button>

              <button
                type="button"
                onClick={() => setPassageEffectue(false)}
                className={`py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 border transition ${
                  !passageEffectue 
                    ? 'bg-slate-800 text-white border-slate-800 shadow-sm' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <XCircle className="w-4 h-4" />
                <span>Non, empêchement</span>
              </button>
            </div>
          </div>

          {/* Section 2 : Résultat de la mission */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
              2. Statut de la Mission
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMissionRealisee('SUCCESS')}
                className={`py-3 px-2 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 border transition ${
                  missionRealisee === 'SUCCESS'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CheckCircle className="w-5 h-5" />
                <span>Réalisée</span>
              </button>

              <button
                type="button"
                onClick={() => setMissionRealisee('PARTIAL')}
                className={`py-3 px-2 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 border transition ${
                  missionRealisee === 'PARTIAL'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <AlertCircle className="w-5 h-5" />
                <span>Partielle</span>
              </button>

              <button
                type="button"
                onClick={() => setMissionRealisee('FAILED')}
                className={`py-3 px-2 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 border transition ${
                  missionRealisee === 'FAILED'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <XCircle className="w-5 h-5" />
                <span>Échouée</span>
              </button>
            </div>
          </div>

          {/* Section 3 : Description & Compte-rendu */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
              3. Compte-rendu d'intervention *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez les actions informatiques/médicales réalisées (ex: câblage, paramétrage IP, remplacement disque, firmware)..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm leading-relaxed"
            />
          </div>

          {/* Section 4 : Matériel ou actions manquants (mise en avant si échec ou partiel) */}
          <div className={`p-4 rounded-2xl border transition-all ${
            missionRealisee !== 'SUCCESS' ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
          }`}>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              4. Matériel ou Actions Manquants
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Indiquez les pièces à commander ou interventions secondaires nécessaires.
            </p>
            <input
              type="text"
              value={materielManquant}
              onChange={(e) => setMaterielManquant(e.target.value)}
              placeholder="Ex: Câble optique SC-LC 5m manquant, accès DSI verrouillé..."
              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
            />
          </div>

          {/* Section 5 : Saisie des Frais de Déplacement */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  5. Frais de Déplacement
                </label>
                <span className="text-xs text-slate-500">Hôtel, restauration, péages, carburant.</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400">Total :</span>
                <span className="ml-1 text-sm font-black text-blue-600">{totalExpenses.toFixed(2)} €</span>
              </div>
            </div>

            {/* Liste des frais déjà ajoutés */}
            {expenses.length > 0 && (
              <div className="space-y-2">
                {expenses.map((exp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-white rounded-lg border border-slate-200 text-slate-600">
                        {exp.categorieFrais === 'ACCOMMODATION' && <Hotel className="w-3.5 h-3.5 text-indigo-500" />}
                        {exp.categorieFrais === 'MEAL' && <Utensils className="w-3.5 h-3.5 text-amber-500" />}
                        {exp.categorieFrais === 'TRANSPORT' && <Car className="w-3.5 h-3.5 text-blue-500" />}
                        {exp.categorieFrais === 'TOLL' && <CreditCard className="w-3.5 h-3.5 text-emerald-500" />}
                        {exp.categorieFrais === 'OTHER' && <Receipt className="w-3.5 h-3.5 text-slate-500" />}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">{exp.montant} € • {exp.ville}</div>
                        <div className="text-slate-400 text-[11px]">{exp.description || exp.categorieFrais}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveExpense(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Sous-formulaire d'ajout rapide de frais */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-600 block">Ajouter une dépense</span>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500 font-medium">Catégorie</label>
                  <select
                    value={newExpense.categorieFrais}
                    onChange={(e) => setNewExpense({ ...newExpense, categorieFrais: e.target.value })}
                    className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MEAL">Repas</option>
                    <option value="ACCOMMODATION">Hébergement</option>
                    <option value="TRANSPORT">Transport / Carburant</option>
                    <option value="TOLL">Péage</option>
                    <option value="OTHER">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-slate-500 font-medium">Montant (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newExpense.montant}
                    onChange={(e) => setNewExpense({ ...newExpense, montant: e.target.value })}
                    className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500 font-medium">Ville</label>
                  <input
                    type="text"
                    value={newExpense.ville}
                    onChange={(e) => setNewExpense({ ...newExpense, ville: e.target.value })}
                    className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 font-medium">Motif / Détail</label>
                  <input
                    type="text"
                    placeholder="Ex: Hôtel Ibis, Déjeuner client"
                    value={newExpense.description}
                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                    className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddExpense}
                className="w-full py-2 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 flex items-center justify-center gap-1.5 transition active:scale-98 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter ce frais</span>
              </button>
            </div>
          </div>

          {/* Boutons d'action sticky mobile */}
          <div className="pt-2 sticky bottom-0 bg-white pb-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Enregistrement...' : 'Enregistrer le Rapport et les Frais'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}

