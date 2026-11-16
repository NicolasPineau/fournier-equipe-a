// Boutique choisie par le client, conservée d'une visite à l'autre.

import { lire, ecrire } from './stockage.js';

export function boutiqueCourante() {
  return lire('boutique');
}

export function choisirBoutique(b) {
  ecrire('boutique', { id: b.id, nom: b.nom, monde: b.monde, ville: b.ville });
}
