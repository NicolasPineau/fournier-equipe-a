// Carte « produit » utilisée sur l'accueil et sur la carte d'une boutique.

import { echapper, prix, CATEGORIES } from './format.js';

export function photoProduit(p) {
  return `img/produits/${encodeURIComponent(p.id)}.jpg`;
}

/** Visuel générique affiché quand la photo d'un produit n'est pas disponible. */
export const PHOTO_A_VENIR = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#f3e7d3"/>'
  + '<text x="320" y="250" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#8a5a2b">Photo à venir</text></svg>',
)}`;

/** Attribut onerror qui remplace une photo manquante par le visuel générique. */
export const SECOURS_PHOTO = `onerror="this.onerror=null;this.src='${PHOTO_A_VENIR}'"`;

export function lienProduit(p, idBoutique) {
  const params = new URLSearchParams({ id: p.id });
  if (idBoutique) params.set('boutique', idBoutique);
  return `produit.html?${params}`;
}

export function carteProduit(p, { idBoutique, delai = 0 } = {}) {
  const lien = lienProduit(p, idBoutique);
  return `
    <article class="product-card reveal${delai ? ` d${delai}` : ''}">
      <div class="pc-media">
        <a href="${lien}" tabindex="-1" aria-hidden="true">
          <img src="${photoProduit(p)}" width="640" height="480" loading="lazy" alt="" ${SECOURS_PHOTO}>
        </a>
        ${p.nouveau ? '<span class="pc-badge">Nouveau</span>' : ''}
      </div>
      <div class="pc-body">
        <span class="pc-cat">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
        <h3><a href="${lien}">${echapper(p.nom)}</a></h3>
        <p class="pc-desc">${echapper(p.description)}</p>
        <div class="pc-foot">
          <span class="pc-price">${prix(p.prix)}</span>
          <a class="add-btn" href="${lien}">Voir le produit</a>
        </div>
      </div>
    </article>`;
}
