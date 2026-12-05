import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { postAttempt, postSession, deleteProgress } from '../services/api';
import { computeStreak, toDateKey } from '../utils/date';
import { useAuth } from './AuthContext';

const SafeClickContext = createContext(null);

export function createEmptyProgress() {
  return {
    points: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    sessionsCompleted: 0,
    bestStreak: 0,
    dailySessions: [],
    categoryStats: {},
    channelStats: {},
    history: [],
    recentSessions: [],
    lastSession: null,
  };
}

/**
 * Converte gli aggregati del backend nella forma usata dall'interfaccia.
 * Ogni utente riceve solo i propri dati: nessun dato di altri studenti.
 */
export function progressFromStats(stats) {
  if (!stats) {
    return createEmptyProgress();
  }

  const categories = Object.fromEntries(
    (stats.categories ?? []).map((category) => [
      category.id,
      {
        attempts: category.attempts ?? 0,
        errors: category.errors ?? 0,
        correct: category.correct ?? 0,
      },
    ])
  );

  const channels = Object.fromEntries(
    (stats.channels ?? []).map((channel) => [
      channel.id,
      {
        attempts: channel.attempts ?? 0,
        errors: channel.errors ?? 0,
        correct: channel.correct ?? 0,
      },
    ])
  );

  const history = (stats.recentAttempts ?? []).map((attempt) => ({
    at: attempt.at,
    date: attempt.date,
    category: attempt.category,
    channel: attempt.channel,
    correct: Boolean(attempt.correct),
    points: attempt.points ?? 0,
  }));

  const last = stats.recentSessions?.[0];

  return {
    points: stats.totals?.points ?? 0,
    totalAnswered: stats.totals?.attempts ?? 0,
    totalCorrect: stats.totals?.correct ?? 0,
    sessionsCompleted: stats.totals?.sessions ?? 0,
    bestStreak: stats.totals?.bestStreak ?? 0,
    dailySessions: stats.dailySessions ?? [],
    categoryStats: categories,
    channelStats: channels,
    history,
    recentSessions: (stats.recentSessions ?? []).map((session) => ({
      date: session.date,
      total: session.total,
      correct: session.correct,
      durationSec: session.durationSec,
      mode: session.mode,
      points: session.points,
      at: session.at,
    })),
    lastSession: last
      ? {
          date: last.date,
          total: last.total,
          correct: last.correct,
          durationSec: last.durationSec,
          mode: last.mode,
          points: last.points,
        }
      : null,
  };
}

function updateCounter(map, id, correct) {
  const current = map[id] ?? { attempts: 0, errors: 0, correct: 0 };
  return {
    ...map,
    [id]: {
      attempts: current.attempts + 1,
      errors: current.errors + (correct ? 0 : 1),
      correct: current.correct + (correct ? 1 : 0),
    },
  };
}

/**
 * Stato di gioco dell'utente collegato.
 * I dati arrivano dal backend SQL; gli aggiornamenti locali sono ottimistici
 * e vengono riconciliati con gli aggregati del server.
 */
export function SafeClickProvider({ children }) {
  const { token, stats, setStatsFromServer } = useAuth();
  const [progress, setProgress] = useState(() => progressFromStats(stats));
  const [isReady, setIsReady] = useState(false);
  const pendingAttempts = useRef(new Set());

  useEffect(() => {
    setProgress(progressFromStats(stats));
    setIsReady(true);
  }, [stats]);

  const recordAttempt = useCallback(
    (message, correct, points = correct ? 10 : 0) => {
      setProgress((current) => ({
        ...current,
        points: current.points + (correct ? points : 0),
        totalAnswered: current.totalAnswered + 1,
        totalCorrect: current.totalCorrect + (correct ? 1 : 0),
        categoryStats: updateCounter(current.categoryStats, message.categoria, correct),
        channelStats: updateCounter(current.channelStats, message.canale, correct),
        history: [
          ...current.history.slice(-199),
          {
            at: new Date().toISOString(),
            date: toDateKey(),
            category: message.categoria,
            channel: message.canale,
            correct: Boolean(correct),
            points: correct ? points : 0,
          },
        ],
      }));

      if (!token) {
        return;
      }

      const request = postAttempt(token, {
        category: message.categoria,
        channel: message.canale,
        correct: Boolean(correct),
        points: correct ? points : 0,
        localDate: toDateKey(),
      })
        .catch((error) => {
          console.warn('Tentativo non sincronizzato con il server.', error.message);
        })
        .finally(() => {
          pendingAttempts.current.delete(request);
        });

      pendingAttempts.current.add(request);
    },
    [token]
  );

  const completeSession = useCallback(
    async ({ durationSec = 0, results = [], bonusPoints = 0, mode = 'daily' } = {}) => {
      const today = toDateKey();
      const correct = results.filter((result) => result.correct).length;

      setProgress((current) => {
        const dailySessions = current.dailySessions.includes(today)
          ? current.dailySessions
          : [...current.dailySessions, today].slice(-3660);
        const nextStreak = computeStreak(dailySessions);

        return {
          ...current,
          points: current.points + bonusPoints,
          sessionsCompleted: current.sessionsCompleted + 1,
          dailySessions,
          bestStreak: Math.max(current.bestStreak, nextStreak),
          lastSession: {
            date: today,
            total: results.length,
            correct,
            durationSec,
            mode,
            points: bonusPoints,
          },
        };
      });

      if (!token) {
        return;
      }

      try {
        if (pendingAttempts.current.size > 0) {
          await Promise.allSettled([...pendingAttempts.current]);
        }

        const response = await postSession(token, {
          mode,
          total: results.length,
          correct,
          durationSec,
          points: bonusPoints,
          localDate: today,
        });
        setStatsFromServer(response.stats);
      } catch (error) {
        console.warn('Sessione non sincronizzata con il server.', error.message);
      }
    },
    [token, setStatsFromServer]
  );

  const resetAllData = useCallback(async () => {
    try {
      if (token) {
        if (pendingAttempts.current.size > 0) {
          await Promise.allSettled([...pendingAttempts.current]);
        }
        const response = await deleteProgress(token);
        setStatsFromServer(response.stats);
      }
    } catch (error) {
      console.warn('Reset remoto non riuscito.', error.message);
    } finally {
      setProgress(createEmptyProgress());
    }
  }, [token, setStatsFromServer]);

  const value = useMemo(
    () => ({
      progress,
      isReady,
      recordAttempt,
      completeSession,
      resetAllData,
    }),
    [progress, isReady, recordAttempt, completeSession, resetAllData]
  );

  return <SafeClickContext.Provider value={value}>{children}</SafeClickContext.Provider>;
}

export function useSafeClick() {
  const context = useContext(SafeClickContext);

  if (!context) {
    throw new Error('useSafeClick deve essere usato dentro <SafeClickProvider>.');
  }

  return context;
}
