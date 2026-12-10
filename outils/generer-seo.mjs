// Génère les pages statiques destinées aux moteurs de recherche :
// une page par boutique (boutique/<id>.html), une page par produit
// (produit/<id>.html), le plan du site (sitemap.xml) et robots.txt.
//
// Usage : node outils/generer-seo.mjs
// Les données viennent de l'API (espace de production) ; relancer le script
// quand le référentiel des boutiques ou des produits change.

import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://maison-fournier-api.ni-pineau.workers.dev/a/prod';
const SITE = 'https://nicolaspineau.github.io/fournier-equipe-a/';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOURS_SCHEMA = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CATEGORIES = { pains: 'Pains', viennoiseries: 'Viennoiseries', patisseries: 'Pâtisseries', fetes: 'Fêtes', boissons: 'Boissons' };
const LIBELLES_HEURE = { martien: 'heure de Mars', jovien: 'heure de colonie jovienne', saturnien: 'heure de colonie saturnienne', UTC: 'heure TGS' };

async function lireJson(chemin) {
  const r = await fetch(API + chemin, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${chemin} : HTTP ${r.status}`);
  return r.json();
}

const echapper = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const prix = (v) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} ₡`;
const heure = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`; };
const jsonLd = (objet) => JSON.stringify(objet).replace(/</g, '\\u003c');

function photoBoutique(b) {
  let somme = 0;
  for (const c of b.id) somme = (somme * 31 + c.charCodeAt(0)) % 9973;
  return `img/boutiques/boutique-${(somme % 4) + 1}.jpg`;
}

function page({ titre, description, chemin, contenu, donnees }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${echapper(titre)}</title>
  <meta name="description" content="${echapper(description)}">
  <link rel="canonical" href="${SITE}${chemin}">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%A5%90%3C/text%3E%3C/svg%3E">
  <link rel="stylesheet" href="../css/vendor/bootstrap.min.css">
  <link rel="stylesheet" href="../css/style.css">
  <link rel="stylesheet" href="../css/maison.css">
  <script type="application/ld+json">${jsonLd(donnees)}</script>
</head>
<body>
  <header>
    <nav class="site-nav navbar" aria-label="Navigation principale">
      <div class="container">
        <a class="navbar-brand" href="../index.html"><span class="brand-mark" aria-hidden="true"></span> Maison Fournier</a>
        <a href="../boutiques.html">Nos boutiques</a>
      </div>
    </nav>
  </header>
  <main id="main">
    <section class="section-tight">
      <div class="container">
${contenu}
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-bottom">
        <span>&copy; 2187 Maison Fournier. Boulangeries du Système solaire depuis 2131.</span>
        <span class="footer-legal"><a href="../mentions-legales.html">Mentions légales</a> · <a href="../cgv.html">CGV</a> · <a href="../cookies.html">Cookies et stockage local</a></span>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

function pageBoutique(b, nomMonde) {
  const libelle = LIBELLES_HEURE[b.fuseau] ?? 'heure locale';
  const horaires = JOURS.map((j) => {
    const plage = b.horaires?.[j];
    return `<li><span>${j.charAt(0).toUpperCase() + j.slice(1)}</span><span>${plage ? `${heure(plage[0])} – ${heure(plage[1])}` : 'Fermé'}</span></li>`;
  }).join('');
  const contenu = `
        <span class="eyebrow">${echapper(nomMonde)} · ${echapper(b.ville)}</span>
        <h1>${echapper(b.nom)}</h1>
        <p class="loc-addr">${echapper(b.adresse)}, ${echapper(b.ville)} (${echapper(nomMonde)})</p>
        <img class="shop-head-photo" src="../${photoBoutique(b)}" width="720" height="450" alt="La boutique ${echapper(b.nom)}">
        <h2>Horaires d'ouverture</h2>
        <ul class="hours">${horaires}</ul>
        <p class="hours-note">Horaires en ${libelle}. Fermeture exceptionnelle le 25 décembre.</p>
        <p><a class="btn btn-berry" href="../boutique.html?id=${encodeURIComponent(b.id)}">Voir la carte et commander</a></p>`;
  const donnees = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: `Maison Fournier ${b.nom}`,
    url: `${SITE}boutique/${b.id}.html`,
    image: SITE + photoBoutique(b),
    address: { '@type': 'PostalAddress', streetAddress: b.adresse, addressLocality: b.ville, addressRegion: nomMonde },
    openingHoursSpecification: JOURS.flatMap((j, i) => {
      const plage = b.horaires?.[j];
      return plage ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: JOURS_SCHEMA[i], opens: plage[0], closes: plage[1] }] : [];
    }),
  };
  return page({
    titre: `${b.nom} — Boulangerie Maison Fournier à ${b.ville}`,
    description: `Boulangerie Maison Fournier ${b.nom}, ${b.adresse}, ${b.ville} (${nomMonde}) : horaires d'ouverture, carte et commande en ligne avec retrait en boutique.`,
    chemin: `boutique/${b.id}.html`,
    contenu,
    donnees,
  });
}

