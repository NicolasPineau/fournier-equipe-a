// Conversion entre l'heure locale d'une boutique et le TGS.
//
// Le point de départ est la route horloge de l'API : décalage de la boutique
// par rapport au TGS et heure TGS courante. Sur Mars, le sol dure
// 24 h 39 min 35 s : le décalage dérive d'environ 39 minutes par jour
// terrestre, et cette dérive est prise en compte.

const MINUTE = 60_000;
const RAPPORT_SOL = 1.0274912517;
const DERIVE_MARS = 1 / RAPPORT_SOL - 1; // minutes de décalage par minute écoulée

function ramener(decalage) {
  return ((((decalage + 720) % 1440) + 1440) % 1440) - 720;
}

/**
 * Prépare les conversions pour une boutique.
 * `h` est la réponse de GET /boutiques/:id/horloge.
 */
export function referentiel(boutique, h) {
  const maintenant = Date.parse(h.tgs);
  const martien = boutique.fuseau === 'martien';

  /** Décalage (minutes) valable à l'instant TGS `ms`. */
  function decalage(ms) {
    if (!martien) return h.decalage_minutes;
    return ramener(Math.round(h.decalage_minutes + ((ms - maintenant) / MINUTE) * DERIVE_MARS));
  }

  /** Instant TGS → { date: 'AAAA-MM-JJ', minutes: minutes depuis minuit locales }. */
  function versLocal(ms) {
    const local = new Date(ms + decalage(ms) * MINUTE);
    return {
      date: local.toISOString().slice(0, 10),
      minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    };
  }

  /** Date et heure locales → instant TGS (ms). */
  function versTgs(date, minutes) {
    const local = Date.parse(`${date}T00:00:00Z`) + minutes * MINUTE;
    let ms = local - decalage(local) * MINUTE;
    for (let i = 0; i < 4; i++) ms = local - decalage(ms) * MINUTE;
    return Math.round(ms / MINUTE) * MINUTE;
  }

  return { maintenant, decalage, versLocal, versTgs };
}

/** « 2187-12-21 » + n jours */
export function ajouterJours(date, n) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Jour de la semaine (« lundi »…) d'une date « AAAA-MM-JJ ». */
export function jourSemaine(date) {
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  return JOURS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}
