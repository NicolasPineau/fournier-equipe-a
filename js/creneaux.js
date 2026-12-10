// Créneaux de retrait d'une boutique.
//
// Toutes les 30 minutes, uniquement pendant les heures d'ouverture de la
// boutique, dans son heure locale. Aucun créneau les jours de fermeture
// (fermeture hebdomadaire ou exceptionnelle), ni à moins de 2 heures.

import { referentiel, ajouterJours, jourSemaine } from './heure-boutique.js';

const PAS_MINUTES = 30;
const DELAI_MINIMUM_MS = 2 * 60 * 60 * 1000;

function enMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Jours de retrait proposés, avec leurs créneaux.
 * `nombreJours` : 2 pour une commande ordinaire (aujourd'hui et demain).
 * `dernierJour` : date limite incluse (« AAAA-MM-JJ »), facultative.
 * Renvoie [{ date, creneaux: [{ minutes, retrait }] }] ; seuls les jours qui
 * ont au moins un créneau sont gardés.
 */
export function joursDeRetrait(boutique, horloge, { nombreJours = 2, dernierJour = null } = {}) {
  const ref = referentiel(boutique, horloge);
  const aujourdhui = ref.versLocal(ref.maintenant).date;
  const fermetures = new Set(boutique.fermetures ?? []);
  const jours = [];

  for (let i = 0; i < nombreJours; i++) {
    const date = ajouterJours(aujourdhui, i);
    if (dernierJour && date > dernierJour) break;
    const plage = boutique.horaires?.[jourSemaine(date)];
    if (!plage || fermetures.has(date)) continue;

    const creneaux = [];
    for (let m = enMinutes(plage[0]); m < enMinutes(plage[1]); m += PAS_MINUTES) {
      const instant = ref.versTgs(date, m);
      if (instant - ref.maintenant < DELAI_MINIMUM_MS) continue;
      creneaux.push({ minutes: m, retrait: new Date(instant).toISOString().replace(/\.\d{3}Z$/, 'Z') });
    }
    if (creneaux.length) jours.push({ date, creneaux });
  }
  return { aujourdhui, jours };
}
