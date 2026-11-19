// Photo d'illustration d'une boutique.
// Les visuels sont mutualisés : chaque boutique reçoit toujours le même.

const NOMBRE_PHOTOS = 4;

export function photoBoutique(boutique) {
  let somme = 0;
  for (const c of boutique.id) somme = (somme * 31 + c.charCodeAt(0)) % 9973;
  return `img/boutiques/boutique-${(somme % NOMBRE_PHOTOS) + 1}.jpg`;
}
