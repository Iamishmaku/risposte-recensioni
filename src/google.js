// Google Business Profile: accesso OAuth, elenco recensioni, pubblicazione della risposta. API gratuite.
import { testoOriginale } from './lingua.js';

const STELLE = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
export const MAX_BYTE = 4096;

export class ErroreGoogle extends Error {
  constructor(messaggio, stato) { super(messaggio); this.stato = stato; }
}

export function urlConsenso({ clientId, redirectUri, state }) {
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: 'code', state,
    scope: 'https://www.googleapis.com/auth/business.manage', access_type: 'offline', prompt: 'consent',
  });
}

async function token(parametri) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams(parametri), signal: AbortSignal.timeout(15000),
  });
  const dati = await r.json().catch(() => ({}));
  if (dati.error === 'invalid_grant') throw new ErroreGoogle('Il collegamento con Google è scaduto o è stato revocato: ricollega l’account dalle Impostazioni.', 401);
  if (!r.ok) throw new ErroreGoogle(`Accesso a Google non riuscito (${dati.error ?? r.status}).`, r.status);
  return dati;
}

export const scambiaCodice = ({ clientId, clientSecret, redirectUri, code }) =>
  token({ client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, code, grant_type: 'authorization_code' });

export function creaGoogle({ clientId, clientSecret, refreshToken }) {
  let accesso;
  async function chiama(url, opzioni = {}) {
    if (!accesso || accesso.scade < Date.now()) {
      const t = await token({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' });
      accesso = { valore: t.access_token, scade: Date.now() + (t.expires_in - 60) * 1000 };
    }
    const r = await fetch(url, {
      ...opzioni, signal: AbortSignal.timeout(20000),
      headers: { authorization: `Bearer ${accesso.valore}`, 'content-type': 'application/json' },
    });
    const dati = await r.json().catch(() => ({}));
    if (r.ok) return dati;
    if (r.status === 429) throw new ErroreGoogle('Google ha rifiutato la richiesta per limite di quota. Se succede sempre, l’accesso alle API Business Profile non è ancora stato approvato.', 429);
    throw new ErroreGoogle(`Google ha risposto con errore ${r.status}: ${dati.error?.message ?? 'nessun dettaglio'}`, r.status);
  }
  async function pagine(url, campo) {
    const tutti = [];
    let pagina = '';
    do {
      const u = new URL(url);
      if (pagina) u.searchParams.set('pageToken', pagina);
      const d = await chiama(u);
      tutti.push(...(d[campo] ?? []));
      pagina = d.nextPageToken;
    } while (pagina);
    return tutti;
  }
  return {
    async sedi() {
      const account = await pagine('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', 'accounts');
      const elenco = [];
      for (const a of account) {
        const l = await pagine(`https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations?readMask=name,title&pageSize=100`, 'locations');
        elenco.push(...l.map((s) => ({ id: `${a.name}/${s.name}`, nome: s.title })));
      }
      return elenco;
    },
    async recensioni(sede) {
      const r = await pagine(`https://mybusiness.googleapis.com/v4/${sede}/reviews?pageSize=50`, 'reviews');
      return r.filter((x) => STELLE[x.starRating]).map((x) => ({
        id: `${sede}/reviews/${x.reviewId}`,
        autore: x.reviewer?.displayName || 'Utente Google',
        stelle: STELLE[x.starRating],
        testo: testoOriginale(x.comment),
        creata: x.createTime,
        risposta: x.reviewReply ? { testo: x.reviewReply.comment ?? '', il: x.reviewReply.updateTime } : null,
      }));
    },
    async rispondi(id, testo) {
      const r = await chiama(`https://mybusiness.googleapis.com/v4/${id}/reply`, { method: 'PUT', body: JSON.stringify({ comment: testo }) });
      return r.updateTime ?? new Date().toISOString();
    },
  };
}

/** Google finto con recensioni inventate, per provare il pannello senza account. Non pubblica nulla. */
export function creaGoogleDemo() {
  const esempi = [
    [5, 'Pizza buonissima e personale gentile!', 'Anna (esempio)'], [5, '', 'Marco (esempio)'],
    [4, 'Sehr leckere Pizza, nettes Personal.', 'Jonas (esempio)'], [5, 'Best pizza in town, will come back!', 'Emily (esempio)'],
    [1, 'Abbiamo aspettato più di un’ora e la pizza era fredda.', 'Luca (esempio)'],
    [3, 'Das Essen war in Ordnung, aber der Service sehr langsam.', 'Sabine (esempio)'],
    [2, 'The staff was rude and the table was dirty.', 'Oliver (esempio)'], [5, 'Výborná pizza, příjemná obsluha', 'Petra (esempio)'],
  ];
  const elenco = esempi.map(([stelle, testo, autore], i) => ({
    id: `accounts/demo/locations/demo/reviews/${i + 1}`, autore, stelle, testo,
    creata: new Date(Date.now() + 60000 - i * 1000).toISOString(), risposta: null,
  }));
  return {
    sedi: async () => [{ id: 'accounts/demo/locations/demo', nome: 'Attività dimostrativa' }],
    recensioni: async () => elenco,
    rispondi: async () => new Date().toISOString(),
  };
}
