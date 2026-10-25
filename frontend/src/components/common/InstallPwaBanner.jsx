import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X, Share2, PlusSquare, Check } from 'lucide-react';

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);

  useEffect(() => {
    // Vérifier si l'application est déjà installée en mode Standalone
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsInstalled(true);
      return;
    }

    const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    setIsIosDevice(isIos);

    // Écouter l'événement d'installation natif d'Android/Chrome
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Détecter si on est sur mobile pour afficher la bannière
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      setShowBanner(true);
    } else {
      // Sur PC / Desktop, afficher aussi la possibilité d'installer
      setShowBanner(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowBanner(false);
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else if (isIosDevice) {
      setShowIosGuide(true);
    } else {
      setShowIosGuide(true);
    }
  };

  if (isInstalled || !showBanner) return null;

  return (
    <>
      {/* Bannière principale en haut */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-800 text-white px-3 sm:px-6 py-2 shadow-lg border-b border-blue-500/30 flex items-center justify-between text-xs animate-in slide-in-from-top duration-300">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
            <Smartphone className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <span className="font-extrabold tracking-tight block text-white text-[11px] sm:text-xs flex items-center gap-1.5">
              <span>📲 Installer MediTech</span>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] px-1.5 py-0.2 rounded font-black">
                Mobile & Hors-ligne
              </span>
            </span>
            <span className="text-[10px] text-blue-100 hidden sm:inline">
              Accès direct plein écran comme une application native pour les tournées des techniciens.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/meditech-app.apk"
            download="MediTech-Dispatch.apk"
            className="px-3.5 py-1.5 bg-white text-blue-700 hover:bg-blue-50 font-black rounded-xl flex items-center gap-1.5 shadow-md hover:shadow-lg transition active:scale-95 text-[11px]"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Installer l'APK</span>
          </a>

          <button
            onClick={() => setShowBanner(false)}
            className="p-1.5 text-blue-200 hover:text-white rounded-lg transition"
            title="Masquer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* On ne garde plus les instructions PWA puisque le lien télécharge directement l'APK Android */}
    </>
  );
}
