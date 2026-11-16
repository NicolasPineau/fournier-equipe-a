// Petit utilitaire autour de localStorage.
// Les clés sont préfixées par l'équipe et l'environnement : plusieurs copies
// du site peuvent être servies depuis la même origine (GitHub Pages).

import { EQUIPE, ENV } from './config.js';

const PREFIXE = `mf:${EQUIPE}:${ENV}:`;

export function lire(cle, valeurParDefaut = null) {
  try {
    const brut = window.localStorage.getItem(PREFIXE + cle);
    return brut === null ? valeurParDefaut : JSON.parse(brut);
  } catch {
    return valeurParDefaut;
  }
}

export function ecrire(cle, valeur) {
  try {
    window.localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
  } catch {
    // Stockage indisponible (navigation privée stricte) : on continue sans.
  }
}

export function effacer(cle) {
  try {
    window.localStorage.removeItem(PREFIXE + cle);
  } catch {
    // idem
  }
}
