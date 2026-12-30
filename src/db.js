import pg from 'pg';
import { ARCHIVIO, REVISIONE, SOSTITUITE } from './frasi.js';

// Schema separato da "public": l'API pubblica di Supabase non lo espone. La RLS senza regole è una seconda barriera.
const SCHEMA = [
  `CREATE SCHEMA IF NOT EXISTS risposte`,
  `CREATE TABLE IF NOT EXISTS risposte.impostazioni (chiave TEXT PRIMARY KEY, valore TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS risposte.frasi (
    id TEXT PRIMARY KEY, lingua TEXT NOT NULL, tipo TEXT NOT NULL, tono TEXT NOT NULL, testo TEXT NOT NULL,
    ordine BIGINT GENERATED ALWAYS AS IDENTITY)`,
  // Ordine in cui le frasi sono state scelte: serve per alternare i toni e non ripetersi.
  `CREATE TABLE IF NOT EXISTS risposte.usi (
    n BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, frase_id TEXT NOT NULL, lingua TEXT NOT NULL, tipo TEXT NOT NULL, tono TEXT NOT NULL)`,
  // stato: da_approvare | in_coda | in_pubblicazione | pubblicata | ignorata | rimossa
  // origine: auto | manuale | google (risposta scritta direttamente su Google)
  `CREATE TABLE IF NOT EXISTS risposte.recensioni (
    id TEXT PRIMARY KEY, autore TEXT NOT NULL, stelle INTEGER NOT NULL, testo TEXT NOT NULL, lingua TEXT NOT NULL,
    creata TEXT NOT NULL, stato TEXT NOT NULL, stato_prima TEXT, risposta TEXT NOT NULL DEFAULT '', origine TEXT,
    motivo TEXT, errore TEXT, risposta_il TEXT, presa_il BIGINT)`,
  `CREATE INDEX IF NOT EXISTS recensioni_stato ON risposte.recensioni (stato, creata)`,
  ...['impostazioni', 'frasi', 'usi', 'recensioni'].map((t) => `ALTER TABLE risposte.${t} ENABLE ROW LEVEL SECURITY`),
];

/** Interfaccia unica: execute(sql | {sql, args}) e batch([...]) in transazione. I parametri si scrivono con "?". */
export function adatta({ query, transazione }) {
  const esegui = async (q, istruzione) => {
    const { sql, args = [] } = typeof istruzione === 'string' ? { sql: istruzione } : istruzione;
    let n = 0;
    const r = await q(sql.replace(/\?/g, () => `$${++n}`), args);
    return { rows: r.rows, rowsAffected: r.rowCount ?? r.affectedRows ?? 0 };
  };
  return {
    execute: (istruzione) => esegui(query, istruzione),
    transazione: (lavoro) => transazione((q) => lavoro((istruzione) => esegui(q, istruzione))),
    batch: (elenco) => transazione(async (q) => { for (const i of elenco) await esegui(q, i); }),
  };
}

/** Connessione a Supabase (o a qualunque Postgres). ca: certificato scaricato da Supabase, per verificare il server. */
export function connetti(stringa, ca) {
  if (!stringa) throw new Error('Manca DATABASE_URL: copia la stringa di connessione da Supabase (Connect > Transaction pooler).');
  const url = new URL(stringa);
  url.searchParams.delete('sslmode'); // altrimenti prevarrebbe sulla configurazione qui sotto
  const locale = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!locale && !ca) console.warn('DATABASE_CA non impostata: connessione cifrata, ma senza verifica del certificato del database.');
  const pool = new pg.Pool({
    connectionString: url.href, max: 3, connectionTimeoutMillis: 10000, idleTimeoutMillis: 10000,
    ssl: locale ? false : ca ? { ca: ca.replace(/\\n/g, '\n') } : { rejectUnauthorized: false },
  });
  pool.on('error', (e) => console.error('Connessione al database interrotta:', e.message));
  return adatta({
    query: (t, a) => pool.query(t, a),
    async transazione(lavoro) {
      const c = await pool.connect();
      let guasto;
      try {
        await c.query('BEGIN');
        await lavoro((t, a) => c.query(t, a));
        await c.query('COMMIT');
      } catch (e) {
        await c.query('ROLLBACK').catch((x) => { guasto = x; });
        throw e;
      } finally { c.release(guasto); }
    },
  });
}

const righeArchivio = () => Object.entries(ARCHIVIO).flatMap(([lingua, tipi]) => Object.entries(tipi).flatMap(([tipo, toni]) =>
  Object.entries(toni).flatMap(([tono, testi]) => testi.map((testo, i) => [`${lingua}-${tipo}-${tono}-${i + 1}`, lingua, tipo, tono, testo]))));

/** Porta nel database le frasi riscritte dopo l'installazione, senza toccare quelle modificate a mano. */
async function aggiorna(db) {
  if ((await leggi(db, 'revisione_frasi')) === REVISIONE) return;
  const nuove = new Map(righeArchivio().map(([id, , , , testo]) => [id, testo]));
  await db.batch([
    ...Object.entries(SOSTITUITE).flatMap(([id, vecchia]) => [
      { sql: 'UPDATE risposte.frasi SET testo=? WHERE id=? AND testo=?', args: [nuove.get(id), id, vecchia] },
      { sql: `UPDATE risposte.recensioni SET risposta=? WHERE risposta=? AND stato IN ('da_approvare','in_coda')`, args: [nuove.get(id), vecchia] },
    ]),
    scrivi('revisione_frasi', REVISIONE),
  ]);
}

/** Al primo avvio crea le tabelle e carica l'archivio di frasi; poi applica solo le revisioni dell'archivio. */
export async function prepara(db) {
  // Non to_regclass: può leggere una cache superata subito dopo l'attesa del blocco.
  const pronto = async (execute) => (await execute(`SELECT 1 FROM pg_catalog.pg_tables WHERE schemaname='risposte' AND tablename='recensioni'`)).rows.length > 0;
  if (!(await pronto(db.execute))) await crea(db, pronto);
  await aggiorna(db);
  return db;
}

async function crea(db, pronto) {
  const righe = righeArchivio();
  await db.transazione(async (execute) => {
    await execute('SELECT pg_advisory_xact_lock(727401)'); // un solo avvio alla volta
    if (await pronto(execute)) return;
    for (const sql of SCHEMA) await execute(sql);
    await execute({
      sql: `INSERT INTO risposte.frasi (id, lingua, tipo, tono, testo) VALUES ${righe.map(() => '(?,?,?,?,?)').join(',')}`,
      args: righe.flat(),
    });
  });
}

export async function leggi(db, chiave) {
  const r = await db.execute({ sql: 'SELECT valore FROM risposte.impostazioni WHERE chiave=?', args: [chiave] });
  return r.rows[0]?.valore ?? null;
}
export async function leggiTutte(db) {
  return Object.fromEntries((await db.execute('SELECT chiave, valore FROM risposte.impostazioni')).rows.map((r) => [r.chiave, r.valore]));
}
/** Istruzione da passare a execute() o batch(). */
export const scrivi = (chiave, valore) => ({
  sql: 'INSERT INTO risposte.impostazioni VALUES (?,?) ON CONFLICT(chiave) DO UPDATE SET valore=excluded.valore',
  args: [chiave, String(valore)],
});
