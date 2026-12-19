/**
 * Configuration centralisée de l'API MediTech
 *
 * Le serveur gratuit (Render) s'endort après 15 minutes sans visite et met
 * environ une minute à se réveiller. Les appels ci-dessous patientent et
 * réessaient pendant ce temps, et préviennent le site pour afficher un message.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : 'https://meidtech-maroc.onrender.com');

const WAKE_TIMEOUT_MS = 90000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

// Le serveur répond 502/503/504 ou ne répond pas pendant son réveil
const isWaking = (res) => !res || [502, 503, 504].includes(res.status);

async function request(endpoint, options) {
  const started = Date.now();
  let attempt = 0;
  for (;;) {
    let res = null;
    try {
      res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    } catch {
      res = null; // réseau coupé ou serveur endormi
    }
    if (!isWaking(res)) {
      emit('meditech:server', 'ok');
      return res;
    }
    if (Date.now() - started > WAKE_TIMEOUT_MS) {
      emit('meditech:server', 'down');
      throw new Error('Le serveur ne répond pas. Vérifiez votre connexion internet et réessayez.');
    }
    emit('meditech:server', 'waking');
    attempt++;
    await sleep(Math.min(2000 * attempt, 8000));
  }
}

async function handle(res) {
  let data = {};
  try { data = await res.json(); } catch { /* réponse vide */ }
  if (res.status === 401 || (res.status === 403 && /session|jeton/i.test(data.error || ''))) {
    emit('meditech:session-expired');
  }
  if (!res.ok) throw new Error(data.error || `Erreur API ${res.status}`);
  return data;
}

const authHeaders = (token) => {
  const saved = token || localStorage.getItem('meditech_token');
  return saved ? { Authorization: `Bearer ${saved}` } : {};
};

/** Réveille le serveur dès l'ouverture du site, sans attendre une action. */
export const wakeServer = () => request('/health', { method: 'GET' }).catch(() => {});

/** Appel API JSON avec JWT automatique */
export async function apiCall(endpoint, method = 'GET', body = null, token = null) {
  const config = { method, headers: { 'Content-Type': 'application/json', ...authHeaders(token) } };
  if (body && method !== 'GET') config.body = JSON.stringify(body);
  return handle(await request(`/api${endpoint}`, config));
}

/** Envoi de fichier (multipart/form-data) avec JWT */
export async function apiUpload(endpoint, formData, token = null) {
  return handle(await request(`/api${endpoint}`, { method: 'POST', headers: authHeaders(token), body: formData }));
}
