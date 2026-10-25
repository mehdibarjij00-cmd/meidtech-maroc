import React, { useState } from 'react';
import { UserPlus, Key, Trash2, Phone, Mail, User, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function AdminTechnicians({ techniciens, onUpdateTechniciens }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPasswordTech, setEditingPasswordTech] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState({
    nom: '',
    email: '',
    password: '',
    telephone: ''
  });

  // Création d'un technicien
  const handleCreate = (e) => {
    e.preventDefault();
    if (!formData.nom || !formData.email || !formData.password) return;

    const newTech = {
      id: Date.now(),
      nom: formData.nom.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      telephone: formData.telephone || 'Non renseigné',
      role: 'technicien'
    };

    const updated = [...techniciens, newTech];
    onUpdateTechniciens(updated);

    // Persistance pour la connexion immédiate dans le Login
    const savedCustom = JSON.parse(localStorage.getItem('meditech_custom_users') || '[]');
    localStorage.setItem('meditech_custom_users', JSON.stringify([...savedCustom, newTech]));

    setNotification(`Compte technicien créé avec succès pour ${newTech.nom}. Il peut maintenant se connecter avec ${newTech.email}.`);
    setTimeout(() => setNotification(null), 4000);

    setFormData({ nom: '', email: '', password: '', telephone: '' });
    setShowAddModal(false);
  };

  // Suppression
  const handleDelete = (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce compte technicien ?')) return;
    const updated = techniciens.filter(t => t.id !== id);
    onUpdateTechniciens(updated);

    const savedCustom = JSON.parse(localStorage.getItem('meditech_custom_users') || '[]');
    localStorage.setItem('meditech_custom_users', JSON.stringify(savedCustom.filter(u => u.id !== id)));
  };

  // Modification mot de passe
  const handleSavePassword = (e) => {
    e.preventDefault();
    if (!newPassword.trim()) return;

    const updated = techniciens.map(t => t.id === editingPasswordTech.id ? { ...t, password: newPassword } : t);
    onUpdateTechniciens(updated);

    const savedCustom = JSON.parse(localStorage.getItem('meditech_custom_users') || '[]');
    localStorage.setItem('meditech_custom_users', JSON.stringify(savedCustom.map(u => u.id === editingPasswordTech.id ? { ...u, password: newPassword } : u)));

    setNotification(`Mot de passe modifié avec succès pour ${editingPasswordTech.nom}.`);
    setTimeout(() => setNotification(null), 3000);
    setEditingPasswordTech(null);
    setNewPassword('');
  };

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full mb-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Administration des Utilisateurs
          </span>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Comptes Techniciens Informatiques & Médicaux
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Créez des accès nominatifs pour chaque technicien, attribuez leurs mots de passe et gérez leur statut.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl shadow-md flex items-center gap-2 transition active:scale-95 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nouveau Compte Technicien</span>
        </button>
      </div>

      {notification && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Grille des Comptes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {techniciens.map((tech) => (
          <div key={tech.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  Technicien Maroc
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">{tech.nom}</h3>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setEditingPasswordTech(tech)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                  title="Modifier le mot de passe"
                >
                  <Key className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(tech.id)}
                  className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition"
                  title="Supprimer ce compte"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{tech.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{tech.telephone}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modale Nouveau Technicien */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-base font-black text-slate-900">Créer un Nouveau Technicien</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 font-bold">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom complet du technicien *</label>
                <input
                  required
                  type="text"
                  placeholder="Ex: Youssef El Amrani"
                  value={formData.nom}
                  onChange={e => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Email professionnel *</label>
                <input
                  required
                  type="email"
                  placeholder="youssef.elamrani@meditech.ma"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Mot de passe de connexion initial *</label>
                <input
                  required
                  type="text"
                  placeholder="Définir le mot de passe"
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Téléphone mobile (Maroc)</label>
                <input
                  type="tel"
                  placeholder="+212 6..."
                  value={formData.telephone}
                  onChange={e => setFormData({ ...formData, telephone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-100 rounded-xl font-bold">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold shadow-md">
                  Créer le Compte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Changement de mot de passe */}
      {editingPasswordTech && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-base font-black text-slate-900">Mot de Passe : {editingPasswordTech.nom}</h3>
              <button onClick={() => setEditingPasswordTech(null)} className="text-slate-400 font-bold">✕</button>
            </div>

            <form onSubmit={handleSavePassword} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nouveau mot de passe *</label>
                <input
                  required
                  type="text"
                  placeholder="Saisissez le nouveau mot de passe"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditingPasswordTech(null)} className="px-4 py-2 bg-slate-100 rounded-xl font-bold">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold shadow-md">
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

