import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

/**
 * Database SQL locale per login, sessioni e progressi individuali.
 * Usa il modulo SQLite integrato in Node (node:sqlite): nessuna dipendenza esterna.
 *
 * Nota: per un ambiente scolastico reale servono HTTPS, backup, rate limiting
 * e una gestione delle credenziali più robusta (es. Argon2 + reset password).
 */

const serverDir = dirname(fileURLToPath(import.meta.url));
const dataDir = join(serverDir, 'data');
mkdirSync(dataDir, { recursive: true });

export const DB_PATH = process.env.SAFECLICK_DB_PATH ?? join(dataDir, 'safeclick.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    channel TEXT NOT NULL,
    correct INTEGER NOT NULL,
    points INTEGER NOT NULL DEFAULT 0,
    local_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS game_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'daily',
    total INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    duration_sec INTEGER NOT NULL,
    points INTEGER NOT NULL DEFAULT 0,
    local_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON game_sessions(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
`);

export function nowIso() {
  return new Date().toISOString();
}

export function createPasswordRecord(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  try {
    const hash = scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    return hash.length === expected.length && timingSafeEqual(hash, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(userId) {
  const token = randomBytes(32).toString('hex');
  const created = new Date();
  const expires = new Date(created.getTime() + 1000 * 60 * 60 * 24 * 30);

  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(created.toISOString());
  db.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(token, userId, created.toISOString(), expires.toISOString());

  return token;
}

export function findUserByToken(token) {
  if (!token) {
    return null;
  }

  const row = db
    .prepare(
      `SELECT users.id, users.username, users.created_at, sessions.expires_at
       FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = ?`
    )
    .get(token);

  if (!row) {
    return null;
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return { id: row.id, username: row.username, createdAt: row.created_at };
}

export function findUserByUsername(username) {
  return (
    db
      .prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE')
      .get(String(username).trim()) ?? null
  );
}

export function createUser(username, password) {
  const { salt, hash } = createPasswordRecord(password);
  const result = db
    .prepare(
      'INSERT INTO users (username, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?)'
    )
    .run(String(username).trim(), hash, salt, nowIso());

  return { id: Number(result.lastInsertRowid), username: String(username).trim(), createdAt: nowIso() };
}

export function deleteSession(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function deleteUser(userId) {
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
}

export function deleteUserProgress(userId) {
  db.prepare('DELETE FROM attempts WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM game_sessions WHERE user_id = ?').run(userId);
}

export function insertAttempt(userId, { category, channel, correct, points, localDate }) {
  db.prepare(
    `INSERT INTO attempts (user_id, category, channel, correct, points, local_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(userId, category, channel, correct ? 1 : 0, points, localDate, nowIso());
}

export function insertGameSession(
  userId,
  { mode, total, correct, durationSec, points, localDate }
) {
  const result = db
    .prepare(
      `INSERT INTO game_sessions
       (user_id, mode, total, correct, duration_sec, points, local_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(userId, mode, total, correct, durationSec, points, localDate, nowIso());

  return Number(result.lastInsertRowid);
}

function getRate(errors, attempts) {
  return attempts ? errors / attempts : 0;
}

function computeStreak(dateKeys) {
  const completed = new Set(dateKeys);
  const today = new Date();
  const key = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`;

  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!completed.has(key(cursor))) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }

  let streak = 0;
  while (completed.has(key(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}

function computeBestStreak(dateKeys) {
  const sorted = [...new Set(dateKeys)].sort();
  let best = 0;
  let current = 0;
  let previous = null;

  sorted.forEach((dateKey) => {
    const date = new Date(`${dateKey}T00:00:00`);
    if (previous && date.getTime() - previous.getTime() === 86400000) {
      current += 1;
    } else {
      current = 1;
    }
    best = Math.max(best, current);
    previous = date;
  });

  return best;
}

/**
 * Aggregati individuali: ogni utente vede solo i propri dati.
 */
export function getStatsForUser(userId) {
  const attemptsRow = db
    .prepare(
      `SELECT
         COUNT(*) AS attempts,
         SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS correct,
         SUM(points) AS attemptPoints
       FROM attempts WHERE user_id = ?`
    )
    .get(userId);

  const sessionsRow = db
    .prepare(
      `SELECT
         COUNT(*) AS sessions,
         SUM(points) AS sessionPoints
       FROM game_sessions WHERE user_id = ?`
    )
    .get(userId);

  const categories = db
    .prepare(
      `SELECT
         category AS id,
         COUNT(*) AS attempts,
         SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS correct,
         SUM(CASE WHEN correct = 0 THEN 1 ELSE 0 END) AS errors
       FROM attempts WHERE user_id = ?
       GROUP BY category
       ORDER BY attempts DESC`
    )
    .all(userId)
    .map((row) => ({
      id: row.id,
      attempts: Number(row.attempts),
      correct: Number(row.correct),
      errors: Number(row.errors),
      errorRate: getRate(Number(row.errors), Number(row.attempts)),
    }));

  const channels = db
    .prepare(
      `SELECT
         channel AS id,
         COUNT(*) AS attempts,
         SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS correct,
         SUM(CASE WHEN correct = 0 THEN 1 ELSE 0 END) AS errors
       FROM attempts WHERE user_id = ?
       GROUP BY channel
       ORDER BY attempts DESC`
    )
    .all(userId)
    .map((row) => ({
      id: row.id,
      attempts: Number(row.attempts),
      correct: Number(row.correct),
      errors: Number(row.errors),
      errorRate: getRate(Number(row.errors), Number(row.attempts)),
    }));

  const daily = db
    .prepare(
      `SELECT
         local_date AS date,
         COUNT(*) AS attempts,
         SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS correct,
         SUM(CASE WHEN correct = 0 THEN 1 ELSE 0 END) AS errors
       FROM attempts WHERE user_id = ?
       GROUP BY local_date
       ORDER BY local_date DESC
       LIMIT 14`
    )
    .all(userId)
    .map((row) => ({
      date: row.date,
      attempts: Number(row.attempts),
      correct: Number(row.correct),
      errors: Number(row.errors),
      errorRate: getRate(Number(row.errors), Number(row.attempts)),
    }))
    .reverse();

  const sessionDates = db
    .prepare(
      `SELECT DISTINCT local_date AS date
       FROM game_sessions WHERE user_id = ?
       ORDER BY local_date DESC
       LIMIT 3660`
    )
    .all(userId)
    .map((row) => row.date);

  const recentSessions = db
    .prepare(
      `SELECT id, mode, total, correct, duration_sec, points, local_date, created_at
       FROM game_sessions WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 10`
    )
    .all(userId)
    .map((row) => ({
      id: row.id,
      mode: row.mode,
      total: Number(row.total),
      correct: Number(row.correct),
      durationSec: Number(row.duration_sec),
      points: Number(row.points),
      date: row.local_date,
      at: row.created_at,
    }));

  const recentAttempts = db
    .prepare(
      `SELECT category, channel, correct, points, local_date, created_at
       FROM attempts WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 200`
    )
    .all(userId)
    .map((row) => ({
      category: row.category,
      channel: row.channel,
      correct: Boolean(row.correct),
      points: Number(row.points),
      date: row.local_date,
      at: row.created_at,
    }))
    .reverse();

  const attempts = Number(attemptsRow.attempts) || 0;
  const correct = Number(attemptsRow.correct) || 0;
  const points = (Number(attemptsRow.attemptPoints) || 0) + (Number(sessionsRow.sessionPoints) || 0);
  const sessions = Number(sessionsRow.sessions) || 0;

  return {
    totals: {
      attempts,
      correct,
      errors: attempts - correct,
      accuracy: attempts ? correct / attempts : 0,
      points,
      sessions,
      streak: computeStreak(sessionDates),
      bestStreak: computeBestStreak(sessionDates),
    },
    categories,
    channels,
    daily,
    dailySessions: sessionDates,
    recentSessions,
    recentAttempts,
  };
}

/**
 * Account demo con dati realistici: utile per provare subito il report personale.
 * Credenziali: demo / demo1234
 */
export function seedDemoUser() {
  const existing = findUserByUsername('demo');
  if (existing) {
    return;
  }

  const user = createUser('demo', 'demo1234');
  const categories = [
    'phishing_bancario',
    'finto_corriere',
    'truffa_figlio',
    'finto_supporto',
    'phishing_account',
    'truffa_marketplace',
    'finta_vincita',
    'falso_rimborso',
  ];
  const channels = ['email', 'sms', 'chat'];
  const today = new Date();

  for (let dayOffset = 6; dayOffset >= 0; dayOffset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayOffset);
    const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(date.getDate()).padStart(2, '0')}`;

    const count = dayOffset === 0 ? 8 : 6 + ((dayOffset * 3) % 5);
    for (let index = 0; index < count; index += 1) {
      const category = categories[(dayOffset * 3 + index) % categories.length];
      const channel = channels[(dayOffset + index) % channels.length];
      const hard = category === 'phishing_bancario' || category === 'truffa_figlio';
      const correct = index % (hard ? 3 : 5) !== 0;
      const fastBonus = correct && index % 2 === 0 ? 4 : 0;
      const comboBonus = correct ? Math.min(10, (index % 4) * 2) : 0;
      insertAttempt(user.id, {
        category,
        channel,
        correct,
        points: correct ? 10 + fastBonus + comboBonus : 0,
        localDate,
      });
    }

    if (dayOffset <= 2) {
      insertGameSession(user.id, {
        mode: dayOffset === 0 ? 'blitz' : 'daily',
        total: 10,
        correct: dayOffset === 0 ? 7 : 8,
        durationSec: 260 + dayOffset * 20,
        points: 12,
        localDate,
      });
    }
  }

  console.log('Account demo creato: demo / demo1234');
}
