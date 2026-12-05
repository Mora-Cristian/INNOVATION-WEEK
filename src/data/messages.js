import messagesData from './messages.json';
import { LEGIT_CATEGORY } from './categories';

/**
 * I contenuti vivono in messages.json: si possono ampliare senza toccare
 * componenti o logica. Questo modulo aggiunge solo utilita' di lettura.
 */
export const MESSAGES = messagesData;

export const MESSAGE_COUNT = MESSAGES.length;

export const CHANNEL_COUNTS = MESSAGES.reduce(
  (counts, message) => ({
    ...counts,
    [message.canale]: (counts[message.canale] ?? 0) + 1,
  }),
  {}
);

export const LEGIT_COUNT = MESSAGES.filter((message) => !message.eTruffa).length;
export const SCAM_COUNT = MESSAGES.length - LEGIT_COUNT;

export function getMessageById(messageId) {
  return MESSAGES.find((message) => message.id === messageId);
}

export function getAttackMessages() {
  return MESSAGES.filter((message) => message.eTruffa && message.categoria !== LEGIT_CATEGORY);
}

export function getLegitMessages() {
  return MESSAGES.filter((message) => !message.eTruffa);
}

/**
 * Controllo leggero usato in sviluppo: segnala in console i contenuti
 * incompleti o gli indizi che non compaiono nel testo.
 */
export function validateMessages(messages = MESSAGES) {
  const problems = [];
  const ids = new Set();

  messages.forEach((message) => {
    if (ids.has(message.id)) {
      problems.push(`ID duplicato: ${message.id}`);
    }
    ids.add(message.id);

    ['id', 'canale', 'mittente', 'testo', 'categoria', 'spiegazione', 'miniLezione'].forEach(
      (field) => {
        if (!message[field]) {
          problems.push(`${message.id}: campo mancante "${field}"`);
        }
      }
    );

    if (typeof message.eTruffa !== 'boolean') {
      problems.push(`${message.id}: eTruffa deve essere booleano`);
    }

    if (message.canale === 'email' && !message.oggetto) {
      problems.push(`${message.id}: oggetto mancante per una email`);
    }

    if (!Array.isArray(message.indizi)) {
      problems.push(`${message.id}: indizi deve essere una lista`);
      return;
    }

    const searchable = [message.testo, message.mittente, message.indirizzo, message.numero, message.conversazione]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    message.indizi.forEach((clue, index) => {
      if (!clue.testo || !clue.tipo) {
        problems.push(`${message.id}: indizio ${index} incompleto`);
      } else if (!searchable.includes(clue.testo.toLowerCase())) {
        problems.push(`${message.id}: indizio "${clue.testo}" non presente nel messaggio`);
      }
    });
  });

  return problems;
}
