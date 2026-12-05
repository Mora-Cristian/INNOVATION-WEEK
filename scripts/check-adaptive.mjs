import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const messages = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'src', 'data', 'messages.json'), 'utf8')
);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// Controlli sul seed editoriale.
assert(messages.length >= 40, 'Servono almeno 40 messaggi nel seed.');
assert(new Set(messages.map((message) => message.id)).size === messages.length, 'ID duplicati.');

const channels = messages.reduce((counts, message) => {
  counts[message.canale] = (counts[message.canale] ?? 0) + 1;
  return counts;
}, {});

assert(channels.email >= 10, 'Servono almeno 10 email.');
assert(channels.sms >= 10, 'Servono almeno 10 SMS.');
assert(channels.chat >= 10, 'Servono almeno 10 chat.');

const legit = messages.filter((message) => !message.eTruffa);
const scams = messages.filter((message) => message.eTruffa);
assert(legit.length >= messages.length * 0.3, 'Il seed deve avere almeno il 30% di legittimi.');
assert(scams.length > 0, 'Servono messaggi truffa.');

messages.forEach((message) => {
  ['id', 'canale', 'mittente', 'testo', 'categoria', 'spiegazione', 'miniLezione'].forEach(
    (field) => {
      assert(message[field], `${message.id}: manca ${field}`);
    }
  );
  assert(typeof message.eTruffa === 'boolean', `${message.id}: eTruffa non booleano`);
  assert(Array.isArray(message.indizi), `${message.id}: indizi non e' una lista`);

  const searchable = [
    message.testo,
    message.mittente,
    message.indirizzo,
    message.numero,
    message.conversazione,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  message.indizi.forEach((clue) => {
    assert(
      searchable.includes(clue.testo.toLowerCase()),
      `${message.id}: indizio non trovato -> ${clue.testo}`
    );
  });
});

// Carica il motore adattivo senza dipendenze da React Native.
let adaptiveSource = fs.readFileSync(
  path.join(projectRoot, 'src', 'utils', 'adaptive.js'),
  'utf8'
);
adaptiveSource = adaptiveSource.replace(
  "import { LEGIT_CATEGORY } from '../data/categories';",
  "const LEGIT_CATEGORY = 'legittimo';"
);
const adaptive = await import(
  `data:text/javascript;base64,${Buffer.from(adaptiveSource).toString('base64')}`
);

const stats = {
  truffa_figlio: { attempts: 2, errors: 2 },
  phishing_bancario: { attempts: 5, errors: 1 },
  legittimo: { attempts: 4, errors: 0 },
};

let sessions = 0;
let weakCategoryIncluded = 0;
let legitQuotaRespected = 0;

for (let index = 0; index < 400; index += 1) {
  const selected = adaptive.selectSessionMessages(messages, stats, { size: 10 });
  sessions += 1;
  if (selected.length !== 10) {
    throw new Error(`Sessione con ${selected.length} messaggi invece di 10.`);
  }
  if (selected.filter((message) => message.categoria === 'truffa_figlio').length >= 2) {
    weakCategoryIncluded += 1;
  }
  if (selected.filter((message) => !message.eTruffa).length >= 3) {
    legitQuotaRespected += 1;
  }
}

assert(sessions === 400, 'Numero di sessioni di test inatteso.');
assert(weakCategoryIncluded === sessions, 'La categoria debole non entra sempre nella sessione.');
assert(legitQuotaRespected === sessions, 'La quota minima di legittimi non e\' rispettata.');

const highLegitErrors = adaptive.selectSessionMessages(
  messages,
  { legittimo: { attempts: 3, errors: 3 } },
  { size: 10 }
);
assert(
  highLegitErrors.filter((message) => !message.eTruffa).length >= 4,
  'Con molti falsi allarmi la sessione deve aumentare i legittimi.'
);

console.log('OK seed e selezione adattiva');
console.log(`Messaggi: ${messages.length} (${scams.length} truffe, ${legit.length} legittimi)`);
console.log(`Canali: email ${channels.email}, sms ${channels.sms}, chat ${channels.chat}`);
console.log('400 sessioni: categoria debole inclusa, quota legittimi rispettata.');
