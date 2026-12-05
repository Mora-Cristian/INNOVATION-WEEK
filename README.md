      # SafeClick

**Palestra anti-truffa per la scuola.** Una web app mobile-first, scritta in **JavaScript** con
**React Native** ed **Expo**, che allena a riconoscere email, SMS e chat sospette.

Ogni sessione dura circa 5 minuti e contiene **10 messaggi realistici**: l'utente sceglie
**Truffa** o **Sicuro**, riceve un feedback immediato con gli indizi evidenziati, una spiegazione
e una mini-lezione. Combo, bonus velocità, round finale e un mini-gioco sugli indizi rendono
l'allenamento più dinamico. La difficoltà si adatta agli errori e ogni account ha un **report
personale** esportabile in CSV.

> Progetto dimostrativo per **Innovation Week**. Tutti i brand, i domini e i messaggi sono
> inventati: non vengono usati nomi o loghi reali.

---

## Funzionalità

### Account e login

- **Registrazione e login** con username e password.
- Password salvata nel database SQL solo come **hash scrypt** con salt casuale.
- Sessione persistente: il token resta in `AsyncStorage` (solo il token, mai la password).
- **Logout** e **eliminazione account** dal Profilo.
- Username anonimo: nessun nome, cognome, email, telefono o data di nascita.
- Account demo pronto: **`demo` / `demo1234`**.

### Allenamento

- **Sessione giornaliera da 10 messaggi** con barra di avanzamento e timer.
- Due pulsanti grandi: **Truffa** e **Sicuro**.
- Messaggi su tre canali: **Email**, **SMS** e **Chat**, con anteprime che riproducono il
  formato reale (mittente, oggetto, numero, bolla di chat, orario).
- **Feedback immediato**: corretto/errato, spiegazione, indizi evidenziati nel testo ed elenco
  degli indizi con etichette leggibili.
- **Mini-lezione** per ogni messaggio, sia per le truffe sia per i messaggi legittimi.
- **Difficoltà adattiva** basata sul tasso di errore per categoria:
  - almeno il **30%** dei messaggi è legittimo (mai una sessione tutta “Truffa”);
  - le categorie sbagliate ricevono più spazio;
  - la categoria più debole entra con almeno 2 messaggi, quando disponibile;
  - se aumentano i falsi allarmi sui messaggi legittimi, la sessione successiva ne include di più.

### Quiz interattivo

- **Bonus velocità**: risposta corretta entro 6 secondi.
- **Combo**: risposte corrette consecutive, fino a +10 punti bonus.
- **Round finale x2**: l'ultimo messaggio vale il doppio.
- **Caccia all'indizio**: dopo la risposta compare un mini-gioco che chiede di riconoscere il
  tipo di segnale presente nel messaggio. Una risposta corretta vale **+6 punti**.
- **Riepilogo di fine sessione** con punteggio, precisione, streak, combo migliore e categorie
  da allenare.

### Report personale

- Dashboard centrata sul **singolo utente**, non sulla scuola.
- Precisione, risposte, punti, sessioni, streak e record.
- **Falsi allarmi** sui messaggi legittimi.
- Errore per **categoria di attacco**, ordinato dalla più debole.
- Precisione per **canale** (Email, SMS, Chat).
- Andamento degli **ultimi 14 giorni** e ultime sessioni.
- **Export CSV personale** con separatore `;` (compatibile con Excel italiano): su web scarica
  un file, su Android/iOS apre il pannello di condivisione.
- Nessun confronto con la classe e nessun dato di altri studenti.

### Privacy e profilo

- **Nessun dato anagrafico**: niente nome, cognome, email o telefono.
- Progressi e cronologia sono salvati nel **database SQL** del backend, separati per account.
- Non vengono salvati i testi dei messaggi né il contenuto delle conversazioni.
- Schermata **Privacy** dedicata, con una nota specifica per i minorenni.
- Possibilità di **azzerare i progressi** o **eliminare account e dati** in qualsiasi momento.

### Interfaccia

