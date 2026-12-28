// Scelta delle frasi, sincronizzazione e pubblicazione.
import { riconosciLingua } from './lingua.js';
import { leggiTutte, scrivi } from './db.js';
import { MAX_BYTE } from './google.js';

const NON_RIPETERE = 10; // la stessa frase non torna nelle ultime 10 risposte (meno, se l'archivio è piccolo)
const PRESA_SCADUTA = 10 * 60 * 1000;

export const tipoDi = (stelle) => (stelle >= 4 ? 'positiva' : stelle === 3 ? 'neutra' : 'negativa');

/**
 * Sceglie a caso una frase: tono opposto all'ultima usata, escluse quelle usate di recente.
 * recenti: usi della stessa lingua e tipo, dal più nuovo. escludi: id da non riproporre.
 */
export function scegliFrase(frasi, recenti, { escludi, caso = Math.random } = {}) {
  let pool = frasi.filter((f) => f.id !== escludi);
  if (!pool.length) pool = frasi;
  if (!pool.length) return null;
  const quante = Math.min(NON_RIPETERE, Math.ceil(frasi.length * 0.65), frasi.length - 1);
  const usate = new Set(recenti.slice(0, quante).map((u) => u.frase_id));
  const fresche = pool.filter((f) => !usate.has(f.id));
  if (fresche.length) pool = fresche;
  const altroTono = pool.filter((f) => f.tono !== recenti[0]?.tono);
  if (altroTono.length) pool = altroTono;
  return pool[Math.floor(caso() * pool.length)];
}

/** Carica l'archivio una volta sola e tiene il conto delle scelte fatte nel frattempo. */
async function caricaArchivio(db) {
  const frasi = (await db.execute('SELECT * FROM risposte.frasi')).rows;
  const usi = (await db.execute('SELECT * FROM risposte.usi ORDER BY n DESC LIMIT 1000')).rows.map((r) => ({ ...r }));
  return (lingua, tipo, escludi) => {
    const stessi = (x) => x.lingua === lingua && x.tipo === tipo;
    const frase = scegliFrase(frasi.filter(stessi), usi.filter(stessi), { escludi });
    if (!frase) return { testo: '', sql: [] };
    const uso = { frase_id: frase.id, lingua, tipo, tono: frase.tono };
    usi.unshift(uso);
    return {
      testo: frase.testo,
      sql: [{ sql: 'INSERT INTO risposte.usi (frase_id, lingua, tipo, tono) VALUES (?,?,?,?)', args: [frase.id, lingua, tipo, frase.tono] }],
    };
  };
}

export async function nuovaProposta(db, id, lingua) {
  const r = (await db.execute({ sql: 'SELECT * FROM risposte.recensioni WHERE id=?', args: [id] })).rows[0];
  if (!r) return;
  const attuale = (await db.execute({
    sql: 'SELECT id FROM risposte.frasi WHERE testo=? AND lingua=? AND tipo=?', args: [r.risposta, lingua, tipoDi(r.stelle)],
  })).rows[0]?.id;
  const { testo, sql } = (await caricaArchivio(db))(lingua, tipoDi(r.stelle), attuale);
  await db.batch([...sql, {
    sql: `UPDATE risposte.recensioni SET risposta=?, lingua=? WHERE id=? AND stato='da_approvare'`, args: [testo, lingua, id],
  }]);
}

/** Pubblica una risposta. La presa in carico atomica evita che due esecuzioni pubblichino insieme. */
export async function pubblica(db, google, id, { testo, da, origine }) {
  const pulito = testo.trim();
  if (!pulito) throw new Error('La risposta è vuota.');
  if (Buffer.byteLength(pulito) > MAX_BYTE) throw new Error('La risposta è troppo lunga per Google.');
  const presa = await db.execute({
    sql: `UPDATE risposte.recensioni SET stato_prima=stato, stato='in_pubblicazione', risposta=?, origine=?, presa_il=?, errore=NULL WHERE id=? AND stato=?`,
    args: [pulito, origine, Date.now(), id, da],
  });
  if (!presa.rowsAffected) return false;
  let il;
  try {
    il = await google.rispondi(id, pulito);
  } catch (e) {
    await db.execute({ sql: `UPDATE risposte.recensioni SET stato=stato_prima, errore=? WHERE id=? AND stato='in_pubblicazione'`, args: [e.message, id] });
    throw e;
  }
  await db.execute({ sql: `UPDATE risposte.recensioni SET stato='pubblicata', risposta_il=?, motivo=NULL WHERE id=?`, args: [il, id] });
  return true;
}

