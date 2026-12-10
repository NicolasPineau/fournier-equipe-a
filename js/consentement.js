// Consentement à la mesure d'audience.
//
// Le traceur (Nébula Analytics, compatible gtag.js) n'est chargé qu'après
// accord du visiteur : aucun cookie _ga n'est déposé avant. Le choix est
// mémorisé sur l'appareil et redemandé au bout de 13 mois ; le lien
// « Gérer mes cookies » permet d'y revenir à tout moment.

import { lire, ecrire } from './stockage.js';

const TRACEUR = 'js/vendor/gtag.js?id=G-MF2187NBL4';
const VALIDITE_MS = 13 * 30 * 24 * 60 * 60 * 1000;

function choixEnregistre() {
  const c = lire('consentement');
  return c && Date.now() - c.le < VALIDITE_MS ? c.choix : null;
}

function chargerTraceur() {
  if (document.querySelector('script[data-traceur]')) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = TRACEUR;
  script.dataset.traceur = '';
  document.head.appendChild(script);
}

/** Supprime les cookies de mesure d'audience déjà déposés. */
function effacerCookiesMesure() {
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((nom) => nom === '_ga' || nom.startsWith('_ga_'))
    .forEach((nom) => {
      document.cookie = `${nom}=; max-age=0; path=/`;
    });
}

function enregistrer(choix) {
  const avant = choixEnregistre();
  ecrire('consentement', { choix, le: Date.now() });
  fermerBandeau();
  if (choix === 'accepte') {
    chargerTraceur();
  } else if (avant === 'accepte') {
    // Le traceur déjà chargé ne peut pas être arrêté : on efface ses cookies
    // et on recharge la page sans lui.
    effacerCookiesMesure();
    window.location.reload();
  }
}

function fermerBandeau() {
  document.getElementById('bandeau-cookies')?.remove();
}

export function ouvrirBandeau() {
  fermerBandeau();
  const bandeau = document.createElement('section');
  bandeau.id = 'bandeau-cookies';
  bandeau.className = 'bandeau-cookies';
  bandeau.setAttribute('role', 'dialog');
  bandeau.setAttribute('aria-labelledby', 'bandeau-cookies-titre');
  bandeau.innerHTML = `
    <div class="container">
      <p id="bandeau-cookies-titre"><strong>Mesure d'audience</strong></p>
      <p>Avec votre accord, nous utilisons un cookie de mesure d'audience (Nébula Analytics) pour connaître la
      fréquentation du site et l'améliorer. Vous pouvez accepter ou refuser ; votre choix n'a aucune incidence sur la
      commande. <a href="cookies.html">En savoir plus</a></p>
      <div class="bandeau-cookies-actions">
        <button type="button" class="btn btn-crust" data-choix="refuse">Refuser</button>
        <button type="button" class="btn btn-crust" data-choix="accepte">Accepter</button>
      </div>
    </div>`;
  bandeau.addEventListener('click', (e) => {
    const bouton = e.target.closest('[data-choix]');
    if (bouton) enregistrer(bouton.dataset.choix);
  });
  document.body.appendChild(bandeau);
}

export function installerConsentement() {
  const choix = choixEnregistre();
  if (choix === 'accepte') chargerTraceur();
  else if (!choix) ouvrirBandeau();
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-gerer-cookies]')) {
      e.preventDefault();
      ouvrirBandeau();
    }
  });
}
