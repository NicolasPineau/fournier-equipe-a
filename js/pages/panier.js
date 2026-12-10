import { installerCadre, blocErreur } from '../cadre.js';
import { config, boutique as chargerBoutique, horloge, verifierPromo, passerCommande } from '../api.js';
import { echapper, prix } from '../format.js';
import { panier, sousTotal, changerQuantite, changerMessage, retirer, viderPanier, QUANTITE_MAX } from '../panier.js';
import { erreurMessage, LONGUEUR_MAX_MESSAGE } from '../message-gateau.js';
import { compteConnecte } from '../session.js';
import { joursDeRetrait } from '../creneaux.js';
import { libelleHeure } from '../horaires.js';
import { ajouterJours } from '../heure-boutique.js';

installerCadre('');

const zone = document.getElementById('contenu');

// État de la commande en cours de saisie.
const etat = {
  boutique: null,
  jours: [],
  aujourdhui: null,
  retrait: null,
  promo: null, // { code, remise_pourcent, message }
  horloge: null,
  precommande: false,
  invite: null, // commande sans compte : { prenom, email, telephone }
};

// BIENVENUE est l'offre de création de compte : réservée aux clients connectés.
const CODE_BIENVENUE = 'BIENVENUE';
const PRECOMMANDE_JOURS = 7;

