import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { apiCall } from '../../config/api';

// Fenêtre « Changer mon mot de passe » (admin et techniciens)
export default function ChangePasswordModal({ onClose }) {
  const [ancien, setAncien] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nouveau.length < 8) return setMessage({ ok: false, text: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
    if (nouveau !== confirmation) return setMessage({ ok: false, text: 'Les deux nouveaux mots de passe ne correspondent pas.' });
    setSaving(true);
    try {
      await apiCall('/auth/mot-de-passe', 'PUT', { ancien, nouveau });
      setMessage({ ok: true, text: 'Mot de passe modifié.' });
      setAncien(''); setNouveau(''); setConfirmation('');
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-3" onClick={onClose}>
      <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-2xl text-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="font-black flex items-center gap-2"><KeyRound className="w-4 h-4 text-blue-600" /> Changer mon mot de passe</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
        </div>
        <input type="password" required autoComplete="current-password" placeholder="Mot de passe actuel" value={ancien} onChange={(e) => setAncien(e.target.value)} className={field} />
        <input type="password" required autoComplete="new-password" placeholder="Nouveau mot de passe (8 caractères minimum)" value={nouveau} onChange={(e) => setNouveau(e.target.value)} className={field} />
        <input type="password" required autoComplete="new-password" placeholder="Confirmer le nouveau mot de passe" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={field} />
        {message && (
          <p className={`text-xs font-bold ${message.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{message.text}</p>
        )}
        <button type="submit" disabled={saving} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm disabled:opacity-60">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
    </div>
  );
}
