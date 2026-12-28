// Riconoscimento della lingua in locale, con la libreria gratuita "eld". Nessuna chiamata di rete.
import { eld } from 'eld/small';
import { LINGUE } from './frasi.js';

// Google può aggiungere la traduzione automatica al testo: conta solo l'originale.
export function testoOriginale(commento) {
  const t = (commento ?? '').trim();
  const originale = t.match(/\(Original\)\s*([\s\S]*)$/);
  if (originale && t.startsWith('(Translated by Google)')) return originale[1].trim();
  return t.split(/\n\s*\(Translated by Google\)/)[0].trim();
}

/** Lingua fra quelle dell'archivio. Lingua straniera non prevista: inglese. Testo assente o illeggibile: predefinita. */
export function riconosciLingua(testo, predefinita = 'it') {
  const lettere = (testo ?? '').match(/\p{L}/gu) ?? [];
  if (lettere.length < 3) return predefinita;
  if (lettere.filter((c) => !/\p{Script=Latin}/u.test(c)).length > lettere.length / 2) return 'en';
  const esito = eld.detect(testo);
  if (esito.language in LINGUE) return esito.language;
  // Su testi lunghi il risultato è affidabile: è davvero un'altra lingua.
  if (lettere.length >= 25 && esito.isReliable()) return 'en';
  const migliore = Object.entries(esito.getScores()).filter(([l]) => l in LINGUE).sort((a, b) => b[1] - a[1])[0];
  return migliore ? migliore[0] : predefinita;
}