function heureLocale(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

function libelleJour(date) {
  const texte = new Date(`${date}T00:00:00Z`).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
  if (date === etat.aujourdhui) return `Aujourd'hui, ${texte}`;
  if (date === ajouterJours(etat.aujourdhui, 1)) return `Demain, ${texte}`;
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

function libelleRetrait() {
  if (!etat.retrait) return '';
  return `${libelleJour(etat.retrait.date)} à ${heureLocale(etat.retrait.minutes)} (${libelleHeure(etat.boutique)})`;
}

// --- Panier ---------------------------------------------------------------

function tablePanier(p) {
  const lignes = p.lignes.map((l, i) => `
    <tr>
      <td>${echapper(l.nom)}${l.personnalisable ? `
        <label class="ligne-message" for="msg-${i}">Message à écrire sur le gâteau (${LONGUEUR_MAX_MESSAGE} caractères max.)</label>
        <textarea id="msg-${i}" data-message="${i}" rows="2" maxlength="${LONGUEUR_MAX_MESSAGE}">${echapper(l.message ?? '')}</textarea>
        <span class="message-erreur" role="alert" id="msg-${i}-erreur"></span>` : ''}</td>
      <td class="nombre">${prix(l.prix)}</td>
      <td class="nombre">
        <label class="visually-hidden" for="qte-${i}">Quantité</label>
        <input type="number" id="qte-${i}" data-index="${i}" min="1" max="${QUANTITE_MAX}" value="${l.quantite}">
      </td>
      <td class="nombre">${prix(l.prix * l.quantite)}</td>
      <td><button type="button" class="lien-retirer" data-retirer="${i}">Supprimer</button></td>
    </tr>`).join('');
  return `
    <p>Retrait à la boutique <strong>${echapper(p.boutique.nom)}</strong>.</p>
    <table class="table-panier">
      <thead><tr><th>Produit</th><th class="nombre">Prix</th><th class="nombre">Quantité</th><th class="nombre">Total</th><th></th></tr></thead>
      <tbody>${lignes}</tbody>
    </table>
    <div class="totaux"><p>Sous-total : <strong>${prix(sousTotal(p))}</strong></p></div>`;
}

// --- Créneau --------------------------------------------------------------

/** Le panier se prête à une précommande s'il ne contient que des produits de fêtes. */
function precommandePossible() {
  const p = panier();
  return p.lignes.length > 0 && p.lignes.every((l) => l.categorie === 'fetes');
}

function calculerJours() {
  const options = etat.precommande
    ? { nombreJours: PRECOMMANDE_JOURS + 1, dernierJour: null }
    : { nombreJours: 2 };
  if (etat.precommande) {
    const annee = etat.horloge.tgs.slice(0, 4);
    options.dernierJour = `${annee}-12-24`;
  }
  const { aujourdhui, jours } = joursDeRetrait(etat.boutique, etat.horloge, options);
  etat.aujourdhui = aujourdhui;
  etat.jours = jours;
}

function blocCreneau() {
  const casePrecommande = precommandePossible()
    ? `<div class="formulaire"><label class="case"><input type="checkbox" id="precommande"${etat.precommande ? ' checked' : ''}> Précommande de fêtes (retrait jusqu'à 7 jours à l'avance, au plus tard le 24 décembre)</label></div>`
    : '';
  if (!etat.jours.length) {
    return `${casePrecommande}<p>Aucun créneau de retrait n'est disponible ${etat.precommande ? 'pour une précommande' : 'aujourd\'hui ni demain'} dans cette boutique. Merci de réessayer plus tard ou de choisir une autre boutique.</p>`;
  }
  const jours = etat.jours.map((j) => `<option value="${j.date}">${echapper(libelleJour(j.date))}</option>`).join('');
  return `${casePrecommande}
    <div class="formulaire">
      <label for="jour-retrait">Jour de retrait</label>
      <select id="jour-retrait">${jours}</select>
      <label for="heure-retrait">Heure de retrait (${echapper(libelleHeure(etat.boutique))})</label>
      <select id="heure-retrait"></select>
    </div>`;
}

function remplirHeures() {
  const date = document.getElementById('jour-retrait').value;
  const jour = etat.jours.find((j) => j.date === date);
  const select = document.getElementById('heure-retrait');
  select.innerHTML = jour.creneaux.map((c, i) => `<option value="${i}">${heureLocale(c.minutes)}</option>`).join('');
  choisirHeure();
}

function choisirHeure() {
  const date = document.getElementById('jour-retrait').value;
  const jour = etat.jours.find((j) => j.date === date);
  const c = jour.creneaux[Number(document.getElementById('heure-retrait').value)];
  etat.retrait = { date, minutes: c.minutes, instant: c.retrait };
  afficherRecapitulatif();
}

// --- Code promo -----------------------------------------------------------

function blocPromo() {
  return `
    <form class="formulaire" id="form-promo" novalidate>
      <label for="code-promo">Code promo (facultatif)</label>
      <input type="text" id="code-promo" autocomplete="off" maxlength="40">
      <button type="submit" class="btn btn-crust btn-sm">Appliquer</button>
      <p role="status" id="promo-message"></p>
    </form>`;
}

async function appliquerPromo(e) {
  e.preventDefault();
  const champ = document.getElementById('code-promo');
  const message = document.getElementById('promo-message');
  const code = champ.value.trim().toUpperCase();
  etat.promo = null;
  message.className = '';
  message.textContent = '';
  if (code === CODE_BIENVENUE && !compteConnecte()) {
    message.className = 'message-erreur';
    message.textContent = 'Créez un compte pour profiter de -20 % sur votre première commande';
  } else if (code) {
    try {
      const r = await verifierPromo(code, etat.invite?.email);
      if (r.valide) etat.promo = { code, remise_pourcent: r.remise_pourcent };
      message.className = r.valide ? 'message-ok' : 'message-erreur';
      message.textContent = r.message;
    } catch (err) {
      message.className = 'message-erreur';
      message.textContent = err.message;
    }
  }
  afficherRecapitulatif();
}

// --- Récapitulatif et validation -------------------------------------------

function afficherRecapitulatif() {
  const zoneRecap = document.getElementById('recapitulatif');
  if (!zoneRecap) return;
  const p = panier();
  const st = sousTotal(p);
  const remise = etat.promo ? Math.round(st * etat.promo.remise_pourcent) / 100 : 0;
  const lignes = p.lignes.map((l) => `<li>${l.quantite} × ${echapper(l.nom)}${l.message ? ` — message : « ${echapper(l.message)} »` : ''}</li>`).join('');
  zoneRecap.innerHTML = `
    <p><strong>Boutique :</strong> ${echapper(p.boutique.nom)}</p>
    <p><strong>Retrait :</strong> ${echapper(libelleRetrait()) || '<em>choisissez un créneau</em>'}${etat.precommande ? ' <span class="precommande-badge">Précommande</span>' : ''}</p>
    ${etat.invite ? `<p><strong>Client :</strong> ${echapper(etat.invite.prenom)}, ${echapper(etat.invite.email)}${etat.invite.telephone ? `, ${echapper(etat.invite.telephone)}` : ''}</p>` : ''}
    <ul>${lignes}</ul>
    <div class="totaux">
      <p>Sous-total : ${prix(st)}</p>
      ${etat.promo ? `<p>Remise ${echapper(etat.promo.code)} (−${etat.promo.remise_pourcent} %) : −${prix(remise)}</p>` : ''}
      <p class="total">Total à régler en boutique : ${prix(st - remise)}</p>
    </div>
    <button type="button" class="btn btn-berry" id="valider"${etat.retrait && (compteConnecte() || etat.invite) ? '' : ' disabled'}>Valider la commande</button>
    <p class="message-erreur" role="alert" id="commande-erreur"></p>`;
  document.getElementById('valider').addEventListener('click', valider);
}

async function valider() {
  const bouton = document.getElementById('valider');
  const erreur = document.getElementById('commande-erreur');
  const p = panier();
  const refus = p.lignes.map((l) => (l.message ? erreurMessage(l.message) : null)).find(Boolean);
  if (refus) {
    erreur.textContent = refus;
    return;
  }
  bouton.disabled = true;
  erreur.textContent = '';
  try {
    const commande = await passerCommande({
      boutique: p.boutique.id,
      retrait: etat.retrait.instant,
      lignes: p.lignes.map((l) => ({ produit: l.produit, quantite: l.quantite, ...(l.message ? { message: l.message } : {}) })),
      ...(etat.promo ? { code_promo: etat.promo.code } : {}),
      ...(etat.precommande ? { precommande: true } : {}),
      ...(compteConnecte() ? {} : { invite: etat.invite }),
    });
    window.gtag?.('event', 'purchase', { transaction_id: commande.numero, value: commande.total });
    viderPanier();
    afficherConfirmation(commande);
  } catch (err) {
    erreur.textContent = err.message;
    bouton.disabled = false;
  }
}

function afficherConfirmation(commande) {
  zone.innerHTML = `
    <div class="confirmation" role="status">
      <p>Commande n° <span class="numero">${echapper(commande.numero)}</span></p>
      <p>Merci ! Votre commande sera prête à l'heure indiquée. Règlement en boutique au moment du retrait.</p>
      <p><strong>Retrait :</strong> ${echapper(commande.boutique.nom)}, ${echapper(libelleRetrait())}</p>
      <p><strong>Total :</strong> ${prix(commande.total)}${commande.remise ? ` (remise de ${prix(commande.remise)} incluse)` : ''}</p>
      ${commande.precommande ? '<p><span class="precommande-badge">Précommande</span></p>' : ''}
    </div>
    ${commande.avec_compte ? '' : '<p class="mt-3">Créez un compte pour suivre vos prochaines commandes. <a href="compte.html#form-inscription">Créer mon compte</a></p>'}`;
}

// --- Assemblage -----------------------------------------------------------

async function afficher() {
  const p = panier();
  if (!p.lignes.length) {
    zone.innerHTML = '<p>Votre panier est vide.</p><p><a class="btn btn-berry" href="boutique.html">Voir la carte</a></p>';
    return;
  }

  let html = `<section>${tablePanier(p)}</section>`;
  if (!compteConnecte() && !etat.invite) {
    let sansCompte = false;
    try {
      sansCompte = (await config()).commande_sans_compte;
    } catch {
      // Sans configuration, seule la commande avec compte est proposée.
    }
    html += `
      <section class="etape">
        <h2>Pour commander</h2>
        <div class="choix-commande">
          <a class="btn btn-berry" href="compte.html?retour=panier.html">Me connecter</a>
          <a class="btn btn-crust" href="compte.html?retour=panier.html#form-inscription">Créer un compte</a>
          ${sansCompte ? '<button type="button" class="btn btn-crust" id="sans-compte">Commander sans compte</button>' : ''}
        </div>
        <div id="zone-invite"></div>
      </section>`;
    zone.innerHTML = html;
    brancherPanier();
    document.getElementById('sans-compte')?.addEventListener('click', afficherFormulaireInvite);
    return;
  }

  html += `
    <section class="etape"><h2>Créneau de retrait</h2><div id="creneau"><p class="chargement">Recherche des créneaux…</p></div></section>
    <section class="etape"><h2>Code promo</h2>${blocPromo()}</section>
    <section class="etape"><h2>Récapitulatif</h2><div id="recapitulatif"></div></section>`;
  zone.innerHTML = html;
  brancherPanier();
  document.getElementById('form-promo').addEventListener('submit', appliquerPromo);
  afficherRecapitulatif();

  const zoneCreneau = document.getElementById('creneau');
  try {
    const [b, h] = await Promise.all([chargerBoutique(p.boutique.id), horloge(p.boutique.id)]);
    etat.boutique = b;
    etat.horloge = h;
    if (!precommandePossible()) etat.precommande = false;
    afficherCreneaux();
  } catch (err) {
    zoneCreneau.innerHTML = blocErreur(err, 'Les créneaux de retrait n\'ont pas pu être chargés.');
  }
}

function afficherCreneaux() {
  calculerJours();
  etat.retrait = null;
  const zoneCreneau = document.getElementById('creneau');
  zoneCreneau.innerHTML = blocCreneau();
  document.getElementById('precommande')?.addEventListener('change', (e) => {
    etat.precommande = e.target.checked;
    afficherCreneaux();
  });
  if (etat.jours.length) {
    document.getElementById('jour-retrait').addEventListener('change', remplirHeures);
    document.getElementById('heure-retrait').addEventListener('change', choisirHeure);
    remplirHeures();
  } else {
    afficherRecapitulatif();
  }
}

// --- Commande sans compte ---------------------------------------------------

function afficherFormulaireInvite() {
  const zoneInvite = document.getElementById('zone-invite');
  zoneInvite.innerHTML = `
    <form class="formulaire" id="form-invite" novalidate>
      <label for="inv-prenom">Prénom</label>
      <input type="text" id="inv-prenom" autocomplete="given-name" required>
      <label for="inv-email">Adresse email</label>
      <input type="email" id="inv-email" autocomplete="email" required>
      <label for="inv-tel">Téléphone (facultatif)</label>
      <input type="tel" id="inv-tel" autocomplete="tel">
      <label class="case"><input type="checkbox" id="inv-robot" required> Je ne suis pas un robot.</label>
      <button type="submit" class="btn btn-berry">Continuer</button>
      <p class="message-erreur" role="alert" id="inv-erreur"></p>
    </form>`;
  document.getElementById('form-invite').addEventListener('submit', (e) => {
    e.preventDefault();
    const erreur = document.getElementById('inv-erreur');
    const prenom = document.getElementById('inv-prenom').value.trim();
    const email = document.getElementById('inv-email').value.trim();
    const telephone = document.getElementById('inv-tel').value.trim();
    if (!prenom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      erreur.textContent = 'Merci d\'indiquer votre prénom et une adresse email valide.';
      return;
    }
    if (!document.getElementById('inv-robot').checked) {
      erreur.textContent = 'Merci de cocher la case « Je ne suis pas un robot ».';
      return;
    }
    etat.invite = { prenom, email, ...(telephone ? { telephone } : {}) };
    afficher();
  });
}

function brancherPanier() {
  zone.querySelectorAll('input[data-index]').forEach((champ) => {
    champ.addEventListener('change', () => {
      changerQuantite(Number(champ.dataset.index), Number(champ.value));
      afficher();
    });
  });
  zone.querySelectorAll('textarea[data-message]').forEach((champ) => {
    const erreur = document.getElementById(`${champ.id}-erreur`);
    champ.addEventListener('input', () => {
      erreur.textContent = erreurMessage(champ.value) ?? '';
    });
    champ.addEventListener('change', () => {
      const message = champ.value.trim();
      const refus = erreurMessage(message);
      if (refus) {
        erreur.textContent = refus;
        return;
      }
      changerMessage(Number(champ.dataset.message), message);
      afficher();
    });
  });
  zone.querySelectorAll('[data-retirer]').forEach((bouton) => {
    bouton.addEventListener('click', () => {
      retirer(Number(bouton.dataset.retirer));
      afficher();
    });
  });
}

afficher();
