import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Persistenza locale del solo token di sessione.
 * Credenziali e progressi restano nel database SQL del backend.
 */

const AUTH_TOKEN_KEY = '@safeclick/auth-token/v1';

export async function loadAuthToken() {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function saveAuthToken(token) {
  await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken() {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}

export { AUTH_TOKEN_KEY };
