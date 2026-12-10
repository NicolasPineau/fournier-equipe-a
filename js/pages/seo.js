// Pages de référencement : monde, ville, boutique, produit en boutique,
// produit par monde et par ville, produit du catalogue.

import { installerCadre, blocErreur } from '../cadre.js';
import { mondes, boutiques, boutique as chargerBoutique, produits, produit as chargerProduit, rechercherBoutiques } from '../api.js';
import { echapper, prix, CATEGORIES, JOURS } from '../format.js';
import { listeHoraires } from '../horaires.js';
import { photoProduit, SECOURS_PHOTO } from '../carte-produit.js';
import { photoBoutique } from '../photo-boutique.js';
import { analyser, adresse, slug, decrire, donneesStructurees } from '../seo.js';

installerCadre('');

const zone = document.getElementById('seo');
const BASE = window.BASE_SITE || '/';
const RACINE = window.location.origin + BASE;
const chemin = window.location.pathname.slice(BASE.length - 1);
const page = analyser(chemin);

const JOURS_SCHEMA = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// --- Données --------------------------------------------------------------

let cacheMondes;
async function listeMondes() {
  cacheMondes ??= await mondes();
  return cacheMondes;
}

async function boutiquesDuMonde(monde) {
  const premiere = await boutiques({ monde, page: 1 });
  const suivantes = await Promise.all(
    Array.from({ length: Math.max(0, premiere.pages - 1) }, (_, i) => boutiques({ monde, page: i + 2 })),
  );
  return [premiere, ...suivantes].flatMap((r) => r.boutiques);
}

function nomMonde(liste, id) {
  return liste.find((m) => m.id === id)?.nom ?? id;
}

// --- Blocs communs ----------------------------------------------------------

function filAriane(etapes) {
  const html = etapes.map(([texte, lien], i) => (lien && i < etapes.length - 1
    ? `<a href="${lien}">${echapper(texte)}</a>`
    : `<span>${echapper(texte)}</span>`)).join('<span class="sep">/</span>');
  return {
    html: `<nav class="breadcrumb-crumb d-flex" aria-label="Fil d'Ariane">${html}</nav>`,
    donnees: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: etapes.map(([texte, lien], i) => ({
        '@type': 'ListItem', position: i + 1, name: texte, ...(lien ? { item: RACINE + lien } : {}),
      })),
    },
  };
}

function donneesBoulangerie(b, monde) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: `Maison Fournier ${b.nom}`,
    url: RACINE + adresse.boutique(b),
    image: RACINE + photoBoutique(b),
    address: { '@type': 'PostalAddress', streetAddress: b.adresse, addressLocality: b.ville, addressRegion: monde },
    openingHoursSpecification: JOURS.flatMap((j, i) => {
      const plage = b.horaires?.[j];
      return plage ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: JOURS_SCHEMA[i], opens: plage[0], closes: plage[1] }] : [];
    }),
    specialOpeningHoursSpecification: (b.fermetures ?? []).map((d) => ({
      '@type': 'OpeningHoursSpecification', validFrom: d, validThrough: d, opens: '00:00', closes: '00:00',
    })),
  };
}

function donneesProduit(p, disponible = true) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nom,
    description: p.description,
    image: RACINE + photoProduit(p),
    category: CATEGORIES[p.categorie] ?? p.categorie,
    brand: { '@type': 'Brand', name: 'Maison Fournier' },
    offers: {
      '@type': 'Offer', price: Number(p.prix).toFixed(2), priceCurrency: 'XCR',
      availability: disponible ? 'https://schema.org/InStoreOnly' : 'https://schema.org/OutOfStock',
    },
  };
}

/** Boutiques à proximité : recherche de boutiques sur la ville. */
async function blocProximite(b) {
  try {
    const resultats = (await rechercherBoutiques(b.ville)).filter((x) => x.id !== b.id).slice(0, 4);
    if (!resultats.length) return '';
    return `
      <section class="etape">
        <h2>Boutiques à proximité</h2>
        <ul class="liens-seo">${resultats.map((x) => `<li><a href="${adresse.boutique(x)}">${echapper(x.nom)}</a> — ${echapper(x.adresse)}, ${echapper(x.ville)}</li>`).join('')}</ul>
      </section>`;
  } catch {
    return '';
  }
}

function listeLiens(elements) {
  return `<ul class="liens-seo">${elements.map(([texte, lien]) => `<li><a href="${lien}">${echapper(texte)}</a></li>`).join('')}</ul>`;
}