/** Legge le recensioni da Google, prepara le risposte e pubblica quelle in coda. */
export async function sincronizza(db, google, { tempoMassimo = 40000 } = {}) {
  const inizio = Date.now();
  const imp = await leggiTutte(db);
  if (!imp.sede) throw new Error('Prima collega Google e scegli la sede nelle Impostazioni.');
  const auto = imp.auto !== '0';

  await db.execute({
    sql: `UPDATE risposte.recensioni SET stato=stato_prima WHERE stato='in_pubblicazione' AND presa_il<?`, args: [Date.now() - PRESA_SCADUTA],
  });
  const remote = await google.recensioni(imp.sede);
  const locali = new Map((await db.execute('SELECT * FROM risposte.recensioni')).rows.map((r) => [r.id, r]));
  const scegli = await caricaArchivio(db);
  const sql = [];
  let nuove = 0;

  // Dalla più vecchia: l'alternanza segue l'ordine in cui le recensioni sono arrivate.
  for (const r of [...remote].sort((a, b) => a.creata.localeCompare(b.creata))) {
    const l = locali.get(r.id);
    const tipo = tipoDi(r.stelle);
    const lingua = riconosciLingua(r.testo, imp.lingua ?? 'it');

    if (!l) {
      nuove++;
      let stato = 'da_approvare', risposta = '', origine = null, motivo = null;
      if (r.risposta) {
        [stato, risposta, origine] = ['pubblicata', r.risposta.testo, 'google'];
      } else {
        const p = scegli(lingua, tipo);
        risposta = p.testo;
        sql.push(...p.sql);
        if (tipo === 'positiva') {
          if (!risposta) motivo = 'Nessuna frase in archivio per questa lingua';
          else if (!auto) motivo = 'Pubblicazione automatica disattivata';
          else if (Date.parse(r.creata) < Date.parse(imp.auto_dal)) motivo = 'Ricevuta prima dell’attivazione';
          else [stato, origine] = ['in_coda', 'auto'];
        }
      }
      sql.push({
        sql: `INSERT INTO risposte.recensioni (id, autore, stelle, testo, lingua, creata, stato, risposta, origine, motivo, risposta_il)
              VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
        args: [r.id, r.autore, r.stelle, r.testo, lingua, r.creata, stato, risposta, origine, motivo, r.risposta?.il ?? null],
      });
      continue;
    }

    if (l.stato === 'in_pubblicazione') continue;
    const inAttesa = l.stato === 'da_approvare' || l.stato === 'in_coda';
    // Risposta scritta su Google nel frattempo: non va sovrascritta.
    if (inAttesa && r.risposta && (!l.risposta_il || Date.parse(r.risposta.il) > Date.parse(l.risposta_il))) {
      sql.push({
        sql: `UPDATE risposte.recensioni SET stato='pubblicata', origine='google', risposta=?, risposta_il=?, motivo=NULL, errore=NULL, stelle=?, testo=? WHERE id=? AND stato=?`,
        args: [r.risposta.testo, r.risposta.il, r.stelle, r.testo, r.id, l.stato],
      });
      continue;
    }
    const cambiata = l.stelle !== r.stelle || l.testo !== r.testo;
    if (!cambiata && l.stato !== 'rimossa') continue;

    // Il cliente ha modificato la recensione (o è ricomparsa).
    if (l.stato === 'pubblicata' && tipo === 'positiva') {
      sql.push({ sql: 'UPDATE risposte.recensioni SET stelle=?, testo=? WHERE id=?', args: [r.stelle, r.testo, r.id] });
      continue;
    }
    const p = scegli(lingua, tipo);
    const restaInCoda = l.stato === 'in_coda' && tipo === 'positiva' && p.testo;
    sql.push(...p.sql, {
      sql: `UPDATE risposte.recensioni SET stato=?, origine=?, stelle=?, testo=?, lingua=?, risposta=?, motivo=?, errore=NULL WHERE id=? AND stato=?`,
      args: [restaInCoda ? 'in_coda' : 'da_approvare', restaInCoda ? 'auto' : null, r.stelle, r.testo, lingua, p.testo,
        l.stato === 'pubblicata' ? 'Modificata dal cliente: la nuova risposta sostituirà quella già pubblicata' : 'Modificata dal cliente',
        r.id, l.stato],
    });
  }

  const presenti = new Set(remote.map((r) => r.id));
  for (const l of locali.values())
    if (!presenti.has(l.id) && ['da_approvare', 'in_coda'].includes(l.stato))
      sql.push({ sql: `UPDATE risposte.recensioni SET stato='rimossa' WHERE id=? AND stato=?`, args: [l.id, l.stato] });
  if (sql.length) await db.batch(sql);

  const coda = (await db.execute(`SELECT id, risposta FROM risposte.recensioni WHERE stato='in_coda' ORDER BY creata`)).rows;
  let pubblicate = 0, errori = 0;
  for (const r of coda) {
    if (Date.now() - inizio > tempoMassimo) break; // il resto al prossimo controllo
    try {
      if (await pubblica(db, google, r.id, { testo: r.risposta, da: 'in_coda', origine: 'auto' })) pubblicate++;
    } catch (e) {
      errori++;
      if ([401, 403, 429].includes(e.stato)) break; // riguarda tutte: inutile insistere
    }
  }
  await db.execute(scrivi('ultimo_controllo', new Date().toISOString()));
  return { nuove, pubblicate, errori };
}

export async function impostaAuto(db, attiva) {
  const sql = [scrivi('auto', attiva ? '1' : '0')];
  if (attiva) sql.push(scrivi('auto_dal', new Date().toISOString()));
  else sql.push(`UPDATE risposte.recensioni SET stato='da_approvare', origine=NULL, motivo='Pubblicazione automatica disattivata' WHERE stato='in_coda'`);
  await db.batch(sql);
}

export async function impostaSede(db, sede) {
  await db.batch([
    scrivi('sede', sede.id), scrivi('sede_nome', sede.nome), scrivi('auto_dal', new Date().toISOString()),
    { sql: `UPDATE risposte.recensioni SET stato='rimossa' WHERE stato IN ('da_approvare','in_coda') AND substr(id,1,?)<>?`, args: [sede.id.length + 1, sede.id + '/'] },
  ]);
}
