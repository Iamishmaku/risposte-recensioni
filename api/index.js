// Punto d'ingresso per Vercel.
import { creaApp } from '../src/app.js';
import { connetti, prepara } from '../src/db.js';

let app;
const avvia = async () => creaApp({ db: await prepara(connetti(process.env.DATABASE_URL, process.env.DATABASE_CA)), env: process.env });
async function gestisci(req) {
  app ??= avvia();
  try {
    return await (await app)(req);
  } catch (e) {
    app = undefined;
    console.error('Avvio non riuscito:', e.message);
    return new Response('Configurazione incompleta. Controlla i log del server.', { status: 500 });
  }
}
export { gestisci as GET, gestisci as POST };