function ficheProduit(p, { commande = '', disponible = true } = {}) {
  return `
    <div class="fiche">
      <div class="fiche-media"><img src="${photoProduit(p)}" width="900" height="675" alt="${echapper(p.nom)}" ${SECOURS_PHOTO}></div>
      <div class="fiche-infos">
        <span class="eyebrow">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
        <h1>${echapper(p.nom)}</h1>
        <p class="fiche-desc">${echapper(p.description)}</p>
        <p class="fiche-prix">${prix(p.prix)}</p>
        ${disponible ? '' : '<p class="aide">Temporairement indisponible dans cette boutique.</p>'}
        ${commande}
      </div>
    </div>`;
}

// --- Pages ----------------------------------------------------------------

async function pageMonde() {
  const liste = await listeMondes();
  const nom = nomMonde(liste, page.monde);
  const villes = [...new Set((await boutiquesDuMonde(page.monde)).map((b) => b.ville))].sort((a, b) => a.localeCompare(b, 'fr'));
  const catalogue = await produits();
  const fil = filAriane([['Accueil', 'index.html'], [nom]]);
  decrire(`Boulangeries Maison Fournier sur ${nom}`, `Toutes les boulangeries Maison Fournier sur ${nom} : ${villes.length} villes, horaires et carte. Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees]);
  zone.innerHTML = `${fil.html}
    <h1>Maison Fournier sur <em>${echapper(nom)}</em></h1>
    <section class="etape"><h2>Nos villes</h2>${listeLiens(villes.map((v) => [v, adresse.ville(page.monde, v)]))}</section>
    <section class="etape"><h2>Nos produits sur ${echapper(nom)}</h2>${listeLiens(catalogue.map((p) => [p.nom, adresse.produitMonde(page.monde, p.id)]))}</section>`;
}

async function boutiquesDeLaVille() {
  const toutes = await boutiquesDuMonde(page.monde);
  return toutes.filter((b) => slug(b.ville) === page.ville);
}

async function pageVille() {
  const [liste, dansVille, catalogue] = await Promise.all([listeMondes(), boutiquesDeLaVille(), produits()]);
  if (!dansVille.length) throw new Error('Ville inconnue.');
  const nom = nomMonde(liste, page.monde);
  const ville = dansVille[0].ville;
  const fil = filAriane([['Accueil', 'index.html'], [nom, adresse.monde(page.monde)], [ville]]);
  decrire(`Boulangerie à ${ville} — Maison Fournier`, `Boulangeries Maison Fournier à ${ville} (${nom}) : adresses, horaires et carte. Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees]);
  zone.innerHTML = `${fil.html}
    <h1>Boulangeries à <em>${echapper(ville)}</em></h1>
    <section class="etape"><h2>Nos boutiques</h2>${listeLiens(dansVille.map((b) => [`${b.nom} — ${b.adresse}`, adresse.boutique(b)]))}</section>
    <section class="etape"><h2>Nos produits à ${echapper(ville)}</h2>${listeLiens(catalogue.map((p) => [p.nom, adresse.produitVille(page.monde, ville, p.id)]))}</section>`;
}

async function pageBoutique() {
  const [liste, b, catalogue] = await Promise.all([listeMondes(), chargerBoutique(page.boutique), produits()]);
  const nom = nomMonde(liste, b.monde);
  const fil = filAriane([['Accueil', 'index.html'], [nom, adresse.monde(b.monde)], [b.ville, adresse.ville(b.monde, b.ville)], [b.nom]]);
  decrire(`Boulangerie ${b.nom} — Maison Fournier`, `Maison Fournier ${b.nom}, ${b.adresse}, ${b.ville} : horaires d'ouverture et carte. Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees, donneesBoulangerie(b, nom)]);
  zone.innerHTML = `${fil.html}
    <div class="shop-head">
      <div>
        <span class="eyebrow">${echapper(nom)} · ${echapper(b.ville)}</span>
        <h1>${echapper(b.nom)}</h1>
        <p class="loc-addr">${echapper(b.adresse)}, ${echapper(b.ville)}</p>
        <img class="shop-head-photo" src="${photoBoutique(b)}" width="720" height="450" alt="La boutique ${echapper(b.nom)}">
        <p><a class="btn btn-berry" href="boutique.html?id=${encodeURIComponent(b.id)}">Voir la carte et commander</a></p>
      </div>
      <aside class="shop-hours"><h2>Horaires d'ouverture</h2>${listeHoraires(b)}</aside>
    </div>
    <section class="etape"><h2>Nos produits</h2>${listeLiens(catalogue.map((p) => [p.nom, adresse.produitEnBoutique(b, p.id)]))}</section>
    <div id="proximite"></div>`;
  document.getElementById('proximite').innerHTML = await blocProximite(b);
}

async function pageProduitEnBoutique() {
  const [liste, b, p] = await Promise.all([listeMondes(), chargerBoutique(page.boutique), chargerProduit(page.produit)]);
  const carte = await produits(b.id);
  const disponible = carte.some((x) => x.id === p.id);
  const nom = nomMonde(liste, b.monde);
  const fil = filAriane([['Accueil', 'index.html'], [nom, adresse.monde(b.monde)], [b.ville, adresse.ville(b.monde, b.ville)],
    [b.nom, adresse.boutique(b)], [p.nom]]);
  decrire(`${p.nom} à ${b.ville} — Maison Fournier ${b.nom}`,
    `${p.nom} à ${b.ville}, Maison Fournier ${b.nom} : ${p.description} ${prix(p.prix)}. Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees, donneesProduit(p, disponible), donneesBoulangerie(b, nom)]);
  const commande = disponible
    ? `<p><a class="btn btn-berry" href="produit.html?id=${encodeURIComponent(p.id)}&boutique=${encodeURIComponent(b.id)}">Commander</a></p>`
    : '';
  zone.innerHTML = `${fil.html}${ficheProduit(p, { commande, disponible })}
    <section class="etape">
      <h2>${echapper(b.nom)}</h2>
      <p class="loc-addr">${echapper(b.adresse)}, ${echapper(b.ville)} (${echapper(nom)})</p>
      ${listeHoraires(b)}
    </section>
    <div id="proximite"></div>`;
  document.getElementById('proximite').innerHTML = await blocProximite(b);
}

