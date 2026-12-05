/**
 * Verifica rapida dell'API con il server già avviato (`npm run server`).
 * Crea un utente di test, registra un tentativo e una sessione, poi lo elimina.
 */

const BASE_URL = process.env.SAFECLICK_API_URL ?? 'http://localhost:4000';
const suffix = Date.now().toString().slice(-6);
const username = `test_${suffix}`;
const password = 'password123';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function call(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${method} ${path} → ${response.status}: ${payload.error ?? 'errore'}`);
  }
  return payload;
}

const health = await call('/api/health');
assert(health.ok, 'Health check non riuscito.');

const registered = await call('/api/auth/register', {
  method: 'POST',
  body: { username, password },
});
assert(registered.token, 'Token mancante dopo la registrazione.');
assert(registered.user.username === username, 'Username non restituito.');

const login = await call('/api/auth/login', {
  method: 'POST',
  body: { username, password },
});
assert(login.token, 'Token mancante dopo il login.');

await call('/api/me/attempt', {
  method: 'POST',
  token: login.token,
  body: {
    category: 'phishing_bancario',
    channel: 'email',
    correct: false,
    points: 0,
    localDate: new Date().toISOString().slice(0, 10),
  },
});

await call('/api/me/attempt', {
  method: 'POST',
  token: login.token,
  body: {
    category: 'phishing_bancario',
    channel: 'email',
    correct: true,
    points: 18,
    localDate: new Date().toISOString().slice(0, 10),
  },
});

const session = await call('/api/me/session', {
  method: 'POST',
  token: login.token,
  body: {
    mode: 'daily',
    total: 10,
    correct: 8,
    durationSec: 240,
    points: 12,
    localDate: new Date().toISOString().slice(0, 10),
  },
});

assert(session.stats.totals.attempts === 2, 'Tentativi non registrati.');
assert(session.stats.totals.points === 30, 'Punteggio aggregato errato.');
assert(session.stats.totals.sessions === 1, 'Sessione non registrata.');
assert(
  session.stats.categories.some((category) => category.id === 'phishing_bancario'),
  'Statistica categoria mancante.'
);

const me = await call('/api/me', { token: login.token });
assert(me.stats.totals.attempts === 2, 'GET /api/me non aggiornato.');
assert(me.stats.dailySessions.length === 1, 'Giorno di sessione mancante.');

await call('/api/me/progress', { method: 'DELETE', token: login.token });
const cleared = await call('/api/me', { token: login.token });
assert(cleared.stats.totals.attempts === 0, 'Reset progressi non riuscito.');

await call('/api/me', { method: 'DELETE', token: login.token });

console.log('OK API SafeClick');
console.log(`Utente test creato e eliminato: ${username}`);
console.log('Login, tentativi, sessioni, statistiche e reset verificati.');
