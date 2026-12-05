import { getCategoryMeta, getChannelMeta, LEGIT_CATEGORY } from '../data/categories';
import { addDays, computeStreak, toDateKey } from '../utils/date';
import { pad2 } from '../utils/format';

/**
 * Report personale: ogni utente vede soltanto i propri dati.
 *
 * Il servizio non conosce l'interfaccia e non fa chiamate di rete: riceve gli
 * aggregati già caricati dal backend SQL e li trasforma in una struttura pronta
 * per la dashboard e per l'esportazione CSV.
 */

export const TREND_DAYS = 14;

function getRate(errors, attempts) {
  return attempts ? errors / attempts : 0;
}

function statsFor(stat = {}) {
  const attempts = Number(stat.attempts) || 0;
  const errors = Number(stat.errors) || 0;
  const correct = Number.isFinite(stat.correct) ? Number(stat.correct) : attempts - errors;
  return {
    attempts,
    correct: Math.max(0, correct),
    errors: Math.max(0, errors),
    errorRate: getRate(errors, attempts),
    accuracy: attempts ? Math.max(0, correct) / attempts : 0,
  };
}

export function buildDailyTrend(history = [], days = TREND_DAYS, now = new Date()) {
  const buckets = new Map();

  (history ?? []).forEach((entry) => {
    if (!entry?.date) {
      return;
    }
    const bucket = buckets.get(entry.date) ?? { attempts: 0, correct: 0 };
    bucket.attempts += 1;
    bucket.correct += entry.correct ? 1 : 0;
    buckets.set(entry.date, bucket);
  });

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const trend = [];

  for (let index = days - 1; index >= 0; index -= 1) {
    const date = addDays(today, -index);
    const key = toDateKey(date);
    const bucket = buckets.get(key) ?? { attempts: 0, correct: 0 };
    const errors = bucket.attempts - bucket.correct;

    trend.push({
      date: key,
      label: `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`,
      shortLabel: String(date.getDate()),
      attempts: bucket.attempts,
      correct: bucket.correct,
      errors,
      errorRate: getRate(errors, bucket.attempts),
      accuracy: bucket.attempts ? bucket.correct / bucket.attempts : 0,
      hasData: bucket.attempts > 0,
    });
  }

  return trend;
}

export function getPersonalReport({ user = {}, progress = {} } = {}) {
  const attempts = Number(progress.totalAnswered) || 0;
  const correct = Number(progress.totalCorrect) || 0;
  const errors = Math.max(0, attempts - correct);

  const categories = Object.entries(progress.categoryStats ?? {})
    .filter(([categoryId]) => categoryId !== LEGIT_CATEGORY)
    .map(([categoryId, stat]) => {
      const meta = getCategoryMeta(categoryId);
      return {
        id: categoryId,
        label: meta.label,
        shortLabel: meta.shortLabel,
        icon: meta.icon,
        ...statsFor(stat),
      };
    })
    .filter((category) => category.attempts > 0)
    .sort(
      (first, second) =>
        second.errorRate - first.errorRate || second.attempts - first.attempts
    );

  const channels = Object.entries(progress.channelStats ?? {})
    .map(([channelId, stat]) => {
      const meta = getChannelMeta(channelId);
      return {
        id: channelId,
        label: meta.label,
        icon: meta.icon,
        ...statsFor(stat),
      };
    })
    .filter((channel) => channel.attempts > 0)
    .sort((first, second) => second.attempts - first.attempts);

  const legit = statsFor(progress.categoryStats?.[LEGIT_CATEGORY]);
  const trend = buildDailyTrend(progress.history ?? []);
  const activeDays = trend.filter((day) => day.hasData).length;

  const strongest = [...categories]
    .filter((category) => category.attempts >= 2)
    .sort((first, second) => first.errorRate - second.errorRate)[0] ?? null;
  const weakest = categories[0] ?? null;

  return {
    user: {
      username: user.username ?? 'atleta',
      createdAt: user.createdAt ?? null,
    },
    generatedAt: new Date().toISOString(),
    totals: {
      attempts,
      correct,
      errors,
      accuracy: attempts ? correct / attempts : 0,
      points: Number(progress.points) || 0,
      sessions: Number(progress.sessionsCompleted) || 0,
      streak: computeStreak(progress.dailySessions ?? []),
      bestStreak: Number(progress.bestStreak) || 0,
      activeDays,
    },
    legit,
    categories,
    channels,
    trend,
    strongest,
    weakest,
    recentSessions: (progress.recentSessions ?? []).slice(0, 6),
    recentAttempts: (progress.history ?? []).slice(-8).reverse(),
  };
}

