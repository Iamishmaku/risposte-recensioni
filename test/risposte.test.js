import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVIO, LINGUE, SOSTITUITE } from '../src/frasi.js';
import { prepara } from '../src/db.js';
import { riconosciLingua, testoOriginale } from '../src/lingua.js';
import { dbLocale } from './pglite.js';
import { impostaAuto, impostaSede, nuovaProposta, pubblica, scegliFrase, sincronizza } from '../src/motore.js';
import { creaApp } from '../src/app.js';
import { creaGoogle } from '../src/google.js';
import { cifra, decifra } from '../src/sicurezza.js';

const SEDE = { id: 'accounts/1/locations/2', nome: 'Prova' };
const futuro = (i = 0) => new Date(Date.now() + 60000 + i * 1000).toISOString();
const rec = (n, stelle, testo = '', altro = {}) => ({ id: `${SEDE.id}/reviews/${n}`, autore: 'A', stelle, testo, creata: futuro(n), risposta: null, ...altro });
async function scena(recensioni, rispondi) {
  const db = await dbLocale();
  await impostaSede(db, SEDE);
  const inviate = [];
  const google = {
    sedi: async () => [SEDE], recensioni: async () => google.elenco, elenco: recensioni,
    rispondi: rispondi ?? (async (id, testo) => { inviate.push({ id, testo }); return new Date().toISOString(); }),
  };
  const riga = async (n) => (await db.execute({ sql: 'SELECT * FROM risposte.recensioni WHERE id=?', args: [`${SEDE.id}/reviews/${n}`] })).rows[0];
  return { db, google, inviate, riga };
}

test('archivio completo in ogni lingua, senza doppioni', () => {
  assert.deepEqual(Object.keys(ARCHIVIO).sort(), Object.keys(LINGUE).sort());
  for (const tipi of Object.values(ARCHIVIO)) for (const tipo of ['positiva', 'neutra', 'negativa']) {
    const { formale, cordiale } = tipi[tipo];
    assert.ok(formale.length >= 2 && cordiale.length >= 2);
    assert.equal(new Set([...formale, ...cordiale]).size, formale.length + cordiale.length);
  }
});

test('riconosce la lingua anche su testi brevi', () => {
  for (const [l, t] of [['it', 'Ottima pizza!'], ['it', 'Consigliato'], ['en', 'Terrible service'], ['de', 'Nettes Personal'], ['fr', 'Très bon'], ['es', 'Muy buena pizza'],
    ['nl', 'Lekker gegeten'], ['pl', 'Bardzo dobra pizza'], ['cs', 'Výborná pizza, příjemná obsluha'], ['sk', 'Výborná pizza, príjemná obsluha'],
    ['en', 'Очень вкусная пицца'], ['en', 'A comida estava muito boa e o atendimento foi excelente, voltaremos com certeza'], ['it', ''], ['it', '👍👍'], ['it', '10/10']])
    assert.equal(riconosciLingua(t), l, t);
  assert.equal(riconosciLingua('', 'de'), 'de');
});

test('usa il testo originale, non la traduzione di Google', () => {
  assert.equal(testoOriginale('(Translated by Google) Very good\n\n(Original)\nSehr gut'), 'Sehr gut');
  assert.equal(testoOriginale('Sehr gut\n\n(Translated by Google)\nVery good'), 'Sehr gut');
  assert.equal(testoOriginale(undefined), '');
});

test('alterna i toni e non ripete le frasi recenti', () => {
  for (const [lingua, distanza] of [['it', 10], ['fr', 5]]) {
    const frasi = Object.entries(ARCHIVIO[lingua].positiva).flatMap(([tono, tt]) => tt.map((testo, i) => ({ id: tono + i, tono, testo })));
    const usi = [];
    for (let i = 0; i < 500; i++) {
      const f = scegliFrase(frasi, usi);
      assert.notEqual(f.tono, usi[0]?.tono);
      assert.ok(!usi.slice(0, distanza).some((u) => u.frase_id === f.id));
      usi.unshift({ frase_id: f.id, tono: f.tono });
    }
    assert.equal(new Set(usi.map((u) => u.frase_id)).size, frasi.length);
  }
  assert.equal(scegliFrase([], []), null);
  assert.equal(scegliFrase([{ id: 'x', tono: 'formale' }], [{ frase_id: 'x', tono: 'formale' }], { escludi: 'x' }).id, 'x');
});