function pageProduit(p) {
  let allergenes;
  if (!Array.isArray(p.allergenes)) allergenes = '<p class="allergenes-absents">Allergènes : information non disponible, renseignez-vous en boutique</p>';
  else if (!p.allergenes.length) allergenes = '<p class="allergenes-aucun">Aucun</p>';
  else allergenes = `<ul class="allergenes-liste">${p.allergenes.map((a) => `<li>${echapper(a)}</li>`).join('')}</ul>`;
  const contenu = `
        <div class="fiche">
          <div class="fiche-media"><img src="../img/produits/${p.id}.jpg" width="900" height="675" alt="${echapper(p.nom)}"></div>
          <div class="fiche-infos">
            <span class="eyebrow">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
            <h1>${echapper(p.nom)}</h1>
            <p class="fiche-desc">${echapper(p.description)}</p>
            <p class="fiche-prix">${prix(p.prix)}</p>
            <p><a class="btn btn-berry" href="../produit.html?id=${encodeURIComponent(p.id)}">Commander dans ma boutique</a></p>
            <section class="allergenes"><h2>Allergènes</h2>${allergenes}</section>
          </div>
        </div>`;
  const donnees = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nom,
    description: p.description,
    category: CATEGORIES[p.categorie] ?? p.categorie,
    image: `${SITE}img/produits/${p.id}.jpg`,
    brand: { '@type': 'Brand', name: 'Maison Fournier' },
    offers: { '@type': 'Offer', price: p.prix.toFixed(2), priceCurrency: 'XCR', availability: 'https://schema.org/InStoreOnly' },
  };
  return page({
    titre: `${p.nom} — Maison Fournier`,
    description: `${p.nom} de Maison Fournier : ${p.description} ${prix(p.prix)}, à commander en ligne et à retirer en boutique.`,
    chemin: `produit/${p.id}.html`,
    contenu,
    donnees,
  });
}

async function principal() {
  const { mondes } = await lireJson('/mondes');
  const nomsMondes = Object.fromEntries(mondes.map((m) => [m.id, m.nom]));

  const boutiques = [];
  for (let page = 1; ; page++) {
    const r = await lireJson(`/boutiques?page=${page}`);
    boutiques.push(...r.boutiques);
    if (page >= r.pages) break;
  }
  const { produits } = await lireJson('/produits');

  await rm(join(RACINE, 'boutique'), { recursive: true, force: true });
  await rm(join(RACINE, 'produit'), { recursive: true, force: true });
  await mkdir(join(RACINE, 'boutique'), { recursive: true });
  await mkdir(join(RACINE, 'produit'), { recursive: true });

  for (const b of boutiques) {
    await writeFile(join(RACINE, 'boutique', `${b.id}.html`), pageBoutique(b, nomsMondes[b.monde] ?? b.monde));
  }
  for (const p of produits) {
    await writeFile(join(RACINE, 'produit', `${p.id}.html`), pageProduit(p));
  }

  const urls = ['', 'boutiques.html', 'mentions-legales.html', 'cgv.html', 'cookies.html',
    ...boutiques.map((b) => `boutique/${b.id}.html`),
    ...produits.map((p) => `produit/${p.id}.html`)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`;
  await writeFile(join(RACINE, 'sitemap.xml'), sitemap);
  await writeFile(join(RACINE, 'robots.txt'), `User-agent: *
Disallow: /fournier-equipe-a/panier.html
Disallow: /fournier-equipe-a/compte.html
Disallow: /fournier-equipe-a/commandes.html
Allow: /

Sitemap: ${SITE}sitemap.xml
`);
  console.log(`${boutiques.length} pages boutique, ${produits.length} pages produit, ${urls.length} adresses dans le sitemap.`);
}

principal().catch((e) => { console.error(e); process.exit(1); });
