import { LINGUE, TIPI, TONI } from './frasi.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const data = (iso) => iso ? new Date(iso).toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'medium', timeStyle: 'short' }) : 'mai';
const opzioni = (voci, scelta) => Object.entries(voci).map(([k, v]) => `<option value="${esc(k)}"${k === scelta ? ' selected' : ''}>${esc(v)}</option>`).join('');
const stelle = (n) => `<span class="stelle s${n}" role="img" aria-label="${n} stelle su 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

export function pagina({ titolo, attiva, corpo, messaggio, errore, demo, daApprovare }) {
  const voce = (href, nome, n) => `<a href="${href}"${attiva === href ? ' aria-current="page"' : ''}>${nome}${n ? ` <b class="conta">${n}</b>` : ''}</a>`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(titolo)} · Risposte recensioni</title><link rel="stylesheet" href="/stile.css"></head><body>
${attiva ? `<header><strong>Risposte recensioni</strong><nav>${voce('/', 'Da approvare', daApprovare)}${voce('/storico', 'Storico')}${voce('/frasi', 'Frasi')}${voce('/impostazioni', 'Impostazioni')}</nav>
<form method="post" action="/esci"><button class="piano">Esci</button></form></header>` : ''}
<main>${demo ? '<p class="avviso">Modalità dimostrativa: recensioni inventate, su Google non viene pubblicato nulla.</p>' : ''}
${messaggio ? `<p class="avviso ok" role="status">${esc(messaggio)}</p>` : ''}${errore ? `<p class="avviso ko" role="alert">${esc(errore)}</p>` : ''}
<h1>${esc(titolo)}</h1>${corpo}</main></body></html>`;
}

export const login = () => `<form method="post" action="/entra" class="scheda login">
<label for="p">Password</label><input id="p" type="password" name="password" autocomplete="current-password" required autofocus><button>Entra</button></form>`;

const testa = (r) => `<div class="testa">${stelle(r.stelle)}<strong>${esc(r.autore)}</strong><span class="tenue">${esc(data(r.creata))} · ${esc(LINGUE[r.lingua] ?? r.lingua)}</span></div>
${r.testo ? `<blockquote lang="${esc(r.lingua)}">${esc(r.testo)}</blockquote>` : '<p class="tenue">Solo stelle, senza testo.</p>'}`;

export function approvazione({ righe, imp, inCoda, positive }) {
  return `<div class="barra"><p class="tenue">Ultimo controllo: ${esc(data(imp.ultimo_controllo))}${inCoda ? ` · ${inCoda} in coda per la pubblicazione` : ''}</p>
<form method="post" action="/sincronizza"><button class="secondario">Controlla ora</button></form></div>
${!imp.sede ? '<p class="scheda">Per iniziare, <a href="/impostazioni">collega Google e scegli la sede</a>.</p>' : ''}
${positive > 1 ? `<form method="post" action="/arretrate" class="scheda barra"><p>Ci sono ${positive} recensioni positive in attesa.</p><button class="secondario">Pubblica tutte le ${positive} risposte positive</button></form>` : ''}
${imp.sede && !righe.length ? '<p class="scheda">Nessuna recensione da approvare.</p>' : ''}
${righe.map((r, i) => `<article class="scheda" id="r${i}">${testa(r)}
${r.motivo ? `<p class="nota">${esc(r.motivo)}</p>` : ''}${r.errore ? `<p class="nota ko">Ultimo tentativo non riuscito: ${esc(r.errore)}</p>` : ''}
<form method="post" action="/pubblica"><input type="hidden" name="id" value="${esc(r.id)}">
<label for="t${i}">Risposta proposta</label><textarea id="t${i}" name="testo" rows="4" maxlength="4000" lang="${esc(r.lingua)}" required>${esc(r.risposta)}</textarea>
<div class="azioni"><button>Pubblica su Google</button>
<span class="gruppo"><select name="lingua" aria-label="Lingua della proposta">${opzioni(LINGUE, r.lingua)}</select>
<button class="secondario" formaction="/proponi" formnovalidate>Proponi un’altra frase</button></span>
<button class="piano" formaction="/ignora" formnovalidate>Non rispondere</button></div></form></article>`).join('')}`;
}

