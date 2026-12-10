// Panier du client, rattaché à une boutique et conservé 24 heures sur l'appareil.

import { lire, ecrire, effacer } from './stockage.js';

const DUREE_PANIER_MS = 24 * 60 * 60 * 1000;
export const QUANTITE_MAX = 20;

function vide() {
  return { boutique: null, lignes: [], le: Date.now() };
}

export function panier() {
  const p = lire('panier');
  if (!p || Date.now() - p.le > DUREE_PANIER_MS) return vide();
  return p;
}

function enregistrer(p) {
  p.le = Date.now();
  ecrire('panier', p);
  document.dispatchEvent(new CustomEvent('panier:change'));
}

export function viderPanier() {
  effacer('panier');
  document.dispatchEvent(new CustomEvent('panier:change'));
}

export function nombreArticles(p = panier()) {
  return p.lignes.reduce((n, l) => n + l.quantite, 0);
}

export function sousTotal(p = panier()) {
  return p.lignes.reduce((s, l) => s + l.prix * l.quantite, 0);
}

/** Vrai si le panier contient des articles d'une autre boutique que `idBoutique`. */
export function panierAilleurs(idBoutique) {
  const p = panier();
  return p.lignes.length > 0 && p.boutique && p.boutique.id !== idBoutique;
}

function memeLigne(a, b) {
  return a.produit === b.produit && (a.message ?? '') === (b.message ?? '');
}

/** Ajoute un produit ; renvoie la quantité finale de la ligne. */
export function ajouter(boutique, produit, quantite = 1, message = '') {
  let p = panier();
  if (p.boutique && p.boutique.id !== boutique.id) p = vide();
  p.boutique = { id: boutique.id, nom: boutique.nom };
  const ligne = {
    produit: produit.id, nom: produit.nom, prix: produit.prix, categorie: produit.categorie,
    personnalisable: !!produit.personnalisable, quantite: 0,
  };
  if (message) ligne.message = message;
  let existante = p.lignes.find((l) => memeLigne(l, ligne));
  if (!existante) {
    existante = ligne;
    p.lignes.push(existante);
  }
  existante.quantite = Math.min(QUANTITE_MAX, existante.quantite + quantite);
  enregistrer(p);
  return existante.quantite;
}

export function changerQuantite(index, quantite) {
  const p = panier();
  if (!p.lignes[index]) return;
  p.lignes[index].quantite = Math.max(1, Math.min(QUANTITE_MAX, Math.round(quantite) || 1));
  enregistrer(p);
}

export function retirer(index) {
  const p = panier();
  p.lignes.splice(index, 1);
  enregistrer(p);
}

/** Change le message d'une ligne ; deux lignes identiques sont regroupées. */
export function changerMessage(index, message) {
  const p = panier();
  const ligne = p.lignes[index];
  if (!ligne) return;
  if (message) ligne.message = message;
  else delete ligne.message;
  const doublon = p.lignes.findIndex((l, i) => i !== index && memeLigne(l, ligne));
  if (doublon >= 0) {
    p.lignes[doublon].quantite = Math.min(QUANTITE_MAX, p.lignes[doublon].quantite + ligne.quantite);
    p.lignes.splice(index, 1);
  }
  enregistrer(p);
}
