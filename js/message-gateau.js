// Message personnalisé à écrire sur un gâteau (200 caractères maximum).

export const LONGUEUR_MAX_MESSAGE = 200;

/** Champ de saisie du message, avec compteur de caractères restants. */
export function champMessage(id, valeur = '') {
  return `
    <label for="${id}">Message à écrire sur le gâteau (facultatif)</label>
    <textarea id="${id}" rows="2" maxlength="${LONGUEUR_MAX_MESSAGE}" aria-describedby="${id}-reste">${valeur.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
    <p class="aide" id="${id}-reste" aria-live="polite">${LONGUEUR_MAX_MESSAGE - valeur.length} caractères restants</p>`;
}

/** Met à jour le compteur à chaque frappe. */
export function brancherChampMessage(id) {
  const champ = document.getElementById(id);
  const reste = document.getElementById(`${id}-reste`);
  champ.addEventListener('input', () => {
    reste.textContent = `${LONGUEUR_MAX_MESSAGE - champ.value.length} caractères restants`;
  });
  return champ;
}
