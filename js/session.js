// Session du client connecté : jeton et compte, conservés sur l'appareil
// jusqu'à la déconnexion explicite.

import { lire, ecrire, effacer } from './stockage.js';

export function session() {
  return lire('session');
}

export function jeton() {
  return session()?.jeton ?? null;
}

export function compteConnecte() {
  return session()?.compte ?? null;
}

export function ouvrirSession({ jeton: j, compte }) {
  ecrire('session', { jeton: j, compte });
}

export function fermerSession() {
  effacer('session');
}
