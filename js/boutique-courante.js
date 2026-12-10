// Boutique choisie par le client, conservée d'une visite à l'autre.

import { lire, ecrire } from './stockage.js';
import { panierAilleurs, viderPanier } from './panier.js';

export function boutiqueCourante() {
  return lire('boutique');
}

/**
 * Le panier est rattaché à une boutique : en changer vide le panier, après
 * confirmation du client. Renvoie faux si le client renonce.
 */
export function confirmerChangement(idBoutique) {
  if (!panierAilleurs(idBoutique)) return true;
  if (!window.confirm('Votre panier sera vidé. Continuer ?')) return false;
  viderPanier();
  return true;
}

export function choisirBoutique(b) {
  if (boutiqueCourante()?.id !== b.id) window.gtag?.('event', 'select_store', { store_id: b.id });
  ecrire('boutique', { id: b.id, nom: b.nom, monde: b.monde, ville: b.ville });
}
