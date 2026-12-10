// Génère le plan du site pour les moteurs de recherche : un index de
// sitemaps, un fichier par monde (scindé au-delà de 50 000 adresses), un
// sitemap des images, et robots.txt.
//
// Usage : node outils/generer-sitemaps.mjs
// À relancer à chaque déploiement (données lues sur l'API de production).

import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://maison-fournier-api.ni-pineau.workers.dev/a/prod';
const SITE = 'https://nicolaspineau.github.io/fournier-equipe-a/';
const MAX_ADRESSES = 50_000;

const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

async function lireJson(chemin) {
  const r = await fetch(API + chemin, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${chemin} : HTTP ${r.status}`);
  return r.json();
}

function photoBoutique(b) {
  let somme = 0;
  for (const c of b.id) somme = (somme * 31 + c.charCodeAt(0)) % 9973;
  return `img/boutiques/boutique-${(somme % 4) + 1}.jpg`;
}

const urlset = (adresses, date) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${adresses.map((a) => `  <url><loc>${SITE}${a}</loc><lastmod>${date}</lastmod><changefreq>daily</changefreq></url>`).join('\n')}
</urlset>
`;

async function principal() {
  const date = (await lireJson('/horloge-jeu')).tgs.slice(0, 10);
  const { mondes } = await lireJson('/mondes');
  const { produits } = await lireJson('/produits');

  const fichiers = [];
  let total = 0;
  for (const m of mondes) {
    const boutiques = [];
    for (let page = 1; ; page++) {
      const r = await lireJson(`/boutiques?monde=${m.id}&page=${page}`);
      boutiques.push(...r.boutiques);
      if (page >= r.pages) break;
    }
    const villes = [...new Set(boutiques.map((b) => b.ville))];
    const adresses = [`${m.id}/`];
    for (const p of produits) adresses.push(`${m.id}/produits/${p.id}/`);
    for (const v of villes) {
      adresses.push(`${m.id}/${slug(v)}/`);
      for (const p of produits) adresses.push(`${m.id}/${slug(v)}/produits/${p.id}/`);
    }
    for (const b of boutiques) {
      const base = `${m.id}/${slug(b.ville)}/${b.id}/`;
      adresses.push(base);
      for (const p of produits) adresses.push(`${base}${p.id}/`);
    }
    total += adresses.length;
    const parts = Math.ceil(adresses.length / MAX_ADRESSES);
    for (let i = 0; i < parts; i++) {
      const nom = parts > 1 ? `sitemaps/${m.id}-${i + 1}.xml` : `sitemaps/${m.id}.xml`;
      fichiers.push([nom, urlset(adresses.slice(i * MAX_ADRESSES, (i + 1) * MAX_ADRESSES), date)]);
    }
    console.log(`${m.id} : ${adresses.length} adresses`);
  }

  // Pages générales, catalogue et pages éditoriales.
  const generales = ['', 'boutiques.html', 'mentions-legales.html', 'cgv.html', 'cookies.html',
    ...produits.map((p) => `produits/${p.id}/`)];
  total += generales.length;
  fichiers.push(['sitemaps/general.xml', urlset(generales, date)]);

  // Images : photos des produits et des boutiques.
  const images = [...produits.map((p) => `img/produits/${p.id}.jpg`), ...[1, 2, 3, 4].map((n) => `img/boutiques/boutique-${n}.jpg`)];
  fichiers.push(['sitemaps/images.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${SITE}</loc>
${images.map((i) => `    <image:image><image:loc>${SITE}${i}</image:loc></image:image>`).join('\n')}
  </url>
</urlset>
`]);

  await rm(join(RACINE, 'sitemaps'), { recursive: true, force: true });
  await mkdir(join(RACINE, 'sitemaps'), { recursive: true });
  for (const [nom, contenu] of fichiers) await writeFile(join(RACINE, nom), contenu);
  await writeFile(join(RACINE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${fichiers.map(([nom]) => `  <sitemap><loc>${SITE}${nom}</loc><lastmod>${date}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`);
  await writeFile(join(RACINE, 'robots.txt'), `User-agent: *
Disallow: /fournier-equipe-a/panier.html
Disallow: /fournier-equipe-a/compte.html
Disallow: /fournier-equipe-a/commandes.html
Allow: /

Sitemap: ${SITE}sitemap.xml
`);
  console.log(`${total} adresses indexables, ${fichiers.length} fichiers de sitemap.`);
}

principal().catch((e) => { console.error(e); process.exit(1); });
