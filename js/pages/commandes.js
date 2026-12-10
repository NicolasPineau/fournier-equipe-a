import { installerCadre, blocErreur } from '../cadre.js';
import { moi, boutique as chargerBoutique, horloge } from '../api.js';
import { echapper, prix } from '../format.js';
import { compteConnecte, fermerSession } from '../session.js';
import { referentiel } from '../heure-boutique.js';
import { libelleHeure } from '../horaires.js';

installerCadre('');

const zone = document.getElementById('contenu');

function heureLocale(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Date et heure de retrait dans l'heure locale de la boutique. */
function retraitLocal(commande, infos) {
  const ms = Date.parse(commande.retrait);
  if (!infos) return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' TGS';
  const { date, minutes } = infos.ref.versLocal(ms);
  const jour = new Date(`${date}T00:00:00Z`).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
  return `${jour} à ${heureLocale(minutes)} (${libelleHeure(infos.boutique)})`;
}

function carteCommande(c, infos) {
  const lignes = c.lignes.map((l) => `<li>${l.quantite} × ${echapper(l.nom ?? l.produit)}${l.message ? ` — message : « ${echapper(l.message)} »` : ''}</li>`).join('');
  return `
    <article class="commande-item">
      <h2>Commande n° ${echapper(c.numero)} ${c.precommande ? '<span class="precommande-badge">Précommande</span>' : ''}</h2>
      <p><strong>Boutique :</strong> ${echapper(c.boutique.nom)}</p>
      <p><strong>Retrait :</strong> ${echapper(retraitLocal(c, infos))}</p>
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

    // Heure locale de chaque boutique concernée.
    const infos = {};
    await Promise.all([...new Set(commandes.map((c) => c.boutique.id))].map(async (id) => {
      try {
        const [b, h] = await Promise.all([chargerBoutique(id), horloge(id)]);
        infos[id] = { boutique: b, ref: referentiel(b, h) };
      } catch {
        // À défaut, l'heure est affichée en TGS.
      }
    }));
    zone.innerHTML = commandes.map((c) => carteCommande(c, infos[c.boutique.id])).join('')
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
