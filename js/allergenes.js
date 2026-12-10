// Bloc « Allergènes » de la fiche produit.

import { echapper } from './format.js';

/**
 * Renvoie le HTML du bloc allergènes. Information absente : mention dédiée ;
 * liste vide : rien à afficher.
 */
export function blocAllergenes(produit) {
  if (produit.allergenes === null || produit.allergenes === undefined) {
    return `
    <section class="allergenes" aria-labelledby="titre-allergenes">
      <h2 id="titre-allergenes">Allergènes</h2>
      <p class="allergenes-absents">Allergènes : information non disponible.</p>
    </section>`;
  }
  const liste = produit.allergenes;
  if (liste.length === 0) return '';

  const pastilles = liste.map((a) => `<li>${echapper(a)}</li>`).join('');
  return `
    <section class="allergenes" aria-labelledby="titre-allergenes">
      <h2 id="titre-allergenes">Allergènes</h2>
      <ul class="allergenes-liste">${pastilles}</ul>
    </section>`;
}
