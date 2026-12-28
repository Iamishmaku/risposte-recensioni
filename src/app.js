// Applicazione web: riceve una Request e restituisce una Response (stesso codice in locale e su Vercel).
import { randomUUID } from 'node:crypto';
import { leggi, leggiTutte, scrivi } from './db.js';
import { LINGUE, TIPI, TONI } from './frasi.js';
import { creaGoogle, creaGoogleDemo, scambiaCodice, urlConsenso } from './google.js';
import { impostaAuto, impostaSede, nuovaProposta, pubblica, sincronizza } from './motore.js';
import { apriSigillo, cifra, decifra, sigilla, uguali } from './sicurezza.js';
import * as viste from './viste.js';

const GIORNI_SESSIONE = 14 * 86400;
const MAX_TENTATIVI = 10, BLOCCO = 15 * 60 * 1000;

export function creaApp({ db, env, google: googleFisso }) {
  if ((env.APP_PASSWORD ?? '').length < 12) throw new Error('APP_PASSWORD deve avere almeno 12 caratteri.');
  if ((env.SESSION_SECRET ?? '').length < 32) throw new Error('SESSION_SECRET deve avere almeno 32 caratteri.');
  const demo = env.DEMO === '1';
  const finto = googleFisso ?? (demo ? creaGoogleDemo() : null);
  const chiave = `${env.SESSION_SECRET}:${env.APP_PASSWORD}`; // cambiando password scadono le sessioni
  const clientId = env.GOOGLE_CLIENT_ID, clientSecret = env.GOOGLE_CLIENT_SECRET;
  const configurato = Boolean(finto || (clientId && clientSecret));
  let cache = {};

  async function google() {
    if (finto) return finto;
    const salvato = await leggi(db, 'google_token');
    if (!salvato || !configurato) throw new Error('Google non è collegato: vai nelle Impostazioni.');
    if (cache.salvato !== salvato)
      cache = { salvato, client: creaGoogle({ clientId, clientSecret, refreshToken: decifra(env.SESSION_SECRET, salvato) }) };
    return cache.client;
  }
  const controlla = async () => sincronizza(db, await google());

  async function preparaDemo() {
    if (demo && !(await leggi(db, 'sede'))) await impostaSede(db, (await finto.sedi())[0]);
  }

  async function gestisci(req) {
    const url = new URL(req.url);
    const via = url.pathname, post = req.method === 'POST';
    const base = (env.APP_URL || url.origin).replace(/\/$/, '');
    const sicuro = base.startsWith('https:') ? '; Secure' : '';
    const cookie = Object.fromEntries((req.headers.get('cookie') ?? '').split(/;\s*/).map((c) => c.split('=')));
    const biscotto = (nome, valore, eta) => `${nome}=${valore}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${eta}${sicuro}`;
    const vai = (dove, { ok, ko, cookie: c } = {}) => {
      const q = new URLSearchParams({ ...(ok && { ok }), ...(ko && { ko }) }).toString();
      const h = new Headers({ location: dove + (q ? (dove.includes('?') ? '&' : '?') + q : '') });
      for (const x of [c ?? []].flat()) h.append('set-cookie', x);
      return new Response(null, { status: 303, headers: h });
    };
    const html = (corpo, stato = 200) => new Response(corpo, { status: stato, headers: { 'content-type': 'text/html; charset=utf-8' } });

    if (via === '/api/cron') {
      if (!env.CRON_SECRET || !uguali(req.headers.get('authorization') ?? '', `Bearer ${env.CRON_SECRET}`)) return new Response('Non autorizzato', { status: 401 });
      try { return Response.json(await controlla()); } catch (e) { console.error('Controllo programmato:', e.message); return Response.json({ errore: e.message }, { status: 500 }); }
    }

    let form;
    if (post) {
      const origine = req.headers.get('origin');
      if (!origine || ![url.origin, new URL(base).origin].includes(origine)) return new Response('Origine non valida', { status: 403 });
      form = await req.formData();
    }
    const campo = (n) => String(form.get(n) ?? '');

    if (!apriSigillo(chiave, 'sessione', cookie.sessione)) {
      const mostra = (errore, stato) => html(viste.pagina({ titolo: 'Accedi', corpo: viste.login(), errore, demo }), stato);
      if (!(post && via === '/entra')) return via === '/' || via === '/entra' ? mostra() : vai('/');
      const [dal, n] = ((await leggi(db, 'tentativi')) ?? '0:0').split(':').map(Number);
      const recente = Date.now() - dal < BLOCCO;
      if (recente && n >= MAX_TENTATIVI) return mostra('Troppi tentativi. Riprova fra 15 minuti.', 429);
      if (!uguali(campo('password'), env.APP_PASSWORD)) {
        await db.execute(scrivi('tentativi', recente ? `${dal}:${n + 1}` : `${Date.now()}:1`));
        return mostra('Password errata.', 401);
      }
      await db.execute(scrivi('tentativi', '0:0'));
      return vai('/', { cookie: biscotto('sessione', sigilla(chiave, 'sessione', 'ok', GIORNI_SESSIONE), GIORNI_SESSIONE) });
    }

    const redirectUri = `${base}/google/ritorno`;
    if (post) {
      const id = form.get('id');
      switch (via) {
        case '/entra': return vai('/');
        case '/esci': return vai('/', { cookie: biscotto('sessione', '', 0) });
        case '/sincronizza': {
          const e = await controlla();
          return vai('/', { ok: `Controllo completato: ${e.nuove} nuove recensioni, ${e.pubblicate} risposte pubblicate.`, ko: e.errori ? 'Alcune risposte non sono state pubblicate: verranno ritentate al prossimo controllo.' : '' });
        }
        case '/pubblica': {
          const fatto = await pubblica(db, await google(), campo('id'), { testo: campo('testo'), da: 'da_approvare', origine: 'manuale' });
          return vai('/', fatto ? { ok: 'Risposta pubblicata su Google.' } : { ko: 'Questa recensione è già stata gestita.' });
        }
        case '/proponi':
          if (!(campo('lingua') in LINGUE)) break;
          await nuovaProposta(db, id, campo('lingua'));
          return vai('/');
        case '/ignora':
          await db.execute({ sql: `UPDATE risposte.recensioni SET stato='ignorata' WHERE id=? AND stato='da_approvare'`, args: [campo('id')] });
          return vai('/', { ok: 'Recensione archiviata senza risposta.' });
        case '/ripristina':
          await db.execute({ sql: `UPDATE risposte.recensioni SET stato='da_approvare' WHERE id=? AND stato='ignorata'`, args: [campo('id')] });
          return vai('/');
        case '/arretrate':
          await db.execute(`UPDATE risposte.recensioni SET stato='in_coda', origine='auto', motivo=NULL WHERE stato='da_approvare' AND stelle>=4 AND risposta<>''`);
          { const e = await controlla(); return vai('/', { ok: `${e.pubblicate} risposte pubblicate.`, ko: e.errori ? 'Alcune risposte non sono state pubblicate: verranno ritentate al prossimo controllo.' : '' }); }
        case '/auto': await impostaAuto(db, campo('attiva') === '1'); return vai('/impostazioni', { ok: 'Impostazione salvata.' });
        case '/lingua':
          if (!(campo('lingua') in LINGUE)) break;
          await db.execute(scrivi('lingua', campo('lingua')));
          return vai('/impostazioni', { ok: 'Lingua salvata.' });
        case '/sede': {
          const sede = (await (await google()).sedi()).find((s) => s.id === campo('sede'));
          if (!sede) break;
          await impostaSede(db, sede);
          return vai('/impostazioni', { ok: 'Sede salvata. Premi “Controlla ora” per leggere le recensioni.' });
        }
        case '/frasi/salva': case '/frasi/aggiungi': case '/frasi/elimina': {
          const lingua = campo('lingua'), tono = campo('tono'), testo = campo('testo').trim();
          if (!(lingua in LINGUE)) break;
          const dove = `/frasi?lingua=${lingua}`;
          if (via === '/frasi/elimina') await db.execute({ sql: 'DELETE FROM risposte.frasi WHERE id=?', args: [campo('id')] });
          else {
            if (!testo || testo.length > 1000 || !(tono in TONI)) return vai(dove, { ko: 'La frase è vuota o troppo lunga.' });
            if (via === '/frasi/salva') await db.execute({ sql: 'UPDATE risposte.frasi SET testo=?, tono=? WHERE id=?', args: [testo, tono, campo('id')] });
            else {
              if (!(campo('tipo') in TIPI)) break;
              await db.execute({ sql: 'INSERT INTO risposte.frasi (id, lingua, tipo, tono, testo) VALUES (?,?,?,?,?)', args: [randomUUID(), lingua, campo('tipo'), tono, testo] });
            }
          }
          return vai(dove, { ok: 'Archivio aggiornato.' });
        }
      }
      return new Response('Richiesta non valida', { status: 400 });
    }

    const n = async (dove) => Number((await db.execute(`SELECT count(*) AS n FROM risposte.recensioni WHERE ${dove}`)).rows[0].n);
    const mostra = async (titolo, corpo) => html(viste.pagina({
      titolo, corpo, attiva: via, demo, messaggio: url.searchParams.get('ok'), errore: url.searchParams.get('ko'), daApprovare: await n(`stato='da_approvare'`),
    }));
    switch (via) {
      case '/': return mostra('Da approvare', viste.approvazione({
        imp: await leggiTutte(db), inCoda: await n(`stato IN ('in_coda','in_pubblicazione')`), positive: await n(`stato='da_approvare' AND stelle>=4 AND risposta<>''`),
        righe: (await db.execute(`SELECT * FROM risposte.recensioni WHERE stato='da_approvare' ORDER BY stelle>=4, creata DESC LIMIT 100`)).rows,
      }));
      case '/storico': return mostra('Storico', viste.storico((await db.execute(`SELECT * FROM risposte.recensioni WHERE stato IN ('pubblicata','ignorata') ORDER BY creata DESC LIMIT 200`)).rows));
      case '/frasi': {
        const lingua = url.searchParams.get('lingua') in LINGUE ? url.searchParams.get('lingua') : 'it';
        return mostra('Frasi', viste.frasi({ lingua, righe: (await db.execute({ sql: 'SELECT * FROM risposte.frasi WHERE lingua=? ORDER BY tono DESC, ordine', args: [lingua] })).rows }));
      }
      case '/impostazioni': {
        const imp = await leggiTutte(db);
        const sedi = url.searchParams.has('sedi') ? await (await google()).sedi() : null;
        return mostra('Impostazioni', viste.impostazioni({ imp: { ...imp, collegato: Boolean(finto || imp.google_token) }, sedi, configurato, redirectUri }));
      }
      case '/google/collega': {
        if (finto || !configurato) return vai('/impostazioni', { ko: 'Collegamento non disponibile: manca la configurazione di Google.' });
        const state = randomUUID();
        return vai(urlConsenso({ clientId, redirectUri, state }), { cookie: biscotto('stato_google', sigilla(chiave, 'google', state, 600), 600) });
      }
      case '/google/ritorno': {
        const state = apriSigillo(chiave, 'google', cookie.stato_google), code = url.searchParams.get('code');
        if (!state || state !== url.searchParams.get('state') || !code) return vai('/impostazioni', { ko: 'Collegamento annullato o scaduto. Riprova.' });
        const t = await scambiaCodice({ clientId, clientSecret, redirectUri, code });
        if (!t.refresh_token) return vai('/impostazioni', { ko: 'Google non ha concesso l’accesso continuativo. Riprova.' });
        await db.execute(scrivi('google_token', cifra(env.SESSION_SECRET, t.refresh_token)));
        return vai('/impostazioni?sedi=1', { ok: 'Google collegato. Ora scegli la sede.', cookie: biscotto('stato_google', '', 0) });
      }
    }
    return vai('/');
  }

  const app = async (req) => {
    let res;
    try {
      await preparaDemo();
      res = await gestisci(req);
    } catch (e) {
      console.error(req.method, new URL(req.url).pathname, e.message);
      // Niente rinvio alla stessa pagina: se è quella a fallire, il browser girerebbe in tondo.
      const ritorno = new URL(req.url).pathname.match(/^\/(impostazioni|google|sede)/) ? '/impostazioni' : '/';
      res = new Response(null, { status: 303, headers: { location: `${ritorno}?${new URLSearchParams({ ko: e.message })}` } });
      if (req.method === 'GET' && ['/', '/storico', '/frasi'].includes(new URL(req.url).pathname))
        res = new Response('Errore interno. Controlla i log del server.', { status: 500 });
    }
    res.headers.set('content-security-policy', "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    res.headers.set('x-content-type-options', 'nosniff');
    res.headers.set('referrer-policy', 'same-origin');
    res.headers.set('cache-control', 'no-store');
    return res;
  };
  app.controlla = controlla;
  return app;
}
