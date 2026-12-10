// Recherche de boutiques (nom, ville ou monde), branchée sur un champ texte.
// Les résultats sont fournis par le moteur de recherche via l'API.
//
// Le moteur est facturé à la requête : la recherche part à partir de
// 3 caractères, 300 ms après la dernière frappe, et les résultats d'une même
// recherche sont conservés 10 minutes dans le navigateur.

import { rechercherBoutiques } from './api.js';
import { lire, ecrire } from './stockage.js';

export const LONGUEUR_MINIMALE = 3;
const DELAI_FRAPPE_MS = 300;
const DUREE_CACHE_MS = 10 * 60 * 1000;
const CLE_CACHE = 'recherches';

function normaliser(texte) {
  return texte.trim().toLocaleLowerCase('fr-FR').replace(/\s+/g, ' ');
}

function depuisCache(terme) {
  const entree = lire(CLE_CACHE, {})[terme];
  return entree && Date.now() - entree.le < DUREE_CACHE_MS ? entree.resultats : null;
}

function mettreEnCache(terme, resultats) {
  const maintenant = Date.now();
  const cache = lire(CLE_CACHE, {});
  // Les entrées expirées sont retirées au passage.
  for (const cle of Object.keys(cache)) {
    if (maintenant - cache[cle].le >= DUREE_CACHE_MS) delete cache[cle];
  }
  cache[terme] = { le: maintenant, resultats };
  ecrire(CLE_CACHE, cache);
}

/**
 * Relie un champ de saisie au moteur de recherche.
 * `afficher(resultats, texte)` est appelé avec la liste des boutiques
 * trouvées, ou avec `null` quand la saisie est trop courte.
 * `signalerErreur(erreur)` est appelé si la recherche échoue.
 */
export function brancherRecherche(champ, { afficher, signalerErreur = () => {} }) {
  let derniereDemande = 0;
  let minuterie;

  async function chercher(texte) {
    const numero = ++derniereDemande;
    const terme = normaliser(texte);
    const enCache = depuisCache(terme);
    if (enCache) {
      afficher(enCache, texte);
      return;
    }
    try {
      const resultats = await rechercherBoutiques(terme);
      mettreEnCache(terme, resultats);
      // Une réponse plus ancienne ne doit pas écraser la dernière saisie.
      if (numero === derniereDemande) afficher(resultats, texte);
    } catch (erreur) {
      if (numero === derniereDemande) signalerErreur(erreur);
    }
  }

  champ.addEventListener('input', () => {
    clearTimeout(minuterie);
    const texte = champ.value.trim();
    if (texte.length < LONGUEUR_MINIMALE) {
      derniereDemande++;
      afficher(null, texte);
      return;
    }
    minuterie = setTimeout(() => chercher(texte), DELAI_FRAPPE_MS);
  });
}
