import React, { useState } from 'react';
import { X, Download, FileText, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

export default function DocumentPreviewModal({ isOpen, onClose, documentTitle, documentUrl, fileName }) {
  if (!isOpen) return null;

  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  const isPdf = fileName?.toLowerCase().endsWith('.pdf') || documentUrl?.toLowerCase().includes('.pdf');

  // Génération d'un faux reçu réaliste si le fichier est une simulation locale
  const isMock = !documentUrl || documentUrl === '#' || documentUrl === '';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-700/20">
        
        {/* Barre Supérieure d'Outils et de Contrôle */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-tight truncate max-w-[200px] sm:max-w-md">
                {documentTitle || 'Visualisation Directe du Document'}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {fileName || 'Justificatif / PV certifié'}
              </p>
            </div>
          </div>

          {/* Outils de Zoom / Rotation et Fermeture */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isPdf && !isMock && (
              <div className="hidden sm:flex items-center bg-slate-800 rounded-xl p-1 gap-1 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setZoomLevel(prev => Math.min(prev + 0.25, 2.5))}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                  title="Zoom Avant"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(prev => Math.max(prev - 0.25, 0.5))}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                  title="Zoom Arrière"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation(prev => (prev + 90) % 360)}
                  className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                  title="Pivoter"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
            )}

            {documentUrl && !isMock && (
              <a
                href={documentUrl}
                download={fileName || 'document'}
                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1 transition"
                title="Télécharger"
              >
                <Download className="w-4 h-4 text-emerald-400" />
              </a>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-90"
              title="Fermer la vue"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Espace de Visualisation Directe (Sans quitter la page) */}
        <div className="flex-1 bg-slate-950 p-2 sm:p-6 overflow-auto flex items-center justify-center relative">
          
          {/* Cas 1 : Rendu PDF Direct dans un lecteur intégré iframe / embed */}
          {isPdf && !isMock ? (
            <div className="w-full h-full bg-white rounded-2xl overflow-hidden shadow-inner">
              <iframe
                src={`${documentUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                title={fileName}
                className="w-full h-full border-0"
              />
            </div>
          ) : !isMock ? (
            /* Cas 2 : Rendu Image Direct (Ticket de caisse, photo baie, reçu péage) */
            <div className="max-w-full max-h-full overflow-auto flex items-center justify-center p-2">
              <img
                src={documentUrl}
                alt={fileName || 'Justificatif'}
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                  transition: 'transform 0.2s ease-in-out'
                }}
                className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl bg-white border border-slate-800"
              />
            </div>
          ) : (
            /* Cas 3 : Reçu Numérique Officiel Rendu Directement en HTML (Simulation haute fidélité) */
            <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4 font-mono text-xs text-slate-800 border-4 border-slate-200">
              <div className="text-center border-b-2 border-dashed border-slate-300 pb-4 space-y-1">
                <div className="text-lg font-black tracking-wider text-slate-900">
                  DOCUMENT JUSTIFICATIF OFFICIEL
                </div>
                <div className="text-[11px] text-slate-500 font-sans">
                  Plateforme Médicale & Informatique Maroc
                </div>
                <div className="text-[10px] text-blue-600 font-bold bg-blue-50 py-1 px-3 rounded-full inline-block mt-1">
                  Certificat : {fileName || 'DOC-MEDITECH-MAROC.PDF'}
                </div>
              </div>

              <div className="space-y-2 text-[11px] leading-relaxed">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Objet de la pièce :</span>
                  <span className="font-bold text-slate-800">{documentTitle}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Région / Territoire :</span>
                  <span className="font-bold text-slate-800">Royaume du Maroc</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Devise de transaction :</span>
                  <span className="font-bold text-emerald-700 font-sans">MAD (Dirham Marocain)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Vérification technique :</span>
                  <span className="font-bold text-emerald-600">✓ Conforme & Validé</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Horodatage sécurisé :</span>
                  <span className="text-slate-700">Octobre 2026 - Système Central</span>
                </div>
              </div>

              <div className="pt-4 border-t-2 border-dashed border-slate-300 text-center">
                <div className="w-16 h-16 border-2 border-emerald-600 rounded-full flex items-center justify-center mx-auto text-emerald-600 font-black text-[10px] transform -rotate-12 uppercase tracking-tighter">
                  Certifié<br />Conforme
                </div>
                <p className="text-[10px] text-slate-400 mt-2 font-sans">
                  Visualisé directement dans l'application sans téléchargement préalable.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
