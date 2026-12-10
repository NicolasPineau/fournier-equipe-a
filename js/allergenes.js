// Bloc « Allergènes » de la fiche produit.
//
// Trois cas, d'après le fichier produits :
// - liste renseignée : les allergènes sont affichés ;
// - liste vide : le produit ne contient aucun allergène majeur ;
// - valeur absente (null) : l'information n'est pas encore disponible.

import { echapper } from './format.js';

/** Vrai si les allergènes du produit sont renseignés (liste, même vide). */
export function allergenesRenseignes(produit) {
  return Array.isArray(produit.allergenes);
}

export function blocAllergenes(produit) {
  let contenu;
  if (!allergenesRenseignes(produit)) {
    contenu = '<p class="allergenes-absents">Allergènes : information non disponible, renseignez-vous en boutique</p>';
  } else if (produit.allergenes.length === 0) {
    contenu = '<p class="allergenes-aucun">Aucun</p>';
  } else {
    const pastilles = produit.allergenes.map((a) => `<li>${echapper(a)}</li>`).join('');
    contenu = `<ul class="allergenes-liste">${pastilles}</ul>`;
  }
  return `
    <section class="allergenes" aria-labelledby="titre-allergenes">
      <h2 id="titre-allergenes">Allergènes</h2>
      ${contenu}
    </section>`;
}