- Tema chiaro **bianco e blu**: sfondo azzurro chiaro `#F2F6FF`, card bianche, testo blu
  notte `#0E2244` e accento blu `#1D5BF0` (pulsanti con testo bianco).
- Le card in evidenza usano un gradiente blu (`heroGradient`) con testo e icone bianchi.
- Metafora della **palestra**: allenamento, streak, punti, categorie da allenare.
- UI interamente in **italiano**, responsive e con larghezza massima su desktop.
- Navigazione a tab: **Allenamento**, **Report**, **Privacy**, **Profilo**.

---

## Stack

- **Expo SDK 58** con **React Native 0.88** e **React 19**
- **JavaScript** (nessun TypeScript)
- **React Navigation** — bottom tabs
- **AsyncStorage** — solo token di sessione
- **expo-linear-gradient** — sfondi e card in evidenza
- **expo-constants** — rilevamento automatico dell'host di sviluppo
- **@expo/vector-icons** (Ionicons) — icone
- **Node.js + `node:sqlite`** — backend HTTP e database SQL locale, senza dipendenze esterne
- Nessuna libreria esterna per grafici o CSV: il report è disegnato con `View` e il CSV viene
  generato a mano.

---

## Requisiti

- [Node.js](https://nodejs.org/) **22.5 o superiore** (consigliato Node 24 LTS), perché il
  backend usa il modulo integrato `node:sqlite`
- Un telefono con **Expo Go** per provare Android/iOS senza build
- Per iOS: un Mac con Xcode oppure Expo Go su iPhone
- Per Android: Android Studio con un emulatore oppure Expo Go su Android

## Avvio rapido

Servono **due terminali**: uno per il backend SQL, uno per Expo.

```bash
# Terminale 1 — backend SQL su http://localhost:4000
npm install
npm run server
```

```bash
# Terminale 2 — app Expo
npm start
```

Poi scegli la piattaforma:

```bash
npm run android   # emulatore o dispositivo Android
npm run ios       # simulatore iOS (solo macOS)
npm run web       # browser
```

Con `npm start` puoi anche inquadrare il QR code con **Expo Go** e aprire l'app sul telefono.

### Indirizzo del backend

L'app rileva automaticamente l'host di sviluppo:

- sul **web** usa l'host da cui è aperta la pagina (`localhost` o IP del computer);
- su **telefono/emulatore** usa l'host del bundle Expo, cioè il computer che serve l'app;
- il backend ascolta su `0.0.0.0:4000`, quindi è raggiungibile anche dalla rete locale.

Se il backend si trova su un'altra macchina, imposta `EXPO_PUBLIC_API_URL`:

```powershell
# PowerShell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.20:4000"; npm start
```

```bash
# macOS / Linux
EXPO_PUBLIC_API_URL=http://192.168.1.20:4000 npm start
```

Se usi Expo Go su un telefono fisico:

1. telefono e computer devono essere sulla **stessa rete Wi-Fi**;
2. il firewall del computer deve permettere la porta **4000**;
3. se l'app mostra “Server non raggiungibile”, controlla che `npm run server` sia ancora attivo.

> **Windows / PowerShell**: se `npm` viene bloccato dai criteri di esecuzione, usa `npm.cmd` e
> `npx.cmd` (es. `npm.cmd install`, `npx.cmd expo start`).

## Verifica

Controlla i contenuti e il motore adattivo senza avviare l'app:

```bash
node scripts/check-adaptive.mjs
```

Lo script verifica:

- almeno 40 messaggi e ID univoci;
- almeno 10 messaggi per ciascun canale;
- almeno il 30% di messaggi legittimi;
- campi obbligatori e indizi realmente presenti nel testo;
- 400 sessioni generate da 10 messaggi, con categoria debole inclusa e quota legittimi
  rispettata.

Con il backend avviato, verifica l'API completa (registrazione, login, tentativi, sessioni,
statistiche e reset):

```bash
npm run server:check
```

Per verificare la compilazione web:

```bash
npx expo export --platform web --output-dir .expo-web-build
```

---

## Struttura del progetto

