import { createHash, createHmac, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

const hash = (v) => createHash('sha256').update(String(v)).digest();
export const uguali = (a, b) => timingSafeEqual(hash(a), hash(b));

const firma = (chiave, dato) => createHmac('sha256', chiave).update(dato).digest('base64url');
/** Valore firmato con scadenza, da mettere in un cookie. */
export function sigilla(chiave, uso, valore, secondi) {
  const corpo = `${Math.floor(Date.now() / 1000) + secondi}.${valore}`;
  return `${corpo}.${firma(chiave, `${uso}.${corpo}`)}`;
}
export function apriSigillo(chiave, uso, sigillo) {
  const [scade, valore, f] = (sigillo ?? '').split('.');
  if (!f || !uguali(f, firma(chiave, `${uso}.${scade}.${valore}`)) || Number(scade) < Date.now() / 1000) return null;
  return valore;
}

export function cifra(segreto, testo) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', hash(`cifra:${segreto}`), iv);
  return Buffer.concat([iv, c.update(testo, 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
}
export function decifra(segreto, dato) {
  const b = Buffer.from(dato, 'base64');
  const d = createDecipheriv('aes-256-gcm', hash(`cifra:${segreto}`), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8');
}
