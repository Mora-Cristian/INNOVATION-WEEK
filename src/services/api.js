import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

/**
 * Client HTTP unico verso il backend SQL.
 *
 * L'indirizzo viene ricavato automaticamente in sviluppo:
 * - sul web usa l'host da cui è aperta l'app (localhost o IP del computer);
 * - su telefono/emulatore usa l'host del bundle Expo, cioè il computer che
 *   sta servendo l'app.
 *
 * Se il primo indirizzo non risponde (IPv6, DNS, pagina aperta su un host
 * strano), sul web vengono provati anche 127.0.0.1 e localhost: così il
 * backend in locale funziona comunque.
 *
 * Per un backend su un'altra macchina imposta EXPO_PUBLIC_API_URL, ad esempio:
 * EXPO_PUBLIC_API_URL=http://192.168.1.20:4000 npm start
 */

const API_PORT = 4000;

function normalizeHost(host) {
  if (!host) {
    return null;
  }

  let value = String(host).trim();
  // window.location.hostname può restituire un IPv6 con parentesi quadre.
  if (value.startsWith('[') && value.endsWith(']')) {
    value = value.slice(1, -1);
  }

  if (!value || value === '0.0.0.0' || value === '::' || value === '::1') {
    return '127.0.0.1';
  }

  if (Platform.OS === 'android' && (value === 'localhost' || value === '127.0.0.1')) {
    return '10.0.2.2';
  }

  return value;
}

function getDevHost() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return normalizeHost(window.location.hostname) ?? 'localhost';
    }
    return 'localhost';
  }

  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (typeof scriptURL === 'string') {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)/i);
    if (match?.[1]) {
      return normalizeHost(match[1]) ?? 'localhost';
    }
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.manifest2?.extra?.expoClient?.hostUri;
  if (typeof hostUri === 'string' && hostUri) {
    return normalizeHost(hostUri.split(':')[0]) ?? 'localhost';
  }

  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
}

function buildCandidateUrls() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) {
    return [configured.replace(/\/$/, '')];
  }

  const primary = `http://${getDevHost()}:${API_PORT}`;
  const candidates = [primary];

  if (Platform.OS === 'web') {
    candidates.push(`http://127.0.0.1:${API_PORT}`, `http://localhost:${API_PORT}`);
  }

  return [...new Set(candidates.map((url) => url.replace(/\/$/, '')))];
}

const API_CANDIDATES = buildCandidateUrls();

// Indirizzo mostrato nei messaggi e usato come default.
export const API_URL = API_CANDIDATES[0];

if (__DEV__) {
  // Utile per capire subito quale backend sta usando l'app.
  console.log(`[SafeClick] API: ${API_CANDIDATES.join(', ')}`);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function fetchFrom(baseUrl, path, { method, token, body, timeoutMs }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new ApiError(payload.error ?? 'Richiesta non riuscita.', response.status);
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

async function request(path, { method = 'GET', token, body, timeoutMs = 15000 } = {}) {
  let lastNetworkError = null;

  for (const baseUrl of API_CANDIDATES) {
    try {
      return await fetchFrom(baseUrl, path, { method, token, body, timeoutMs });
    } catch (error) {
      if (error instanceof ApiError) {
        // Il server ha risposto con un errore applicativo (es. password errata):
        // inutile provare altri indirizzi.
        throw error;
      }

      if (error.name === 'AbortError') {
        throw new ApiError('Il server non risponde. Riprova tra poco.', 0);
      }

      lastNetworkError = error;
    }
  }

  if (__DEV__) {
    console.warn('[SafeClick] Backend non raggiungibile.', lastNetworkError?.message, API_CANDIDATES);
  }

  throw new ApiError(
    `Server non raggiungibile (${API_CANDIDATES.join(' o ')}). Avvia il backend con "npm run server", ricarica la pagina e controlla che telefono e computer siano sulla stessa rete.`,
    0
  );
}

/** Verifica rapida che il backend risponda (usata dai pulsanti di riprova). */
export async function pingServer() {
  const payload = await request('/api/health');
  return Boolean(payload?.ok);
}

export function registerUser(username, password) {
  return request('/api/auth/register', {
    method: 'POST',
    body: { username, password },
  });
}

export function loginUser(username, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}

export function logoutUser(token) {
  return request('/api/auth/logout', { method: 'POST', token });
}

export function getMe(token) {
  return request('/api/me', { token });
}

export function postAttempt(token, attempt) {
  return request('/api/me/attempt', { method: 'POST', token, body: attempt });
}

export function postSession(token, session) {
  return request('/api/me/session', { method: 'POST', token, body: session });
}

export function deleteProgress(token) {
  return request('/api/me/progress', { method: 'DELETE', token });
}

export function deleteAccount(token) {
  return request('/api/me', { method: 'DELETE', token });
}
