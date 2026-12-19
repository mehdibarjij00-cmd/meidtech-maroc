import React, { useState } from 'react';
import { User, Lock, ArrowRight, Building2, AlertCircle, WifiOff } from 'lucide-react';
import { apiCall } from '../../config/api.js';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const login = async (loginEmail, loginPassword) => {
    setError('');
    setIsLoading(true);

    try {
      const data = await apiCall('/auth/login', 'POST', { email: loginEmail.trim(), password: loginPassword });
      setIsLoading(false);
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      setIsLoading(false);
      setError(err.message || 'Email ou mot de passe incorrect.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    login(email, password);
  };

  // Comptes de démonstration publics (données fictives, séparées des vraies données)
  const DEMO_PASSWORD = 'demo1234';
  const loginDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    login(demoEmail, DEMO_PASSWORD);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans text-slate-800">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">

        {/* Logo & Titre */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto text-white shadow-lg shadow-blue-600/30">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">MediTech Dispatch</h1>
          <p className="text-xs text-slate-500 font-medium">Portail d'accès Hôpitaux &amp; Techniciens</p>
        </div>

        {/* Message d'erreur */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold flex items-start gap-2">
            {error.includes('serveur') ? (
              <WifiOff className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            )}
            <span>{error}</span>
          </div>
        )}

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">Adresse Email</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="nom.prenom@meditech.ma"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-400 font-medium text-slate-800 text-xs outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1.5">Mot de Passe</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                required
                type="password"
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-400 font-medium text-slate-800 text-xs outline-none transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition text-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                <span>Connexion en cours...</span>
              </>
            ) : (
              <>
                <span>Se Connecter</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Accès démo pour les visiteurs */}
        <div className="space-y-2">
          <p className="text-center text-[11px] font-bold text-slate-500">Découvrir l'application avec un compte démo</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={isLoading} onClick={() => loginDemo('admin@demo.ma')}
              className="py-2.5 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition disabled:opacity-60">
              Démo administrateur
            </button>
            <button type="button" disabled={isLoading} onClick={() => loginDemo('technicien@demo.ma')}
              className="py-2.5 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl text-xs transition disabled:opacity-60">
              Démo technicien
            </button>
          </div>
        </div>

        {/* Pied de page */}
        <div className="pt-2 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Identifiants fournis par l'administrateur.<br />
            <span className="text-slate-300">MediTech Dispatch Maroc — Système sécurisé</span>
          </p>
        </div>

      </div>
    </div>
  );
}
