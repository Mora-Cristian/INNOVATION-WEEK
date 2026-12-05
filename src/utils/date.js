/**
 * Utility per le date locali. Usare la data locale evita che una sessione
 * completata a mezzanotte finisca nel giorno sbagliato.
 */

import { pad2 } from './format';

export function toDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromDateKey(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(year, month - 1, day);
}

export function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function hasCompletedToday(dateKeys = [], now = new Date()) {
  return dateKeys.includes(toDateKey(now));
}

/**
 * Calcola i giorni consecutivi. Se oggi non e' ancora stato completato,
 * la serie resta attiva partendo da ieri (cosi' non "sparisce" di mattina).
 */
export function computeStreak(dateKeys = [], now = new Date()) {
  const completed = new Set(dateKeys);
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!completed.has(toDateKey(cursor))) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (completed.has(toDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

export function formatDateKey(key) {
  const date = fromDateKey(key);
  if (!date) {
    return key;
  }
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}, ${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`;
}
