// Server per computer locale o hosting con Node.js sempre acceso. Controlla le recensioni a intervalli.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { creaApp } from './src/app.js';
import { connetti, prepara } from './src/db.js';

const env = process.env;
const porta = Number(env.PORT) || 3000;
// La demo usa un Postgres incorporato, in memoria: non serve Supabase.
const db = env.DEMO === '1' ? await (await import('./test/pglite.js')).dbLocale() : await prepara(connetti(env.DATABASE_URL, env.DATABASE_CA));
const app = creaApp({ db, env });
const css = await readFile(new URL('./public/stile.css', import.meta.url));
const MAX_CORPO = 64 * 1024;

createServer(async (req, res) => {
  try {
    if (req.url === '/stile.css') return res.writeHead(200, { 'content-type': 'text/css; charset=utf-8' }).end(css);
    const pezzi = [];
    let byte = 0;
    for await (const p of req) {
      if ((byte += p.length) > MAX_CORPO) return res.writeHead(413, { connection: 'close' }).end();
      pezzi.push(p);
    }
    const r = await app(new Request(new URL(req.url, `http://${req.headers.host}`), {
      method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(pezzi),
    }));
    res.writeHead(r.status, { ...Object.fromEntries(r.headers), ...(r.headers.getSetCookie().length && { 'set-cookie': r.headers.getSetCookie() }) });
    if (r.body) Readable.fromWeb(r.body).pipe(res); else res.end();
  } catch (e) {
    console.error(e.message);
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
}).listen(porta, () => console.log(`Pannello: http://localhost:${porta}`));

if (env.DEMO !== '1') {
  let inCorso = false;
  setInterval(async () => {
    if (inCorso) return;
    inCorso = true;
    try { await app.controlla(); } catch (e) { console.error('Controllo programmato:', e.message); } finally { inCorso = false; }
  }, Math.max(5, Number(env.INTERVALLO_MINUTI) || 15) * 60000);
}