async function pageProduitMonde() {
  const [liste, p, dansMonde] = await Promise.all([listeMondes(), chargerProduit(page.produit), boutiquesDuMonde(page.monde)]);
  const nom = nomMonde(liste, page.monde);
  const villes = [...new Set(dansMonde.map((b) => b.ville))].sort((a, b) => a.localeCompare(b, 'fr'));
  const fil = filAriane([['Accueil', 'index.html'], [nom, adresse.monde(page.monde)], [p.nom]]);
  decrire(`${p.nom} sur ${nom} — Maison Fournier`, `${p.nom} dans les boulangeries Maison Fournier sur ${nom} : ${p.description} Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees, donneesProduit(p)]);
  zone.innerHTML = `${fil.html}${ficheProduit(p)}
    <section class="etape"><h2>Où le trouver sur ${echapper(nom)}</h2>${listeLiens(villes.map((v) => [`${p.nom} à ${v}`, adresse.produitVille(page.monde, v, p.id)]))}</section>`;
}

async function pageProduitVille() {
  const [liste, p, dansVille] = await Promise.all([listeMondes(), chargerProduit(page.produit), boutiquesDeLaVille()]);
  if (!dansVille.length) throw new Error('Ville inconnue.');
  const nom = nomMonde(liste, page.monde);
  const ville = dansVille[0].ville;
  const fil = filAriane([['Accueil', 'index.html'], [nom, adresse.monde(page.monde)], [ville, adresse.ville(page.monde, ville)], [p.nom]]);
  decrire(`${p.nom} à ${ville} — Maison Fournier`, `${p.nom} dans les boulangeries Maison Fournier à ${ville} : ${p.description} Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees, donneesProduit(p)]);
  zone.innerHTML = `${fil.html}${ficheProduit(p)}
    <section class="etape"><h2>Dans nos boutiques à ${echapper(ville)}</h2>${listeLiens(dansVille.map((b) => [b.nom, adresse.produitEnBoutique(b, p.id)]))}</section>`;
}

async function pageProduit() {
  const p = await chargerProduit(page.produit);
  const liste = await listeMondes();
  const fil = filAriane([['Accueil', 'index.html'], ['Nos produits'], [p.nom]]);
  decrire(`${p.nom} — Maison Fournier`, `${p.nom} de Maison Fournier : ${p.description} ${prix(p.prix)}. Commandez en ligne, retrait en boutique.`);
  donneesStructurees([fil.donnees, donneesProduit(p)]);
  zone.innerHTML = `${fil.html}${ficheProduit(p, { commande: `<p><a class="btn btn-berry" href="produit.html?id=${encodeURIComponent(p.id)}">Commander</a></p>` })}
    <section class="etape"><h2>Dans chaque monde</h2>${listeLiens(liste.map((m) => [`${p.nom} sur ${m.nom}`, adresse.produitMonde(m.id, p.id)]))}</section>`;
}

const PAGES = {
  monde: pageMonde, ville: pageVille, boutique: pageBoutique, produitEnBoutique: pageProduitEnBoutique,
  produitMonde: pageProduitMonde, produitVille: pageProduitVille, produit: pageProduit,
};

async function demarrer() {
  const afficher = PAGES[page.type];
  if (!afficher) {
    decrire('Page introuvable — Maison Fournier', 'Cette page n\'existe pas.');
    zone.innerHTML = '<h1>Page introuvable</h1><p><a href="index.html">Retour à l\'accueil</a></p>';
    return;
  }
  try {
    await afficher();
  } catch (erreur) {
    zone.innerHTML = blocErreur(erreur, 'Cette page n\'a pas pu être chargée.');
  }
}

demarrer();