const ORIGINI = { auto: 'Pubblicata in automatico', manuale: 'Approvata a mano', google: 'Scritta su Google' };
export const storico = (righe) => righe.length ? righe.map((r) => `<article class="scheda">${testa(r)}
${r.stato === 'ignorata' ? `<div class="barra"><p class="nota">Senza risposta, per tua scelta.</p><form method="post" action="/ripristina"><input type="hidden" name="id" value="${esc(r.id)}"><button class="secondario">Rimetti da approvare</button></form></div>`
    : `<p class="risposta" lang="${esc(r.lingua)}">${esc(r.risposta)}</p><p class="tenue">${ORIGINI[r.origine] ?? ''} · ${esc(data(r.risposta_il))}</p>`}</article>`).join('')
  : '<p class="scheda">Ancora nessuna risposta.</p>';

export function frasi({ righe, lingua }) {
  return `<nav class="lingue" aria-label="Lingua">${Object.entries(LINGUE).map(([k, v]) => `<a href="/frasi?lingua=${k}"${k === lingua ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</nav>
${Object.entries(TIPI).map(([tipo, nome]) => `<section class="scheda"><h2>${nome}</h2>
${righe.filter((f) => f.tipo === tipo).map((f) => `<form method="post" action="/frasi/salva" class="frase"><input type="hidden" name="id" value="${esc(f.id)}"><input type="hidden" name="lingua" value="${lingua}">
<select name="tono" aria-label="Tono">${opzioni(TONI, f.tono)}</select><textarea name="testo" rows="2" maxlength="1000" lang="${lingua}" aria-label="Frase" required>${esc(f.testo)}</textarea>
<button class="secondario">Salva</button><button class="piano" formaction="/frasi/elimina" formnovalidate>Elimina</button></form>`).join('')}
<form method="post" action="/frasi/aggiungi" class="frase nuova"><input type="hidden" name="lingua" value="${lingua}"><input type="hidden" name="tipo" value="${tipo}">
<select name="tono" aria-label="Tono">${opzioni(TONI)}</select><textarea name="testo" rows="2" maxlength="1000" lang="${lingua}" aria-label="Nuova frase" placeholder="Nuova frase" required></textarea><button>Aggiungi</button></form></section>`).join('')}`;
}

export function impostazioni({ imp, sedi, configurato, redirectUri }) {
  const auto = imp.auto !== '0';
  return `<section class="scheda"><h2>Google</h2>
${!configurato ? `<p>Mancano <code>GOOGLE_CLIENT_ID</code> e <code>GOOGLE_CLIENT_SECRET</code>. La guida è nel file README. Indirizzo di reindirizzamento da autorizzare:<br><code>${esc(redirectUri)}</code></p>` : ''}
<p>Sede: <strong>${esc(imp.sede_nome ?? 'nessuna')}</strong></p>
${sedi ? (sedi.length ? `<form method="post" action="/sede" class="azioni"><select name="sede" aria-label="Sede">${opzioni(Object.fromEntries(sedi.map((s) => [s.id, s.nome])), imp.sede)}</select><button>Usa questa sede</button></form>` : '<p>L’account collegato non gestisce nessuna sede.</p>') : ''}
<div class="azioni">${imp.collegato ? '<a class="bottone secondario" href="/impostazioni?sedi=1">Scegli la sede</a>' : ''}${configurato ? `<a class="bottone${imp.collegato ? ' piano' : ''}" href="/google/collega">${imp.collegato ? 'Ricollega Google' : 'Collega Google'}</a>` : ''}</div></section>
<section class="scheda"><h2>Pubblicazione automatica</h2><p>${auto ? 'Attiva: le nuove recensioni da 4 e 5 stelle ricevono subito una risposta.' : 'Disattivata: ogni risposta passa dall’approvazione.'}
 Le recensioni da 1 a 3 stelle vanno sempre approvate a mano.</p>
<form method="post" action="/auto"><input type="hidden" name="attiva" value="${auto ? 0 : 1}"><button class="secondario">${auto ? 'Disattiva' : 'Attiva'}</button></form></section>
<section class="scheda"><h2>Lingua predefinita</h2><p>Usata per le recensioni senza testo o con lingua non riconoscibile.</p>
<form method="post" action="/lingua" class="azioni"><select name="lingua" aria-label="Lingua predefinita">${opzioni(LINGUE, imp.lingua ?? 'it')}</select><button class="secondario">Salva</button></form></section>`;
}
