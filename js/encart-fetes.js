// Encart « Réservez votre bûche dès maintenant », affiché sur l'accueil et
// la carte à partir de l'ouverture des précommandes de fêtes au public.

import { horlogeJeu } from './api.js';
import { boutiqueCourante } from './boutique-courante.js';

const OUVERTURE_PRECOMMANDES = Date.parse('2187-12-22T08:00:00Z');

export async function afficherEncartFetes(conteneur) {
  if (!conteneur) return;
  try {
    const { tgs } = await horlogeJeu();
    if (Date.parse(tgs) < OUVERTURE_PRECOMMANDES) return;
  } catch {
    return;
  }
  const b = boutiqueCourante();
  const lien = b ? `boutique.html?id=${encodeURIComponent(b.id)}` : 'boutiques.html';
  conteneur.innerHTML = `
    <div class="container">
      <div class="encart-fetes">
        <p><strong>Réservez votre bûche dès maintenant</strong></p>
        <p>Précommandez vos produits de fêtes jusqu'à 7 jours à l'avance, pour un retrait jusqu'au 24 décembre.</p>
        <a class="btn btn-berry btn-sm" href="${lien}">Je réserve ma bûche</a>
      </div>
    </div>`;
}
