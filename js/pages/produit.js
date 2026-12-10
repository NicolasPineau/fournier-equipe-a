import { installerCadre, blocErreur, toast } from '../cadre.js';
import { produit as chargerProduit, produits as carteBoutique, boutique as chargerBoutique } from '../api.js';
import { echapper, prix, parametre, CATEGORIES, decrirePage } from '../format.js';
import { boutiqueCourante, confirmerChangement } from '../boutique-courante.js';
import { ajouter, QUANTITE_MAX } from '../panier.js';
import { champMessage, brancherChampMessage, erreurMessage } from '../message-gateau.js';
import { blocAllergenes, allergenesRenseignes } from '../allergenes.js';
import { photoProduit, SECOURS_PHOTO } from '../carte-produit.js';

installerCadre('carte');

const idProduit = parametre('id');
const idBoutique = parametre('boutique') || boutiqueCourante()?.id;
const fiche = document.getElementById('fiche');
const retour = document.getElementById('lien-retour');

if (parametre('boutique')) {
  retour.href = `boutique.html?id=${encodeURIComponent(idBoutique)}`;
} else {
  retour.href = 'index.html';
  retour.textContent = '← Retour à l\'accueil';
}

// Les produits dont les allergènes ne sont pas encore renseignés ne sont pas
// mis en vente.
function boutonPanier(p) {
  if (!allergenesRenseignes(p)) {
    return '<p><button type="button" class="btn btn-berry" disabled>Bientôt disponible à la commande</button></p>';
  }
  return `
    <form class="ajout-panier" id="ajout-panier" novalidate>
      ${p.personnalisable ? `<div class="formulaire champ-message">${champMessage('message-gateau')}</div>` : ''}
      <label for="quantite">Quantité</label>
      <input type="number" id="quantite" min="1" max="${QUANTITE_MAX}" value="1">
      <button type="submit" class="btn btn-berry">Ajouter au panier</button>
    </form>
    <p class="message-erreur" role="alert" id="ajout-erreur"></p>`;
}

async function brancherAjout(p) {
  const form = document.getElementById('ajout-panier');
  if (!form) return;
  const erreur = document.getElementById('ajout-erreur');
  let boutique;
  try {
    const courante = boutiqueCourante();
    const [carte, b] = await Promise.all([
      carteBoutique(idBoutique),
      courante?.id === idBoutique ? courante : chargerBoutique(idBoutique),
    ]);
    boutique = b;
    if (!carte.some((x) => x.id === p.id)) {
      form.querySelector('button').disabled = true;
      erreur.textContent = 'Ce produit n\'est pas proposé dans votre boutique.';
      return;
    }
  } catch (err) {
    erreur.textContent = err.message;
    return;
  }
  const champ = p.personnalisable ? brancherChampMessage('message-gateau') : null;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    erreur.textContent = '';
    const message = champ ? champ.value.trim() : '';
    const refus = message ? erreurMessage(message) : null;
    if (refus) {
      document.getElementById('message-gateau-erreur').textContent = refus;
      champ.focus();
      return;
    }
    const quantite = Math.max(1, Math.min(QUANTITE_MAX, Math.round(Number(document.getElementById('quantite').value)) || 1));
    if (!confirmerChangement(boutique.id)) return;
    ajouter(boutique, p, quantite, message);
    if (champ) {
      champ.value = '';
      champ.dispatchEvent(new Event('input'));
    }
    window.gtag?.('event', 'add_to_cart', { item_id: p.id, quantity: quantite });
    toast(`${quantite} × ${p.nom} ajouté au panier.`);
  });
}

function afficher(p) {
  document.title = `${p.nom} — Maison Fournier`;
  decrirePage(`${p.nom} Maison Fournier : ${p.description} ${prix(p.prix)}.`);
  fiche.innerHTML = `
    <div class="fiche">
      <div class="fiche-media">
        <img src="${photoProduit(p)}" width="900" height="675" alt="${echapper(p.nom)}" ${SECOURS_PHOTO}>
        ${p.nouveau ? '<span class="pc-badge">Nouveau</span>' : ''}
      </div>
      <div class="fiche-infos">
        <span class="eyebrow">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
        <h1>${echapper(p.nom)}</h1>
        <p class="fiche-desc">${echapper(p.description)}</p>
        <p class="fiche-prix">${prix(p.prix)}</p>
        ${p.personnalisable ? '<p class="mention-message">Message personnalisé possible</p>' : ''}
        ${idBoutique ? boutonPanier(p) : '<p><a class="btn btn-berry" href="boutiques.html">Choisir ma boutique</a></p>'}
        ${blocAllergenes(p)}
      </div>
    </div>`;
}

async function demarrer() {
  if (!idProduit) {
    fiche.innerHTML = blocErreur(null, 'Aucun produit n\'est sélectionné.');
    return;
  }
  try {
    const p = await chargerProduit(idProduit);
    afficher(p);
    if (idBoutique) brancherAjout(p);
  } catch (erreur) {
    fiche.innerHTML = blocErreur(erreur, 'Ce produit est introuvable.');
  }
}

demarrer();
