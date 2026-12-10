import { installerCadre } from '../cadre.js';
import { creerCompte, connexion } from '../api.js';
import { echapper, parametre } from '../format.js';
import { compteConnecte, ouvrirSession, fermerSession } from '../session.js';

installerCadre('');

const zone = document.getElementById('contenu');

/** Page où revenir après connexion (page du site uniquement). */
function retour() {
  const r = parametre('retour');
  return r && /^[a-z-]+\.html(\?[^#]*)?$/.test(r) ? r : 'index.html';
}

function afficherConnecte(compte) {
  zone.innerHTML = `
    <p>Bonjour ${echapper(compte.prenom)}, vous êtes connecté avec l'adresse ${echapper(compte.email)}.</p>
    <p><button type="button" class="btn btn-crust" id="deconnexion">Me déconnecter</button></p>`;
  zone.querySelector('#deconnexion').addEventListener('click', () => {
    fermerSession();
    window.location.href = 'index.html';
  });
}

function afficherFormulaires() {
  zone.innerHTML = `
    <div class="colonnes-compte">
      <form class="formulaire" id="form-connexion" novalidate>
        <h2>Me connecter</h2>
        <label for="cx-email">Adresse email</label>
        <input type="email" id="cx-email" autocomplete="email" required>
        <label for="cx-mdp">Mot de passe</label>
        <input type="password" id="cx-mdp" autocomplete="current-password" required>
        <p class="aide"><a href="#" id="oubli">Mot de passe oublié ?</a></p>
        <p class="aide" id="oubli-texte" hidden>Rapprochez-vous de votre boutique ou du service client.</p>
        <button type="submit" class="btn btn-berry">Me connecter</button>
        <p class="message-erreur" role="alert" id="cx-erreur"></p>
      </form>

      <form class="formulaire" id="form-inscription" novalidate>
        <h2>Créer un compte</h2>
        <label for="in-prenom">Prénom</label>
        <input type="text" id="in-prenom" autocomplete="given-name" required>
        <label for="in-email">Adresse email</label>
        <input type="email" id="in-email" autocomplete="email" required>
        <label for="in-mdp">Mot de passe (8 caractères minimum)</label>
        <input type="password" id="in-mdp" autocomplete="new-password" minlength="8" required>
        <label class="case"><input type="checkbox" id="in-cgv" required> J'accepte les <a href="cgv.html" target="_blank">conditions générales de vente</a>.</label>
        <label class="case"><input type="checkbox" id="in-robot" required> Je ne suis pas un robot.</label>
        <button type="submit" class="btn btn-crust">Créer mon compte</button>
        <p class="message-erreur" role="alert" id="in-erreur"></p>
      </form>
    </div>`;

  zone.querySelector('#oubli').addEventListener('click', (e) => {
    e.preventDefault();
    zone.querySelector('#oubli-texte').hidden = false;
  });

  const formConnexion = zone.querySelector('#form-connexion');
  formConnexion.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erreur = zone.querySelector('#cx-erreur');
    erreur.textContent = '';
    try {
      const reponse = await connexion({
        email: zone.querySelector('#cx-email').value.trim(),
        motDePasse: zone.querySelector('#cx-mdp').value,
      });
      ouvrirSession(reponse);
      window.location.href = retour();
    } catch (err) {
      erreur.textContent = err.statut === 401 || err.statut === 400
        ? 'Adresse email ou mot de passe incorrect.'
        : err.message;
    }
  });

  const formInscription = zone.querySelector('#form-inscription');
  formInscription.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erreur = zone.querySelector('#in-erreur');
    erreur.textContent = '';
    const prenom = zone.querySelector('#in-prenom').value.trim();
    const email = zone.querySelector('#in-email').value.trim();
    const motDePasse = zone.querySelector('#in-mdp').value;
    if (!prenom || !email) { erreur.textContent = 'Merci d\'indiquer votre prénom et votre adresse email.'; return; }
    if (motDePasse.length < 8) { erreur.textContent = 'Le mot de passe doit contenir au moins 8 caractères.'; return; }
    if (!zone.querySelector('#in-cgv').checked) { erreur.textContent = 'Merci d\'accepter les conditions générales de vente.'; return; }
    if (!zone.querySelector('#in-robot').checked) { erreur.textContent = 'Merci de cocher la case « Je ne suis pas un robot ».'; return; }
    try {
      await creerCompte({ email, motDePasse, prenom });
      ouvrirSession(await connexion({ email, motDePasse }));
      window.location.href = retour();
    } catch (err) {
      erreur.textContent = err.statut === 409
        ? 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.'
        : err.message;
    }
  });
}

const compte = compteConnecte();
if (compte) afficherConnecte(compte);
else afficherFormulaires();
