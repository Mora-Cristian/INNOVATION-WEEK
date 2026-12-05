import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = '@innovation-week/favorites';

const FavoritesContext = createContext(null);

/**
 * Salva i preferiti in locale su Android, iOS e web.
 * AsyncStorage usa localStorage quando l'app gira nel browser.
 */
export function FavoritesProvider({ children }) {
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadFavorites() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (isMounted && stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setFavoriteIds(parsed);
          }
        }
      } catch (error) {
        console.warn('Impossibile leggere i preferiti salvati.', error);
      } finally {
        if (isMounted) {
          setIsReady(true);
        }
      }
    }

    loadFavorites();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(favoriteIds)).catch((error) => {
      console.warn('Impossibile salvare i preferiti.', error);
    });
  }, [favoriteIds, isReady]);

  const toggleFavorite = useCallback((eventId) => {
    setFavoriteIds((current) =>
      current.includes(eventId)
        ? current.filter((id) => id !== eventId)
        : [...current, eventId]
    );
  }, []);

  const clearFavorites = useCallback(() => {
    setFavoriteIds([]);
  }, []);

  const isFavorite = useCallback(
    (eventId) => favoriteIds.includes(eventId),
    [favoriteIds]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      isReady,
      isFavorite,
      toggleFavorite,
      clearFavorites,
    }),
    [favoriteIds, isReady, isFavorite, toggleFavorite, clearFavorites]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error('useFavorites deve essere usato dentro <FavoritesProvider>.');
  }

  return context;
}
