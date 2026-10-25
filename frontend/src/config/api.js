/**
 * Configuration centralisée de l'URL de l'API MediTech
 *
 * ┌─────────────────────────────────────────────────────────┐
 * │  APK Android   ──┐                                      │
 * │                  ├──→ API Railway ──→ MySQL Railway      │
 * │  Web Vercel    ──┘   (toujours allumé, partout)         │
 * └─────────────────────────────────────────────────────────┘
 *
 * Variables d'environnement Vite (fichier .env.local) :
 *   VITE_API_URL=https://votre-backend.railway.app
 */

// URL définie au moment du build (via variable d'environnement Vite)
// En dev local → http://localhost:5000
// En prod Vercel/APK → https://meidtech-maroc.onrender.com
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : 'https://meidtech-maroc.onrender.com');

/**
 * Appel API JSON avec JWT automatique
 */
export async function apiCall(endpoint, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };

  const savedToken = token || localStorage.getItem('meditech_token');
  if (savedToken) headers['Authorization'] = `Bearer ${savedToken}`;

  const config = { method, headers };
  if (body && method !== 'GET') config.body = JSON.stringify(body);

  const response = await fetch(`${API_BASE_URL}/api${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) throw new Error(data.error || `Erreur API ${response.status}`);
  return data;
}

/**
 * Upload fichier (multipart/form-data) avec JWT
 */
export async function apiUpload(endpoint, formData, token = null) {
  const savedToken = token || localStorage.getItem('meditech_token');
  const headers = {};
  if (savedToken) headers['Authorization'] = `Bearer ${savedToken}`;

  const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
    method: 'POST',
    headers,
    body: formData
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Erreur upload');
  return data;
}
