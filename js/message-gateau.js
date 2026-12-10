// Message personnalisé à écrire sur un gâteau.
//
// Le message est affiché tel quel sur l'écran de l'atelier : les caractères
// < et > n'y sont pas acceptés.

export const LONGUEUR_MAX_MESSAGE = 200;

/** Renvoie le motif du refus, ou null si le message est acceptable. */
export function erreurMessage(texte) {
  if (texte.length > LONGUEUR_MAX_MESSAGE) {
    return `Le message ne peut pas dépasser ${LONGUEUR_MAX_MESSAGE} caractères.`;
  }
  if (/[<>]/.test(texte)) {
    return 'les caractères < et > ne sont pas autorisés, utilisez « »';
  }
  return null;
}

/** Champ de saisie du message, avec compteur de caractères restants. */
export function champMessage(id, valeur = '') {
  return `
    <label for="${id}">Message à écrire sur le gâteau (facultatif)</label>
    <textarea id="${id}" rows="2" maxlength="${LONGUEUR_MAX_MESSAGE}" aria-describedby="${id}-reste">${valeur.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
    <p class="aide" id="${id}-reste" aria-live="polite">${LONGUEUR_MAX_MESSAGE - valeur.length} caractères restants</p>
    <p class="message-erreur" role="alert" id="${id}-erreur"></p>`;
}

/** Met à jour le compteur et le message d'erreur à chaque frappe. */
export function brancherChampMessage(id) {
  const champ = document.getElementById(id);
  const reste = document.getElementById(`${id}-reste`);
  const erreur = document.getElementById(`${id}-erreur`);
  const maj = () => {
    reste.textContent = `${LONGUEUR_MAX_MESSAGE - champ.value.length} caractères restants`;
    erreur.textContent = erreurMessage(champ.value) ?? '';
  };
  champ.addEventListener('input', maj);
  return champ;
}
