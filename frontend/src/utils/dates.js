// Outils de dates partagés (semaine du lundi au dimanche, format AAAA-MM-JJ)
import { API_BASE_URL } from '../config/api';

export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fromISO = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (iso, n) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

/** Lundi de la semaine qui contient la date (aujourd'hui par défaut). */
export const mondayOf = (iso = toISO(new Date())) => {
  const d = fromISO(iso);
  const offset = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - offset);
  return toISO(d);
};

export const weekDates = (mondayIso) => Array.from({ length: 7 }, (_, i) => addDays(mondayIso, i));

export const formatDayName = (iso) => {
  const str = fromISO(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const shortDate = (iso) => fromISO(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });

export const weekLabel = (iso) => {
  const monday = mondayOf(iso);
  const current = mondayOf();
  const prefix = monday === current ? 'Semaine actuelle' : monday === addDays(current, 7) ? 'Semaine suivante' : 'Semaine';
  return `${prefix} (${shortDate(monday)} - ${shortDate(addDays(monday, 6))})`;
};

/** Adresse complète d'un fichier envoyé (justificatif, PV). */
export const fileUrl = (path) => (!path ? null : /^https?:/.test(path) ? path : `${API_BASE_URL}${path}`);

/** Ajoute à une mission du serveur les champs d'affichage du site. */
export const normalizeMission = (m) => ({
  ...m,
  date: String(m.date).slice(0, 10),
  jour_nom: formatDayName(m.date),
  week: weekLabel(m.date),
  document_url: fileUrl(m.document_intervention),
  km_avant: m.km_avant ?? '',
  km_apres: m.km_apres ?? '',
  motif_echec: m.motif_echec ?? '',
  isPublished: m.publie !== false,
});
