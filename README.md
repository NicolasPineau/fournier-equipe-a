# Maison Fournier — site de click & collect

Site de commande en ligne des boulangeries Maison Fournier : recherche de boutique, carte, fiches produits.

- HTML, CSS et JavaScript (modules ES), **sans étape de construction**.
- Toutes les données viennent de l'API Maison Fournier, via `js/api.js`.
- Réglages dans `js/config.js` : adresse de l'API, équipe, environnement
  (un site servi sous `/recette/` utilise l'espace de recette, sinon la production).

## Lancer en local

```sh
npx serve .
```

puis ouvrir l'adresse indiquée. Tous les chemins sont relatifs : le site fonctionne aussi dans un
sous-dossier (GitHub Pages).

## Organisation

```
index.html, boutiques.html, boutique.html, produit.html   pages
mentions-legales.html, cgv.html, cookies.html              informations légales
css/style.css     styles du gabarit
css/maison.css    composants propres au site
js/config.js      configuration
js/api.js         client de l'API
js/pages/         un script par page
img/              photos (voir CREDITS.md)
```