function csvEscape(value) {
  const text = String(value ?? '');
  if (/[;"\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function csvRow(values) {
  return values.map(csvEscape).join(';');
}

function csvPercent(value) {
  return `${(value * 100).toFixed(1).replace('.', ',')}%`;
}

function csvDate(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('it-IT');
}

/**
 * CSV con separatore ";" per aprirlo facilmente con Excel italiano.
 * Contiene solo i dati dell'account, identificato da uno username scelto
 * dall'utente: nessun nome, email o telefono.
 */
export function reportToCsv(report) {
  const lines = [];

  lines.push(csvRow(['Report personale SafeClick']));
  lines.push(csvRow(['Utente', report.user.username]));
  lines.push(csvRow(['Account creato il', csvDate(report.user.createdAt)]));
  lines.push(csvRow(['Report generato il', csvDate(report.generatedAt)]));
  lines.push(csvRow(['Nota privacy', 'Dati del singolo account, nessun nome reale']));
  lines.push('');

  lines.push(csvRow(['Riepilogo']));
  lines.push(csvRow(['Risposte totali', report.totals.attempts]));
  lines.push(csvRow(['Risposte corrette', report.totals.correct]));
  lines.push(csvRow(['Errori', report.totals.errors]));
  lines.push(csvRow(['Precisione', csvPercent(report.totals.accuracy)]));
  lines.push(csvRow(['Punti', report.totals.points]));
  lines.push(csvRow(['Sessioni completate', report.totals.sessions]));
  lines.push(csvRow(['Giorni di streak', report.totals.streak]));
  lines.push(csvRow(['Record streak', report.totals.bestStreak]));
  lines.push(csvRow(['Falsi allarmi su messaggi legittimi', csvPercent(report.legit.errorRate)]));
  lines.push('');

  lines.push(csvRow(['Categorie di attacco']));
  lines.push(csvRow(['Categoria', 'Risposte', 'Corrette', 'Errori', 'Tasso di errore']));
  report.categories.forEach((category) => {
    lines.push(
      csvRow([
        category.label,
        category.attempts,
        category.correct,
        category.errors,
        csvPercent(category.errorRate),
      ])
    );
  });
  lines.push('');

  lines.push(csvRow(['Canali']));
  lines.push(csvRow(['Canale', 'Risposte', 'Corrette', 'Errori', 'Tasso di errore']));
  report.channels.forEach((channel) => {
    lines.push(
      csvRow([
        channel.label,
        channel.attempts,
        channel.correct,
        channel.errors,
        csvPercent(channel.errorRate),
      ])
    );
  });
  lines.push('');

  lines.push(csvRow(['Ultimi 14 giorni']));
  lines.push(csvRow(['Data', 'Risposte', 'Corrette', 'Precisione']));
  report.trend.forEach((day) => {
    lines.push(
      csvRow([
        day.label,
        day.attempts,
        day.correct,
        day.hasData ? csvPercent(day.accuracy) : 'nessun dato',
      ])
    );
  });
  lines.push('');

  lines.push(csvRow(['Ultime sessioni']));
  lines.push(csvRow(['Data', 'Modalità', 'Messaggi', 'Corrette', 'Durata (s)', 'Bonus']));
  report.recentSessions.forEach((session) => {
    lines.push(
      csvRow([
        session.date,
        session.mode,
        session.total,
        session.correct,
        session.durationSec,
        session.points,
      ])
    );
  });

  return lines.join('\r\n');
}
