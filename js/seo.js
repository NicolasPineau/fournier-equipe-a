// Adresses lisibles des pages de référencement et outils communs.
//
//   /{monde}/                                  page monde
//   /{monde}/{ville}/                          page ville
//   /{monde}/{ville}/{boutique}/               page boutique
//   /{monde}/{ville}/{boutique}/{produit}/     page produit en boutique
//   /{monde}/produits/{produit}/               page produit dans un monde
//   /{monde}/{ville}/produits/{produit}/       page produit dans une ville
//   /produits/{produit}/                       page produit (catalogue)

/** « Olympus Mons » → « olympus-mons » (minuscules, sans accents, tirets). */
export function slug(texte) {
  return String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export const adresse = {
  monde: (m) => `${m}/`,
  ville: (m, ville) => `${m}/${slug(ville)}/`,
  boutique: (b) => `${b.monde}/${slug(b.ville)}/${b.id}/`,
  produitEnBoutique: (b, p) => `${b.monde}/${slug(b.ville)}/${b.id}/${p}/`,
  produitMonde: (m, p) => `${m}/produits/${p}/`,
  produitVille: (m, ville, p) => `${m}/${slug(ville)}/produits/${p}/`,
  produit: (p) => `produits/${p}/`,
};

/** Analyse un chemin relatif à la racine du site. */
export function analyser(chemin) {
  const s = chemin.split('/').filter(Boolean);
  if (s[0] === 'produits' && s.length === 2) return { type: 'produit', produit: s[1] };
  if (s.length === 1) return { type: 'monde', monde: s[0] };
  if (s.length === 3 && s[1] === 'produits') return { type: 'produitMonde', monde: s[0], produit: s[2] };
  if (s.length === 2) return { type: 'ville', monde: s[0], ville: s[1] };
  if (s.length === 4 && s[2] === 'produits') return { type: 'produitVille', monde: s[0], ville: s[1], produit: s[3] };
  if (s.length === 3) return { type: 'boutique', monde: s[0], ville: s[1], boutique: s[2] };
  if (s.length === 4) return { type: 'produitEnBoutique', monde: s[0], ville: s[1], boutique: s[2], produit: s[3] };
  return { type: 'inconnu' };
}

/** Titre (60 caractères au plus) et description (155 au plus). */
export function decrire(titre, description) {
  document.title = titre.length > 60 ? `${titre.slice(0, 59)}…` : titre;
  const d = description.length > 155 ? `${description.slice(0, 154)}…` : description;
  document.querySelector('meta[name="description"]')?.setAttribute('content', d);
}

/** Ajoute (ou remplace) les données structurées de la page. */
export function donneesStructurees(objets) {
  document.querySelectorAll('script[data-seo]').forEach((s) => s.remove());
  for (const o of objets) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.dataset.seo = '';
    s.textContent = JSON.stringify(o);
    document.head.appendChild(s);
  }
}