```text
INNOVATION WEEK/
├── App.js                         # Auth, provider SafeClick, tema chiaro e navigazione
├── index.js                       # Entry point Expo
├── app.json                       # Nome SafeClick, tema chiaro, icone, identificativi
├── eas.json                       # Profili di build EAS
├── scripts/
│   ├── check-adaptive.mjs         # Validazione contenuti + test selezione adattiva
│   └── check-api.mjs              # Test end-to-end dell'API SQL
├── server/
│   ├── db.mjs                     # Schema SQL, password hash, sessioni, aggregati
│   └── index.mjs                  # API HTTP (auth, tentativi, sessioni, report)
├── assets/                        # Icone, splash e favicon
└── src/
    ├── components/
    │   ├── ClueGame.js            # Mini-gioco “caccia all'indizio”
    │   ├── ClueList.js            # Elenco indizi con etichette e colori
    │   ├── EmptyState.js          # Stato vuoto riutilizzabile
    │   ├── FeedbackPanel.js       # Esito, bonus, gioco, spiegazione e mini-lezione
    │   ├── HighlightedText.js     # Evidenziazione degli indizi nel testo
    │   ├── MessagePreview.js      # Anteprima Email / SMS / Chat
    │   ├── ProgressBar.js         # Barra di avanzamento
    │   ├── ScreenContainer.js     # Safe area + larghezza massima responsive
    │   ├── SectionTitle.js        # Titolo di sezione con azione opzionale
    │   └── StatTile.js            # Card statistica
    ├── context/
    │   ├── AuthContext.js         # Login, registrazione, token e sessione
    │   └── SafeClickContext.js    # Progressi dell'utente e sincronizzazione API
    ├── data/
    │   ├── categories.js          # Categorie, canali, tipi di indizio
    │   ├── messages.json          # Seed dei 48 messaggi (contenuti modificabili)
    │   └── messages.js            # Lettura, filtri e validazione del seed
    ├── navigation/
    │   └── RootTabs.js            # Tab Allenamento / Report / Privacy / Profilo
    ├── screens/
    │   ├── AuthScreen.js          # Login e creazione account
    │   ├── TrainingScreen.js      # Sessione, combo, feedback e riepilogo
    │   ├── ReportScreen.js        # Dashboard personale e export CSV
    │   ├── PrivacyScreen.js       # Informazioni privacy per i minorenni
    │   └── ProfileScreen.js       # Account, statistiche e cancellazione dati
    ├── services/
    │   ├── api.js                 # Client HTTP verso il backend SQL
    │   ├── storage.js             # Salvataggio locale del solo token
    │   ├── reportService.js       # Report personale e generazione CSV
    │   └── exportService.js       # Download CSV (web) / condivisione (nativo)
    ├── theme.js                   # Colori, spaziature, raggi, ombre
    └── utils/
        ├── adaptive.js            # Motore di selezione adattiva (testabile)
        ├── date.js                # Date locali, streak, formattazione
        ├── format.js              # Numeri, percentuali, durate, plurali
        └── highlight.js           # Segmenti di testo da evidenziare
```

> I file della precedente app evento (`HomeScreen.js`, `ProgramScreen.js`, `EventCard.js`,
> `FeaturedCard.js`, `Countdown.js`, `data/events.js`, `context/FavoritesContext.js`) non sono
> più importati da SafeClick e possono essere rimossi.

---

## Contenuti

I messaggi vivono in **`src/data/messages.json`** e si possono ampliare senza toccare componenti
o logica. Il seed attuale contiene **48 messaggi**:

| Canale | Messaggi | Truffe | Legittimi |
| ------ | -------- | ------ | --------- |
| Email  | 16       | 8      | 8         |
| SMS    | 16       | 8      | 8         |
| Chat   | 16       | 8      | 8         |
| Totale | 48       | 24     | 24        |

Ogni messaggio ha questa forma:

