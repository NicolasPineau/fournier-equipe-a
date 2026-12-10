// Créneaux de retrait : de 7 h à 19 h, heure locale, toutes les 30 minutes,
// aujourd'hui et demain (jusqu'à 7 jours à l'avance pour une précommande
// de fêtes). Les créneaux déjà passés ne sont pas proposés.

const PREMIER_CRENEAU = 7 * 60;
const FERMETURE = 19 * 60;
const PAS_MINUTES = 30;

function dateIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Jours de retrait et leurs créneaux, à partir de l'instant courant
 * (millisecondes). `nombreJours` : 2 pour une commande ordinaire ;
 * `dernierJour` (« AAAA-MM-JJ », facultatif) : date limite incluse.
 * Renvoie { aujourdhui, jours: [{ date, creneaux: [{ minutes, retrait }] }] }.
 */
export function joursDeRetrait(maintenantMs, { nombreJours = 2, dernierJour = null } = {}) {
  const maintenant = new Date(maintenantMs);
  const jours = [];
  for (let i = 0; i < nombreJours; i++) {
    const jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i);
    if (dernierJour && dateIso(jour) > dernierJour) break;
    const creneaux = [];
    for (let m = PREMIER_CRENEAU; m < FERMETURE; m += PAS_MINUTES) {
      const instant = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), 0, m);
      if (instant <= maintenant) continue;
      creneaux.push({ minutes: m, retrait: instant.toISOString().replace(/\.\d{3}Z$/, 'Z') });
    }
    if (creneaux.length) jours.push({ date: dateIso(jour), creneaux });
  }
  return { aujourdhui: dateIso(maintenant), jours };
}

/** « 2187-12-21 » + n jours */
export function ajouterJours(date, n) {
  const [a, m, j] = date.split('-').map(Number);
  return dateIso(new Date(a, m - 1, j + n));
}
