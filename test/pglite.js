// Postgres incorporato, per test e demo: stesso motore di Supabase, senza installare nulla.
import { PGlite } from '@electric-sql/pglite';
import { adatta, prepara } from '../src/db.js';

export async function dbLocale() {
  const pg = await PGlite.create();
  return prepara(adatta({ query: (t, a) => pg.query(t, a), transazione: (lavoro) => pg.transaction((tx) => lavoro((t, a) => tx.query(t, a))) }));
}
