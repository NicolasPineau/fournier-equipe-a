import { installerCadre, blocErreur } from '../cadre.js';
import { moi } from '../api.js';
import { echapper, prix } from '../format.js';
import { compteConnecte, fermerSession } from '../session.js';

installerCadre('');

const zone = document.getElementById('contenu');

/** Date et heure de retrait, en heure locale. */
function retraitLocal(commande) {
  const d = new Date(commande.retrait);
  const jour = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const h = d.getHours();
  const m = d.getMinutes();
  return `${jour} à ${m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`}`;
}

function carteCommande(c) {
  const lignes = c.lignes.map((l) => `<li>${l.quantite} × ${echapper(l.nom ?? l.produit)}${l.message ? ` — message : « ${echapper(l.message)} »` : ''}</li>`).join('');
  return `
    <article class="commande-item">
      <h2>Commande n° ${echapper(c.numero)} ${c.precommande ? '<span class="precommande-badge">Précommande</span>' : ''}</h2>
      <p><strong>Boutique :</strong> ${echapper(c.boutique.nom)}</p>
      <p><strong>Retrait :</strong> ${echapper(retraitLocal(c))}</p>
      <ul>${lignes}</ul>
      <p><strong>Total :</strong> ${prix(c.total)}${c.remise ? ` (remise de ${prix(c.remise)} incluse)` : ''}</p>
    </article>`;
}

async function afficher() {
  if (!compteConnecte()) {
    zone.innerHTML = '<p>Connectez-vous pour retrouver vos commandes.</p><p><a class="btn btn-berry" href="compte.html?retour=commandes.html">Me connecter</a></p>';
    return;
  }
  try {
    const { commandes } = await moi();
    if (!commandes.length) {
      zone.innerHTML = '<p>Vous n\'avez pas encore passé de commande.</p><p><a class="btn btn-berry" href="boutique.html">Voir la carte</a></p>';
      return;
    }
    // De la plus récente à la plus ancienne.
    commandes.sort((a, b) => String(b.cree_le).localeCompare(String(a.cree_le)));

    zone.innerHTML = commandes.map((c) => carteCommande(c)).join('')
      + '<p class="aide">Pour annuler ou modifier une commande, adressez-vous à votre boutique.</p>';
  } catch (err) {
    if (err.statut === 401) {
      fermerSession();
      zone.innerHTML = '<p>Votre session a expiré. Merci de vous reconnecter.</p><p><a class="btn btn-berry" href="compte.html?retour=commandes.html">Me connecter</a></p>';
      return;
    }
    zone.innerHTML = blocErreur(err, 'Vos commandes n\'ont pas pu être chargées.');
  }
}

afficher();