```json
{
  "id": "email-phishing-banca-01",
  "canale": "email",
  "mittente": "Banca Aurelia",
  "indirizzo": "sicurezza@bancaaurelia-verifica.com",
  "oggetto": "Accesso anomalo: conferma i tuoi dati entro 24 ore",
  "ora": "08:42",
  "testo": "Gentile cliente, ...",
  "eTruffa": true,
  "categoria": "phishing_bancario",
  "indizi": [
    { "testo": "sicurezza@bancaaurelia-verifica.com", "tipo": "mittente" },
    { "testo": "entro 24 ore", "tipo": "urgenza" },
    { "testo": "https://bancaaurelia-verifica.com/accesso", "tipo": "link" }
  ],
  "spiegazione": "Perché il messaggio è una truffa o perché è sicuro.",
  "miniLezione": "La regola pratica da portarsi a casa."
}
```

Campi specifici per canale:

- **Email**: `indirizzo`, `oggetto`
- **SMS**: `numero`
- **Chat**: `conversazione`, `numero` (opzionale)

Tipi di indizio disponibili (`src/data/categories.js`):

- di allarme: `link`, `urgenza`, `mittente`, `grammatica`, `dati`, `offerta`, `allegato`;
- positivi, evidenziati in verde: `sicurezza`, `link_ufficiale`, `contesto`.

Regole per aggiungere un messaggio:

1. usa un `id` univoco;
2. compila `spiegazione` e `miniLezione` per **ogni** messaggio, anche quelli legittimi;
3. assicurati che ogni `indizio.testo` sia contenuto nel testo, nel mittente, nell'indirizzo,
   nel numero o nella conversazione;
4. mantieni almeno il 30% di messaggi legittimi;
5. esegui `node scripts/check-adaptive.mjs`.

---

## Come funziona la selezione adattiva

Il motore è in **`src/utils/adaptive.js`**, separato dall'interfaccia e senza dipendenze da React.

- La sessione ha **10 messaggi**.
- La quota minima di legittimi è `ceil(10 × 0,30) = 3`; sale a 4 se il tasso di errore sui
  legittimi è almeno il 35%.
- I messaggi truffa vengono estratti con un peso che cresce con il tasso di errore della
  categoria e con il numero di errori già commessi.
- La categoria più debole riceve almeno 2 messaggi (fino a 4 categorie deboli considerate),
  così l'errore viene riallenato subito.
- I canali vengono alternati per evitare sessioni monotematiche.
- La funzione accetta un `rng` opzionale, utile per test deterministici:

```js
selectSessionMessages(messages, categoryStats, { size: 10, rng: Math.random });
```

I progressi sono in `SafeClickContext.js`:

- `recordAttempt(message, correct, points)` aggiorna subito l'interfaccia e invia il tentativo
  all'API;
- `completeSession({ durationSec, results, bonusPoints, mode })` salva la sessione, i bonus,
  lo streak e l'ultimo riepilogo;
