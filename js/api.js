// Client de l'API Maison Fournier.
// Toutes les données affichées par le site passent par ce module.

import { API_URL } from './config.js';
import { lire, ecrire } from './stockage.js';

export class ErreurApi extends Error {
  constructor(statut, code, message) {
    super(message);
    this.name = 'ErreurApi';
    this.statut = statut;
    this.code = code;
  }
}

async function requete(chemin, { methode = 'GET', corps } = {}) {
  const entetes = { Accept: 'application/json' };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';

  let reponse;
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: entetes,
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
  } catch {
    throw new ErreurApi(0, 'reseau', 'Impossible de joindre le service. Vérifiez votre connexion et réessayez.');
  }

  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new ErreurApi(
      reponse.status,
      donnees?.erreur ?? 'inconnue',
      donnees?.message ?? 'Une erreur est survenue. Merci de réessayer dans un instant.',
    );
  }
  return donnees;
}

const enc = encodeURIComponent;

// --- Configuration -------------------------------------------------------

export function config() {
  return requete('/config');
}

// --- Mondes et boutiques -------------------------------------------------

export async function mondes() {
  return (await requete('/mondes')).mondes;
}

/** Une page de boutiques : { page, pages, total, boutiques }. */
export function boutiques({ monde, page = 1 } = {}) {
  const params = new URLSearchParams({ page: String(page) });
  if (monde) params.set('monde', monde);
  return requete(`/boutiques?${params}`);
}

export function boutique(id) {
  return requete(`/boutiques/${enc(id)}`);
}

export async function rechercherBoutiques(texte) {
  return (await requete(`/search?q=${enc(texte)}`)).resultats;
}

// --- Produits ------------------------------------------------------------

// La carte change rarement dans la journée : elle est conservée 10 minutes
// dans le navigateur. Les horaires et fermetures des boutiques, eux, sont
// toujours relus (pas de cache).
const DUREE_CACHE_CARTE_MS = 10 * 60 * 1000;

/** Carte de la boutique, ou catalogue complet sans boutique. */
export async function produits(idBoutique) {
  const cle = `carte:${idBoutique || '*'}`;
  const enCache = lire(cle);
  if (enCache && Date.now() - enCache.le < DUREE_CACHE_CARTE_MS) return enCache.produits;
  const liste = (await requete(idBoutique ? `/produits?boutique=${enc(idBoutique)}` : '/produits')).produits;
  ecrire(cle, { le: Date.now(), produits: liste });
  return liste;
}

export function produit(id) {
  return requete(`/produits/${enc(id)}`);
}
