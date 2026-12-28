# Risposte recensioni

Risponde alle recensioni Google di un'attività usando un archivio di frasi predefinite.
**Nessuna intelligenza artificiale**: niente API a pagamento, niente token. Anche la lingua è riconosciuta in locale (libreria gratuita `eld`).

| Recensione | Che cosa succede |
| --- | --- |
| 4-5 stelle | Frase scelta a caso e pubblicata da sola su Google |
| 1-3 stelle | Finisce in "Da approvare" con una proposta modificabile; si pubblica solo con il pulsante |

- I toni formale e cordiale si alternano. Una frase non torna nelle ultime 10 risposte della stessa lingua
  (nelle ultime 5-6 per le lingue con 8 frasi: aggiungendone altre l'intervallo si allunga).
- Lingue: italiano, inglese, tedesco (16 frasi positive l'una), francese, spagnolo, olandese, polacco, ceco, slovacco (8).
  Una lingua non prevista riceve la risposta in inglese; una recensione senza testo, nella lingua predefinita.
- Le recensioni positive **arrivate prima dell'attivazione** non ricevono risposta da sole: aspettano in "Da approvare",
  con un pulsante per pubblicarle tutte insieme.
- Se un cliente cambia una recensione positiva in una da 1-3 stelle, torna in "Da approvare".
- Le risposte già scritte su Google non vengono sovrascritte.

## Provarlo senza account

```bash
npm install
npm run demo
```

Apri http://localhost:3000, password `demo-demo-demo`. Recensioni inventate, nulla viene pubblicato.

## Messa in funzione

### 1. Supabase

1. Crea un progetto, regione Francoforte (la stessa di Vercel in `vercel.json`).
2. **Connect > Transaction pooler**: copia la stringa (porta 6543) in `DATABASE_URL`, con la password del database.
   Se la password contiene simboli come `@` o `#`, vanno codificati (`%40`, `%23`).
3. Consigliato: scarica il certificato SSL dalle impostazioni del database e mettine il contenuto in `DATABASE_CA`.
   Senza, la connessione è cifrata ma l'identità del server non viene verificata.

Le tabelle si creano da sole al primo avvio, nello schema `risposte`. **Non** aggiungerlo agli schemi esposti dall'API di Supabase.
Non servono le chiavi `anon` e `service_role`.

### 2. Google

L'API delle recensioni è gratuita, ma Google deve **approvare l'accesso** e serve un profilo dell'attività verificato.

1. Crea un progetto su Google Cloud e invia la richiesta di accesso alle API Business Profile. Finché non è approvata la quota è zero.
2. Attiva *My Business Account Management API*, *My Business Business Information API* e *Google My Business API*
   (quest'ultima, quella delle recensioni, compare dopo l'approvazione).
3. Schermata di consenso OAuth: pubblico esterno, ambito `https://www.googleapis.com/auth/business.manage`, poi **pubblica l'app in produzione**.
   Se resta in "Test" il collegamento scade dopo 7 giorni.
4. Crea un client OAuth di tipo *Applicazione web* con URI di reindirizzamento `https://TUO-INDIRIZZO/google/ritorno`.
5. Copia ID e segreto in `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

### 3. Hosting

Le variabili sono descritte in `.env.example`.

- **Vercel**: importa il repository e imposta le variabili (`APP_URL` = indirizzo pubblico). `vercel.json` controlla le recensioni una volta al giorno,
  il massimo del piano gratuito; il pulsante "Controlla ora" funziona sempre. Per controlli più frequenti: piano a pagamento, oppure un pianificatore
  esterno che chiami `/api/cron` con l'intestazione `Authorization: Bearer CRON_SECRET`.
- **Server con Node.js 22.9+ sempre acceso**: copia `.env.example` in `.env`, compila e avvia `npm start`. Controlla ogni 15 minuti (`INTERVALLO_MINUTI`).

Poi nel pannello: **Impostazioni > Collega Google > Scegli la sede**, e infine **Controlla ora**.

## Struttura

- `src/frasi.js`: archivio iniziale. Dopo il primo avvio le frasi si modificano dal pannello, alla voce "Frasi"
- `src/lingua.js`: riconoscimento della lingua
- `src/motore.js`: scelta delle frasi, controllo e pubblicazione
- `src/google.js`: collegamento con Google
- `src/db.js`: Supabase/Postgres
- `src/app.js`, `src/viste.js`, `public/stile.css`: pannello
- `api/index.js`: ingresso per Vercel; `server.js`: ingresso per server Node.js

`npm test` esegue le prove su un Postgres incorporato.