test('pubblica da sola solo le recensioni da 4 e 5 stelle, nella lingua giusta', async () => {
  const { db, google, inviate, riga } = await scena([rec(1, 5, 'Sehr leckere Pizza'), rec(2, 4), rec(3, 3, 'Così così, niente di speciale'), rec(4, 2), rec(5, 1, 'Terrible service')]);
  assert.deepEqual(await sincronizza(db, google), { nuove: 5, pubblicate: 2, errori: 0 });
  assert.deepEqual(inviate.map((x) => x.id.at(-1)), ['1', '2']);
  assert.ok(Object.values(ARCHIVIO.de.positiva).flat().includes(inviate[0].testo));
  for (const n of [3, 4, 5]) assert.equal((await riga(n)).stato, 'da_approvare');
  assert.ok(Object.values(ARCHIVIO.it.neutra).flat().includes((await riga(3)).risposta));
  assert.ok(Object.values(ARCHIVIO.en.negativa).flat().includes((await riga(5)).risposta));
  await sincronizza(db, google);
  assert.equal(inviate.length, 2, 'nessuna doppia pubblicazione');
});

test('le positive precedenti all’attivazione aspettano l’approvazione; quelle già risposte non si toccano', async () => {
  const { db, google, inviate, riga } = await scena([rec(1, 5, '', { creata: '2020-01-01T00:00:00Z' }), rec(2, 5, '', { risposta: { testo: 'Grazie!', il: futuro() } })]);
  await sincronizza(db, google);
  assert.equal(inviate.length, 0);
  assert.equal((await riga(1)).stato, 'da_approvare');
  assert.equal((await riga(2)).origine, 'google');
});

test('con l’automatico disattivato non pubblica nulla', async () => {
  const { db, google, inviate } = await scena([rec(1, 5)]);
  await impostaAuto(db, false);
  await sincronizza(db, google);
  assert.equal(inviate.length, 0);
});

test('approvazione manuale con testo modificato, una volta sola', async () => {
  const { db, google, inviate, riga } = await scena([rec(1, 1)]);
  await sincronizza(db, google);
  const id = (await riga(1)).id;
  const dati = { testo: '  Testo mio  ', da: 'da_approvare', origine: 'manuale' };
  await assert.rejects(pubblica(db, google, id, { ...dati, testo: ' ' }));
  const esiti = await Promise.all([pubblica(db, google, id, dati), pubblica(db, google, id, dati)]);
  assert.deepEqual(esiti.sort(), [false, true]);
  assert.deepEqual(inviate, [{ id, testo: 'Testo mio' }]);
});

test('se Google fallisce la risposta resta in coda e viene ritentata uguale', async () => {
  let guasto = true; const testi = [];
  const { db, google, riga } = await scena([rec(1, 5)], async (_, t) => { testi.push(t); if (guasto) throw new Error('giù'); return futuro(); });
  assert.equal((await sincronizza(db, google)).errori, 1);
  assert.equal((await riga(1)).stato, 'in_coda');
  guasto = false;
  assert.equal((await sincronizza(db, google)).pubblicate, 1);
  assert.equal(testi[0], testi[1]);
});

test('da 5 stelle a 1: torna in approvazione e resta lì', async () => {
  const { db, google, riga } = await scena([rec(1, 5)]);
  await sincronizza(db, google);
  const r = await riga(1);
  google.elenco = [rec(1, 1, 'Ho cambiato idea', { risposta: { testo: r.risposta, il: r.risposta_il } })];
  await sincronizza(db, google); await sincronizza(db, google);
  assert.equal((await riga(1)).stato, 'da_approvare');
});

test('risposta scritta su Google o recensione eliminata: esce dall’approvazione', async () => {
  const { db, google, riga } = await scena([rec(1, 1), rec(2, 2)]);
  await sincronizza(db, google);
  google.elenco = [rec(1, 1, '', { risposta: { testo: 'Fatto a mano', il: futuro() } })];
  await sincronizza(db, google);
  assert.equal((await riga(1)).risposta, 'Fatto a mano');
  assert.equal((await riga(2)).stato, 'rimossa');
});

test('propone un’altra frase, anche in un’altra lingua', async () => {
  const { db, google, riga } = await scena([rec(1, 1)]);
  await sincronizza(db, google);
  const prima = await riga(1);
  await nuovaProposta(db, prima.id, 'it');
  assert.notEqual((await riga(1)).risposta, prima.risposta);
  await nuovaProposta(db, prima.id, 'de');
  assert.ok(Object.values(ARCHIVIO.de.negativa).flat().includes((await riga(1)).risposta));
});