- `resetAllData()` azzera i progressi sul backend e in locale (l'account resta attivo).

---

## Backend SQL e API

Il backend è in **`server/`** e usa `node:http` + `node:sqlite`, senza dipendenze esterne.

- Database: `server/data/safeclick.db` (creato al primo avvio).
- Password: hash `scrypt` con salt casuale, mai salvate in chiaro.
- Sessioni: token casuale di 32 byte, validità 30 giorni.
- Ogni riga di `attempts` e `game_sessions` è legata a un `user_id`: un utente non può leggere
  i dati di un altro.
- L'account demo `demo` / `demo1234` viene creato automaticamente al primo avvio.

Endpoint principali:

| Metodo | Percorso | Descrizione |
| ------ | -------- | ----------- |
| `GET` | `/api/health` | Stato del servizio |
| `POST` | `/api/auth/register` | Crea account e restituisce token |
| `POST` | `/api/auth/login` | Login e token |
| `POST` | `/api/auth/logout` | Invalida il token |
| `GET` | `/api/me` | Utente corrente e statistiche personali |
| `POST` | `/api/me/attempt` | Registra una risposta |
| `POST` | `/api/me/session` | Registra una sessione completata |
| `DELETE` | `/api/me/progress` | Azzera i progressi |
| `DELETE` | `/api/me` | Elimina account e dati |

Esempio di login:

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"demo1234"}'
```

Per un uso reale servono HTTPS, backup del database, rate limiting, reset password e una policy
di conservazione dei dati. Il progetto è un prototipo didattico.

---

## Report e CSV

La dashboard è in **`src/screens/ReportScreen.js`**; i dati sono prodotti da
**`src/services/reportService.js`** a partire dagli aggregati restituiti da `GET /api/me`.

- Il report è **personale**: mostra solo i dati dell'account collegato.
- Include: totali, precisione, punti, sessioni, streak, falsi allarmi, errore per categoria,
  precisione per canale, andamento degli ultimi 14 giorni e ultime sessioni.
- Il punto forte e la prossima sfida sono calcolati dalle categorie con più errori.
- Il CSV:
  - usa il separatore `;` e include il BOM UTF-8 per Excel;
  - contiene solo i dati dell'account, identificato da uno username anonimo;
  - su **web** scarica `safeclick-report-<username>-AAAA-MM-GG.csv`;
  - su **Android/iOS** apre il pannello di condivisione tramite `Share`.

---

## Persistenza

La persistenza è divisa in due livelli:

1. **Database SQL** (`server/data/safeclick.db`): utenti, sessioni, tentativi e sessioni di
   gioco. È la fonte di verità per progressi e report.
2. **AsyncStorage**: solo il token di sessione, sotto la chiave `@safeclick/auth-token/v1`.

Il context `SafeClickContext` aggiorna l'interfaccia in modo ottimistico e poi sincronizza con
l'API. Se il backend non risponde, l'app mostra un messaggio chiaro e i dati locali del report
restano quelli dell'ultimo caricamento riuscito.

---

## Privacy

- Nessun nome, cognome, email, telefono o data di nascita.
- Username anonimo scelto dall'utente; password salvata solo come hash.
- Non vengono salvati i testi dei messaggi né il contenuto delle conversazioni.
- I dati di ogni account sono separati nel database SQL e visibili solo a quell'account.
- Il report è personale e il CSV contiene solo i dati dell'utente.
- Account e progressi possono essere eliminati dal Profilo in qualsiasi momento.
- La schermata **Privacy** spiega in linguaggio semplice cosa viene salvato e cosa no, con una
  nota dedicata ai minorenni.

---

## Build e pubblicazione

### Web

```bash
npx expo export --platform web
```

La cartella `dist/` può essere caricata su Netlify, Vercel, GitHub Pages o qualsiasi hosting
statico. Il backend SQL va però distribuito separatamente e configurato con
`EXPO_PUBLIC_API_URL`.

### Android e iOS con EAS Build

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android
eas build --platform ios
```

- Android produce un `.aab` (store) o un `.apk` (profilo `preview`).
- iOS richiede un account Apple Developer per la distribuzione.

I profili sono già impostati in `eas.json` (`development`, `preview`, `production`).

---

## Note tecniche

- **Expo SDK 58**, React Native 0.88, React 19, JavaScript.
- **Node 22.5+** per `node:sqlite`; backend HTTP senza framework.
- Tema chiaro centralizzato in `src/theme.js`; l'accento è `#1D5BF0`.
- `categoryColors` e `getCategoryColors` restano disponibili per compatibilità.
- Su web il layout è centrato con larghezza massima di **960 px**
  (`src/theme.js` → `layout.maxWidth`).
- L'app ha bisogno del backend per login e sincronizzazione dei progressi. Dopo il login, il
  token resta salvato e la sessione viene ripresa al riavvio.
- La build web è stata verificata con `npx expo export --platform web --output-dir .expo-web-build`.

## Possibili estensioni

- HTTPS, Argon2, reset password e rate limiting per un ambiente scolastico reale.
- Pannello insegnante con dati aggregati e almeno 5 utenti per gruppo, separato dal report personale.
- Notifiche push con `expo-notifications` per ricordare la sessione giornaliera.
- Altri formati di messaggio (notifiche push, social, telefonate) e nuove categorie.
- Classifiche anonime opzionali, con nickname scelti dagli studenti.
- Localizzazione in altre lingue mantenendo i contenuti in JSON.
