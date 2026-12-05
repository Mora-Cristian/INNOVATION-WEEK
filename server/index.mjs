import { createServer } from 'node:http';

import {
  createSessionToken,
  createUser,
  deleteSession,
  deleteUser,
  deleteUserProgress,
  findUserByToken,
  findUserByUsername,
  getStatsForUser,
  insertAttempt,
  insertGameSession,
  seedDemoUser,
  verifyPassword,
} from './db.mjs';

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? '0.0.0.0';
const MAX_BODY_BYTES = 1024 * 1024;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Richiesta troppo grande.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(new HttpError(400, 'JSON non valido.'));
      }
    });

    req.on('error', reject);
  });
}

function requireUser(req) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = findUserByToken(token);

  if (!user) {
    throw new HttpError(401, 'Sessione non valida. Effettua di nuovo il login.');
  }

  return { user, token };
}

function validateUsername(value) {
  const username = String(value ?? '').trim();
  if (!/^[a-zA-Z0-9._-]{3,24}$/.test(username)) {
    throw new HttpError(
      400,
      'Username non valido: usa da 3 a 24 caratteri tra lettere, numeri, punto, trattino e underscore.'
    );
  }
  return username;
}

function validatePassword(value) {
  const password = String(value ?? '');
  if (password.length < 8 || password.length > 128) {
    throw new HttpError(400, 'La password deve avere da 8 a 128 caratteri.');
  }
  return password;
}

function validateLocalDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function validateAttempt(body) {
  const category = String(body.category ?? '');
  const channel = String(body.channel ?? '');
  const points = Number(body.points ?? 0);

  if (!/^[a-z0-9_]{1,40}$/.test(category)) {
    throw new HttpError(400, 'Categoria non valida.');
  }
  if (!['email', 'sms', 'chat'].includes(channel)) {
    throw new HttpError(400, 'Canale non valido.');
  }
  if (typeof body.correct !== 'boolean') {
    throw new HttpError(400, 'Esito non valido.');
  }
  if (!Number.isInteger(points) || points < 0 || points > 200) {
    throw new HttpError(400, 'Punteggio non valido.');
  }

  return {
    category,
    channel,
    correct: body.correct,
    points,
    localDate: validateLocalDate(body.localDate),
  };
}

function validateSession(body) {
  const mode = body.mode === 'blitz' ? 'blitz' : 'daily';
  const total = Number(body.total ?? 0);
  const correct = Number(body.correct ?? 0);
  const durationSec = Number(body.durationSec ?? 0);
  const points = Number(body.points ?? 0);

  if (!Number.isInteger(total) || total < 0 || total > 500) {
    throw new HttpError(400, 'Numero di messaggi non valido.');
  }
  if (!Number.isInteger(correct) || correct < 0 || correct > total) {
    throw new HttpError(400, 'Risposte corrette non valide.');
  }
  if (!Number.isInteger(durationSec) || durationSec < 0 || durationSec > 86400) {
    throw new HttpError(400, 'Durata non valida.');
  }
  if (!Number.isInteger(points) || points < 0 || points > 5000) {
    throw new HttpError(400, 'Bonus non valido.');
  }

  return {
    mode,
    total,
    correct,
    durationSec,
    points,
    localDate: validateLocalDate(body.localDate),
  };
}

async function handle(req, res) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true, service: 'SafeClick API' });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/auth/register') {
    const body = await readJson(req);
    const username = validateUsername(body.username);
    const password = validatePassword(body.password);

    if (findUserByUsername(username)) {
      throw new HttpError(409, 'Questo username è già stato scelto.');
    }

    const user = createUser(username, password);
    const token = createSessionToken(user.id);
    sendJson(res, 201, { token, user, stats: getStatsForUser(user.id) });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJson(req);
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');
    const row = findUserByUsername(username);

    if (!row || !verifyPassword(password, row.password_salt, row.password_hash)) {
      throw new HttpError(401, 'Username o password non corretti.');
    }

    const user = { id: row.id, username: row.username, createdAt: row.created_at };
    const token = createSessionToken(user.id);
    sendJson(res, 200, { token, user, stats: getStatsForUser(user.id) });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (token) {
      deleteSession(token);
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/me') {
    const { user } = requireUser(req);
    sendJson(res, 200, { user, stats: getStatsForUser(user.id) });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/me/attempt') {
    const { user } = requireUser(req);
    const attempt = validateAttempt(await readJson(req));
    insertAttempt(user.id, attempt);
    sendJson(res, 201, { ok: true, points: attempt.points });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/me/session') {
    const { user } = requireUser(req);
    const session = validateSession(await readJson(req));
    const id = insertGameSession(user.id, session);
    sendJson(res, 201, { ok: true, id, stats: getStatsForUser(user.id) });
    return;
  }

  if (req.method === 'DELETE' && pathname === '/api/me/progress') {
    const { user } = requireUser(req);
    deleteUserProgress(user.id);
    sendJson(res, 200, { ok: true, stats: getStatsForUser(user.id) });
    return;
  }

  if (req.method === 'DELETE' && pathname === '/api/me') {
    const { user } = requireUser(req);
    deleteUser(user.id);
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'GET' && pathname === '/') {
    sendJson(res, 200, {
      service: 'SafeClick API',
      endpoints: [
        'GET /api/health',
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'GET /api/me',
        'POST /api/me/attempt',
        'POST /api/me/session',
        'DELETE /api/me/progress',
        'DELETE /api/me',
      ],
    });
    return;
  }

  throw new HttpError(404, 'Endpoint non trovato.');
}

seedDemoUser();

const server = createServer((req, res) => {
  handle(req, res).catch((error) => {
    if (error instanceof HttpError) {
      sendJson(res, error.status, { error: error.message });
      return;
    }
    console.error('Errore API SafeClick:', error);
    sendJson(res, 500, { error: 'Errore interno del server.' });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`SafeClick API in ascolto su http://localhost:${PORT}`);
  console.log('Database SQL: server/data/safeclick.db');
});