test('client Google: paginazione, conversione e pubblicazione', async (t) => {
  const chiamate = [];
  t.mock.method(globalThis, 'fetch', async (u, o = {}) => {
    u = String(u); chiamate.push({ u, o });
    if (u.includes('oauth2')) return Response.json({ access_token: 'tok', expires_in: 3600 });
    if (o.method === 'PUT') return Response.json({ comment: 'Ciao', updateTime: '2026-01-01T00:00:00Z' });
    const n = u.includes('pageToken=due') ? 2 : 1;
    return Response.json({ reviews: [{ reviewId: `r${n}`, starRating: 'FIVE', createTime: '2026-01-01T00:00:00Z', reviewer: {} }], ...(n === 1 && { nextPageToken: 'due' }) });
  });
  const g = creaGoogle({ clientId: 'c', clientSecret: 's', refreshToken: 'r' });
  const r = await g.recensioni(SEDE.id);
  assert.deepEqual(r.map((x) => [x.id, x.stelle]), [[`${SEDE.id}/reviews/r1`, 5], [`${SEDE.id}/reviews/r2`, 5]]);
  assert.equal(await g.rispondi(r[0].id, 'Ciao'), '2026-01-01T00:00:00Z');
  const put = chiamate.at(-1);
  assert.equal(put.u, `https://mybusiness.googleapis.com/v4/${SEDE.id}/reviews/r1/reply`);
  assert.equal(put.o.body, '{"comment":"Ciao"}');
  assert.equal(chiamate.filter((c) => c.u.includes('oauth2')).length, 1);
});

test('pannello: accesso, origine, cron e testo ostile', async () => {
  const { db, google, inviate, riga } = await scena([rec(1, 1, '<script>alert(1)</script>')]);
  const env = { APP_PASSWORD: 'password-di-prova', SESSION_SECRET: 'x'.repeat(40), CRON_SECRET: 'segreto' };
  const app = creaApp({ db, env, google });
  const U = 'http://localhost:3000';
  const invia = (via, dati, h = {}) => app(new Request(U + via, { method: 'POST', body: new URLSearchParams(dati), headers: { origin: U, ...h } }));
  assert.equal((await app(new Request(U + '/api/cron'))).status, 401);
  assert.equal((await app(new Request(U + '/api/cron', { headers: { authorization: 'Bearer segreto' } }))).status, 200);
  assert.equal((await app(new Request(U + '/storico'))).headers.get('location'), '/');
  assert.equal((await invia('/entra', { password: 'no' })).status, 401);
  const cookie = (await invia('/entra', { password: env.APP_PASSWORD })).headers.get('set-cookie').split(';')[0];
  const casa = await (await app(new Request(U + '/', { headers: { cookie } }))).text();
  assert.ok(casa.includes('Pubblica su Google') && !casa.includes('<script>'));
  const id = (await riga(1)).id;
  await invia('/pubblica', { id, testo: 'x' });
  assert.equal((await invia('/pubblica', { id, testo: 'x' }, { cookie, origin: 'https://male.example' })).status, 403);
  assert.equal(inviate.length, 0);
  await invia('/pubblica', { id, testo: 'Ci dispiace' }, { cookie });
  assert.equal(inviate[0].testo, 'Ci dispiace');
  for (const via of ['/', '/storico', '/frasi?lingua=de', '/impostazioni?sedi=1']) assert.equal((await app(new Request(U + via, { headers: { cookie } }))).status, 200);
  for (let i = 0; i < 10; i++) await invia('/entra', { password: 'no' });
  assert.equal((await invia('/entra', { password: env.APP_PASSWORD })).status, 429);
});

test('il token di Google è cifrato', () => {
  const c = cifra('segreto', 'token');
  assert.ok(!c.includes('token'));
  assert.equal(decifra('segreto', c), 'token');
  assert.throws(() => decifra('altro', c));
});

test('nessuna frase invita a contattare o parla di un team', () => {
  const vietate = /contatt|contact|kontakt|contactar|contacter|team|équipe|equipo|zespoł|týmu|tímu|personal|staff|personale|personnel|personeel|get in touch|de vive voix|en persona|di persona|persönlich/i;
  for (const testo of Object.values(ARCHIVIO).flatMap((t) => Object.values(t).flatMap((x) => Object.values(x).flat())))
    assert.doesNotMatch(testo, vietate);
});

test('aggiorna le frasi già nel database, senza toccare quelle modificate a mano', async () => {
  const { db, google, riga } = await scena([rec(1, 1)]);
  await sincronizza(db, google);
  const [[a, vecchiaA], [b]] = Object.entries(SOSTITUITE);
  const testo = async (id) => (await db.execute({ sql: 'SELECT testo FROM risposte.frasi WHERE id=?', args: [id] })).rows[0].testo;
  const nuovaA = await testo(a);
  await db.batch([
    { sql: 'UPDATE risposte.frasi SET testo=? WHERE id=?', args: [vecchiaA, a] },
    { sql: 'UPDATE risposte.frasi SET testo=? WHERE id=?', args: ['Scritta da me', b] },
    { sql: 'UPDATE risposte.recensioni SET risposta=? WHERE id=?', args: [vecchiaA, (await riga(1)).id] },
    `DELETE FROM risposte.impostazioni WHERE chiave='revisione_frasi'`,
  ]);
  await prepara(db);
  assert.equal(await testo(a), nuovaA);
  assert.equal(await testo(b), 'Scritta da me');
  assert.equal((await riga(1)).risposta, nuovaA);
});
