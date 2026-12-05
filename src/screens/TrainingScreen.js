import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import FeedbackPanel from '../components/FeedbackPanel';
import MessagePreview from '../components/MessagePreview';
import ProgressBar from '../components/ProgressBar';
import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import StatTile from '../components/StatTile';
import { useSafeClick } from '../context/SafeClickContext';
import { getCategoryMeta, getChannelMeta, LEGIT_CATEGORY } from '../data/categories';
import { MESSAGES } from '../data/messages';
import { cardShadow, colors, heroGradient, radius } from '../theme';
import { selectSessionMessages } from '../utils/adaptive';
import { computeStreak, hasCompletedToday, toDateKey } from '../utils/date';
import { formatDuration, formatNumber, formatPercent, pluralize } from '../utils/format';

const SESSION_SIZE = 10;

export default function TrainingScreen({ navigation }) {
  const { progress, isReady, recordAttempt, completeSession } = useSafeClick();
  const [session, setSession] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const answerLock = useRef(false);
  const questionStart = useRef(Date.now());
  const scrollRef = useRef(null);

  const streak = computeStreak(progress.dailySessions);
  const completedToday = hasCompletedToday(progress.dailySessions);
  const accuracy = progress.totalAnswered
    ? progress.totalCorrect / progress.totalAnswered
    : 0;

  const todayEntries = progress.history.filter((entry) => entry.date === toDateKey());
  const todayCorrect = todayEntries.filter((entry) => entry.correct).length;

  const weakCategories = useMemo(
    () =>
      Object.entries(progress.categoryStats)
        .filter(([, stat]) => stat.attempts > 0 && stat.errors > 0)
        .map(([categoryId, stat]) => ({
          id: categoryId,
          ...getCategoryMeta(categoryId),
          attempts: stat.attempts,
          errors: stat.errors,
          errorRate: stat.errors / stat.attempts,
        }))
        .sort(
          (first, second) =>
            second.errorRate - first.errorRate || second.errors - first.errors
        )
        .slice(0, 3),
    [progress.categoryStats]
  );

  useEffect(() => {
    if (!session || session.finished) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSeconds((current) => current + 1);
      if (!session.answered) {
        setQuestionSeconds((current) => current + 1);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.finished, session?.answered]);

  useEffect(() => {
    if (!session?.answered) {
      return undefined;
    }

    const timeout = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 140);

    return () => clearTimeout(timeout);
  }, [session?.answered, session?.index]);

  const startSession = useCallback(() => {
    const selected = selectSessionMessages(MESSAGES, progress.categoryStats, {
      size: SESSION_SIZE,
    });

    if (selected.length === 0) {
      return;
    }

    answerLock.current = false;
    questionStart.current = Date.now();
    setSeconds(0);
    setQuestionSeconds(0);
    setSession({
      messages: selected,
      index: 0,
      answered: null,
      results: [],
      finished: false,
      combo: 0,
      bestCombo: 0,
      bonusPoints: 0,
      mode: 'daily',
    });
  }, [progress.categoryStats]);

  function handleAnswer(choice) {
    if (!session || session.answered || answerLock.current) {
      return;
    }

    answerLock.current = true;
    const message = session.messages[session.index];
    const correct = (choice === 'truffa') === message.eTruffa;
    const elapsed = Date.now() - questionStart.current;
    const fast = elapsed <= 6000;
    const boss = session.index === session.messages.length - 1;
    const nextCombo = correct ? (session.combo ?? 0) + 1 : 0;
    const comboBonus = correct ? Math.min(10, Math.max(0, (nextCombo - 1) * 2)) : 0;
    const basePoints = boss ? 20 : 10;
    const speedBonus = correct && fast ? 4 : 0;
    const points = correct ? basePoints + speedBonus + comboBonus : 0;

    recordAttempt(message, correct, points);
    setSession((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        combo: nextCombo,
        bestCombo: Math.max(current.bestCombo ?? 0, nextCombo),
        answered: {
          choice,
          isCorrect: correct,
          points,
          basePoints,
          speed: speedBonus,
          combo: nextCombo,
          comboBonus,
          boss,
        },
        results: [
          ...current.results,
          { category: message.categoria, channel: message.canale, correct, points },
        ],
      };
    });
  }

  function handleSolveClue(points) {
    setSession((current) =>
      current ? { ...current, bonusPoints: (current.bonusPoints ?? 0) + points } : current
    );
  }

  function handleNext() {
    if (!session) {
      return;
    }

    const isLast = session.index === session.messages.length - 1;

    if (isLast) {
      completeSession({
        durationSec: seconds,
        results: session.results,
        bonusPoints: session.bonusPoints ?? 0,
        mode: session.mode ?? 'daily',
      });
      setSession((current) => (current ? { ...current, finished: true } : current));
      return;
    }

    answerLock.current = false;
    questionStart.current = Date.now();
    setQuestionSeconds(0);
    setSession((current) =>
      current
        ? {
            ...current,
            index: current.index + 1,
            answered: null,
          }
        : current
    );
  }

  function closeSession() {
    if (!session || session.finished) {
      setSession(null);
      return;
    }

    const message = 'Vuoi uscire dall’allenamento? Le risposte già date restano salvate.';

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        setSession(null);
      }
      return;
    }

    Alert.alert('Esci dall’allenamento', message, [
      { text: 'Continua', style: 'cancel' },
      { text: 'Esci', style: 'destructive', onPress: () => setSession(null) },
    ]);
  }

  if (!isReady) {
    return (
      <ScreenContainer>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Preparo la palestra…</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (session?.finished) {
    return (
      <SessionSummary
        session={session}
        streak={streak}
        points={progress.points}
        bonusPoints={session.bonusPoints ?? 0}
        onRestart={startSession}
        onExit={() => setSession(null)}
      />
    );
  }

  if (session) {
    const message = session.messages[session.index];
    const channel = getChannelMeta(message.canale);
    const isLast = session.index === session.messages.length - 1;
    const progressValue =
      (session.index + (session.answered ? 1 : 0)) / session.messages.length;

    return (
      <ScreenContainer scrollRef={scrollRef}>
        <View style={styles.sessionTop}>
          <Pressable
            onPress={closeSession}
            accessibilityRole="button"
            accessibilityLabel="Esci dall'allenamento"
            hitSlop={8}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </Pressable>

          <View style={styles.sessionTopCenter}>
            <Text style={styles.sessionKicker}>ALLENAMENTO</Text>
            <Text style={styles.sessionCounter}>
              Messaggio {session.index + 1} di {session.messages.length}
            </Text>
          </View>

          <View style={styles.timerPill}>
            <Ionicons name="time-outline" size={14} color={colors.primary} />
            <Text style={styles.timerText}>{formatDuration(seconds)}</Text>
          </View>
        </View>

        <ProgressBar value={progressValue} height={9} />

        <View style={styles.sessionMetaRow}>
          <View style={styles.channelPill}>
            <Ionicons name={channel.icon} size={14} color={colors.primary} />
            <Text style={styles.channelPillText}>{channel.label}</Text>
          </View>
          <View style={styles.hudRight}>
            {session.combo >= 2 ? (
              <View style={styles.comboPill}>
                <Ionicons name="flame" size={12} color={colors.primary} />
                <Text style={styles.comboPillText}>COMBO x{session.combo}</Text>
              </View>
            ) : null}
            {isLast ? (
              <View style={styles.bossPill}>
                <Ionicons name="trophy" size={11} color={colors.onPrimary} />
                <Text style={styles.bossPillText}>FINALE x2</Text>
              </View>
            ) : null}
          </View>
        </View>
        <Text style={styles.sessionHint}>
          {session.answered
            ? 'Rileggi gli indizi evidenziati'
            : questionSeconds <= 6
              ? 'Rispondi veloce per il bonus!'
              : 'Cosa faresti?'}
        </Text>

        <MessagePreview message={message} revealed={Boolean(session.answered)} />

        {session.answered ? (
          <FeedbackPanel
            message={message}
            answered={session.answered}
            isLast={isLast}
            onNext={handleNext}
            onSolveClue={handleSolveClue}
          />
        ) : (
          <View style={styles.answerArea}>
            <Text style={styles.answerQuestion}>Questo messaggio è…</Text>
            <View style={styles.answerRow}>
              <Pressable
                onPress={() => handleAnswer('truffa')}
                accessibilityRole="button"
                accessibilityLabel="Rispondi Truffa"
                style={({ pressed }) => [
                  styles.answerButton,
                  styles.scamButton,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.answerIcon, styles.scamIcon]}>
                  <Ionicons name="warning-outline" size={23} color={colors.danger} />
                </View>
                <Text style={styles.answerLabel}>Truffa</Text>
                <Text style={styles.answerSubLabel}>Non fidarti</Text>
              </Pressable>

              <Pressable
                onPress={() => handleAnswer('sicuro')}
                accessibilityRole="button"
                accessibilityLabel="Rispondi Sicuro"
                style={({ pressed }) => [
                  styles.answerButton,
                  styles.safeButton,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.answerIcon, styles.safeIcon]}>
                  <Ionicons name="shield-checkmark-outline" size={23} color={colors.success} />
                </View>
                <Text style={styles.answerLabel}>Sicuro</Text>
                <Text style={styles.answerSubLabel}>Fidati</Text>
              </Pressable>
            </View>
            <Text style={styles.answerHint}>
              Controlla mittente, link e richieste di dati o denaro.
            </Text>
          </View>
        )}
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={styles.brand} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          SAFECLICK<Text style={styles.brandDot}>.</Text>
        </Text>
        <View style={styles.streakChip}>
          <Ionicons name="flame" size={16} color={colors.primary} />
          <Text style={styles.streakChipText}>{pluralize(streak, 'giorno', 'giorni')}</Text>
        </View>
      </View>

      <Text style={styles.kicker}>PALESTRA ANTI-TRUFFA</Text>
      <Text style={styles.title}>5 minuti. Ogni giorno.</Text>
      <Text style={styles.lead}>
        Allenati a riconoscere email, SMS e chat sospette. Alla fine di ogni messaggio scopri
        il perché e porti a casa una mini-lezione.
      </Text>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOrbLarge} />
        <View style={styles.heroOrbSmall} />

        <View style={styles.heroTop}>
          <View style={styles.heroTexts}>
            <Text style={styles.heroKicker}>SESSIONE GIORNALIERA</Text>
            <Text style={styles.heroTitle}>
              {completedToday ? 'Oggi l’hai già fatto.' : 'La palestra è aperta.'}
            </Text>
            {completedToday && todayEntries.length > 0 ? (
              <Text style={styles.heroToday}>
                Oggi: {todayCorrect}/{todayEntries.length} risposte corrette
              </Text>
            ) : (
              <Text style={styles.heroToday}>10 messaggi realistici, nessun rischio reale.</Text>
            )}
          </View>
          <View style={styles.heroBadge}>
            <Ionicons
              name={completedToday ? 'checkmark-circle' : 'barbell'}
              size={25}
              color={colors.white}
            />
          </View>
        </View>

        <View style={styles.heroMetaRow}>
          <HeroMeta icon="time-outline" text="≈ 5 min" />
          <HeroMeta icon="albums-outline" text="10 messaggi" />
          <HeroMeta icon="sparkles-outline" text="adattiva" />
        </View>

        <Pressable
          onPress={startSession}
          accessibilityRole="button"
          style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
        >
          <Text style={styles.heroButtonText}>
            {completedToday ? 'Allenamento extra' : 'Inizia la sessione'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
        </Pressable>

        <Text style={styles.heroNote}>
          {completedToday
            ? 'La serie di oggi è al sicuro: un round extra non la interrompe.'
            : 'Almeno 3 messaggi saranno legittimi: non rispondere sempre “Truffa”.'}
        </Text>
      </LinearGradient>

      <View style={styles.statsGrid}>
        <StatTile
          icon="flame"
          value={`${streak} gg`}
          label="Streak"
          hint={streak > 0 ? `Record: ${progress.bestStreak} giorni` : 'Completa la prima sessione'}
        />
        <StatTile
          icon="trophy-outline"
          value={formatNumber(progress.points)}
          label="Punti"
          tone="success"
          hint="+10 base, bonus velocità e combo"
        />
        <StatTile
          icon="checkmark-done-outline"
          value={formatPercent(accuracy)}
          label="Precisione"
          tone="primary"
          hint={`${progress.totalCorrect}/${progress.totalAnswered || 0} corrette`}
        />
        <StatTile
          icon="calendar-outline"
          value={progress.sessionsCompleted}
          label="Sessioni"
          tone="neutral"
          hint={`${progress.totalAnswered} messaggi allenati`}
        />
      </View>

      <SectionTitle
        title="Punti da allenare"
        subtitle={
          weakCategories.length
            ? 'La prossima sessione darà più spazio a queste categorie.'
            : 'Dopo qualche risposta qui vedrai le categorie su cui lavorare.'
        }
      />

      {weakCategories.length === 0 ? (
        <View style={styles.goodCard}>
          <View style={styles.goodIcon}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.success} />
          </View>
          <View style={styles.goodTexts}>
            <Text style={styles.goodTitle}>
              {progress.totalAnswered
                ? 'Nessun punto debole evidente'
                : 'La tua prima sessione parte da qui'}
            </Text>
            <Text style={styles.goodText}>
              {progress.totalAnswered
                ? 'Continua così: il motore adattivo aumenterà la difficoltà quando sarai pronto.'
                : 'Rispondi a 10 messaggi: la sessione successiva si costruisce sui tuoi errori.'}
            </Text>
          </View>
        </View>
      ) : (
        weakCategories.map((category) => (
          <WeakSpot key={category.id} category={category} />
        ))
      )}

      <SectionTitle title="Come funziona" subtitle="Tre passi, cinque minuti" />
      <View style={styles.stepsCard}>
        <StepRow
          number="1"
          icon="mail-unread-outline"
          title="Leggi il messaggio"
          text="Email, SMS o chat con mittente, oggetto e dettagli realistici."
        />
        <StepRow
          number="2"
          icon="git-compare-outline"
          title="Scegli Truffa o Sicuro"
          text="Due pulsanti grandi, un timer indicativo e una barra di avanzamento."
          last
        />
        <StepRow
          number="3"
          icon="school-outline"
          title="Scopri il perché"
          text="Indizi evidenziati, spiegazione immediata e una mini-lezione pratica."
          last
        />
      </View>

      <Pressable
        onPress={() => navigation?.navigate('Privacy')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.privacyCard, pressed && styles.pressed]}
      >
        <View style={styles.privacyIcon}>
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
        </View>
        <View style={styles.privacyTexts}>
          <Text style={styles.privacyTitle}>Il tuo account</Text>
          <Text style={styles.privacyText}>
            Username e progressi sono nel database SQL. Niente nome, email o telefono.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.textDim} />
      </Pressable>

      <Text style={styles.footer}>SAFECLICK · prototipo per Innovation Week</Text>
    </ScreenContainer>
  );
}

function HeroMeta({ icon, text }) {
  return (
    <View style={styles.heroMeta}>
      <Ionicons name={icon} size={13} color="rgba(255, 255, 255, 0.85)" />
      <Text style={styles.heroMetaText}>{text}</Text>
    </View>
  );
}

function WeakSpot({ category }) {
  return (
    <View style={styles.weakCard}>
      <View style={styles.weakTop}>
        <View style={styles.weakIcon}>
          <Ionicons name={category.icon} size={17} color={colors.primary} />
        </View>
        <View style={styles.weakTexts}>
          <Text style={styles.weakTitle}>{category.label}</Text>
          <Text style={styles.weakMeta}>
            {category.errors} {category.errors === 1 ? 'errore' : 'errori'} su {category.attempts}{' '}
            · {formatPercent(category.errorRate)}
          </Text>
        </View>
        <Text style={styles.weakRate}>{formatPercent(category.errorRate)}</Text>
      </View>
      <ProgressBar value={category.errorRate} height={6} tone={colors.danger} />
    </View>
  );
}

function StepRow({ number, icon, title, text, last }) {
  return (
    <View style={[styles.stepRow, !last && styles.stepRowBorder]}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={styles.stepTexts}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepText}>{text}</Text>
      </View>
      <Ionicons name={icon} size={19} color={colors.textDim} />
    </View>
  );
}

function SessionSummary({ session, streak, points, bonusPoints, onRestart, onExit }) {
  const total = session.results.length;
  const correct = session.results.filter((result) => result.correct).length;
  const accuracy = total ? correct / total : 0;
  const earned =
    session.results.reduce((sum, result) => sum + (result.points ?? 0), 0) + bonusPoints;

  const categoryResults = Object.values(
    session.results.reduce((groups, result) => {
      const current = groups[result.category] ?? {
        id: result.category,
        ...getCategoryMeta(result.category),
        attempts: 0,
        correct: 0,
      };
      current.attempts += 1;
      current.correct += result.correct ? 1 : 0;
      groups[result.category] = current;
      return groups;
    }, {})
  ).sort((first, second) => first.correct / first.attempts - second.correct / second.attempts);

  const wrongCategories = categoryResults.filter(
    (category) => category.attempts > category.correct
  );

  return (
    <ScreenContainer>
      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summaryHero}
      >
        <View style={styles.summaryIcon}>
          <Ionicons name="trophy" size={27} color={colors.white} />
        </View>
        <Text style={styles.summaryKicker}>SESSIONE COMPLETATA</Text>
        <Text style={styles.summaryScore}>
          {correct}/{total}
        </Text>
        <Text style={styles.summaryScoreLabel}>risposte corrette</Text>

        <View style={styles.summaryStats}>
          <SummaryStat value={formatPercent(accuracy)} label="precisione" />
          <View style={styles.summaryDivider} />
          <SummaryStat value={`+${earned}`} label="punti" />
          <View style={styles.summaryDivider} />
          <SummaryStat value={`${streak}`} label="giorni di streak" />
        </View>
      </LinearGradient>

      <SectionTitle
        title="Il tuo riepilogo"
        subtitle={`Punteggio totale: ${formatNumber(points)} punti`}
      />

      <View style={styles.reviewCard}>
        {categoryResults.map((category, index) => {
          const categoryAccuracy = category.correct / category.attempts;
          return (
            <View
              key={category.id}
              style={[
                styles.reviewRow,
                index < categoryResults.length - 1 && styles.reviewRowBorder,
              ]}
            >
              <View style={styles.reviewIcon}>
                <Ionicons name={category.icon} size={16} color={colors.primary} />
              </View>
              <View style={styles.reviewTexts}>
                <View style={styles.reviewTop}>
                  <Text style={styles.reviewTitle}>{category.label}</Text>
                  <Text style={styles.reviewScore}>
                    {category.correct}/{category.attempts}
                  </Text>
                </View>
                <ProgressBar
                  value={categoryAccuracy}
                  height={5}
                  tone={categoryAccuracy === 1 ? colors.success : colors.primary}
                />
              </View>
            </View>
          );
        })}
      </View>

      {wrongCategories.length > 0 ? (
        <View style={styles.adaptiveCard}>
          <Ionicons name="sparkles-outline" size={19} color={colors.primary} />
          <Text style={styles.adaptiveCardText}>
            Hai sbagliato {wrongCategories.map((category) => category.label).join(', ')}. La
            prossima sessione includerà più messaggi di{' '}
            {wrongCategories.length === 1 ? 'questa categoria' : 'queste categorie'}.
          </Text>
        </View>
      ) : (
        <View style={[styles.adaptiveCard, styles.adaptiveCardSuccess]}>
          <Ionicons name="shield-checkmark-outline" size={19} color={colors.success} />
          <Text style={styles.adaptiveCardText}>
            Nessun errore in questa sessione. Il mix resterà bilanciato con almeno il 30% di
            messaggi legittimi.
          </Text>
        </View>
      )}

      <Pressable
        onPress={onRestart}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
      >
        <Ionicons name="refresh" size={17} color={colors.onPrimary} />
        <Text style={styles.primaryButtonText}>Nuova sessione adattiva</Text>
      </Pressable>

      <Pressable
        onPress={onExit}
        accessibilityRole="button"
        style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
      >
        <Text style={styles.secondaryButtonText}>Torna alla palestra</Text>
      </Pressable>
    </ScreenContainer>
  );
}

function SummaryStat({ value, label }) {
  return (
    <View style={styles.summaryStat}>
      <Text style={styles.summaryStatValue}>{value}</Text>
      <Text style={styles.summaryStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 90,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 14,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  brand: {
    color: colors.primary,
    flexShrink: 1,
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 0.5,
    lineHeight: 44,
  },
  brandDot: {
    color: colors.text,
  },
  streakChip: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.26)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  streakChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  kicker: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.7,
    marginTop: 18,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.9,
    marginTop: 6,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 620,
  },
  hero: {
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.xl,
    borderWidth: 1,
    marginTop: 20,
    overflow: 'hidden',
    padding: 18,
  },
  heroOrbLarge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radius.pill,
    height: 180,
    position: 'absolute',
    right: -55,
    top: -70,
    width: 180,
  },
  heroOrbSmall: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: radius.pill,
    bottom: -65,
    height: 140,
    left: -45,
    position: 'absolute',
    width: 140,
  },
  heroTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  heroTexts: {
    flex: 1,
  },
  heroKicker: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 5,
  },
  heroToday: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },
  heroBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderColor: 'rgba(255, 255, 255, 0.32)',
    borderRadius: radius.lg,
    borderWidth: 1,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  heroMeta: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  heroMetaText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 10,
    fontWeight: '700',
  },
  heroButton: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 15,
  },
  heroButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  heroNote: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 10,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  goodCard: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 15,
  },
  goodIcon: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  goodTexts: {
    flex: 1,
  },
  goodTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  goodText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  weakCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: 9,
    padding: 13,
  },
  weakTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  weakIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  weakTexts: {
    flex: 1,
  },
  weakTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  weakMeta: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  weakRate: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  stepsCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stepRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  stepRowBorder: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  stepNumber: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  stepNumberText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: '900',
  },
  stepTexts: {
    flex: 1,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  stepText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  privacyCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    padding: 15,
  },
  privacyIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  privacyTexts: {
    flex: 1,
  },
  privacyTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  privacyText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  footer: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: 30,
    textAlign: 'center',
  },
  sessionTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 13,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  sessionTopCenter: {
    flex: 1,
  },
  sessionKicker: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  sessionCounter: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  timerPill: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  timerText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sessionMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 11,
    marginTop: 11,
  },
  channelPill: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  channelPillText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  hudRight: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  comboPill: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.3)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  comboPillText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  bossPill: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  bossPillText: {
    color: colors.onPrimary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  sessionHint: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '600',
  },
  answerArea: {
    marginTop: 14,
  },
  answerQuestion: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
    textAlign: 'center',
  },
  answerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  answerButton: {
    alignItems: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 15,
  },
  scamButton: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(217, 45, 32, 0.35)',
  },
  safeButton: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(18, 135, 74, 0.35)',
  },
  answerIcon: {
    alignItems: 'center',
    borderRadius: radius.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  scamIcon: {
    backgroundColor: 'rgba(217, 45, 32, 0.10)',
  },
  safeIcon: {
    backgroundColor: 'rgba(18, 135, 74, 0.10)',
  },
  answerLabel: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 8,
  },
  answerSubLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  answerHint: {
    color: colors.textDim,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 10,
    textAlign: 'center',
  },
  summaryHero: {
    alignItems: 'center',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 22,
  },
  summaryIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radius.pill,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  summaryKicker: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginTop: 12,
  },
  summaryScore: {
    color: colors.white,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
    marginTop: 4,
  },
  summaryScoreLabel: {
    color: 'rgba(255, 255, 255, 0.76)',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryStats: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: radius.lg,
    flexDirection: 'row',
    marginTop: 18,
    paddingVertical: 12,
  },
  summaryStat: {
    alignItems: 'center',
    flex: 1,
  },
  summaryStatValue: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '900',
  },
  summaryStatLabel: {
    color: 'rgba(255, 255, 255, 0.74)',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  summaryDivider: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    height: 28,
    width: 1,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  reviewRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
    padding: 13,
  },
  reviewRowBorder: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  reviewIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  reviewTexts: {
    flex: 1,
  },
  reviewTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  reviewTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  reviewScore: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  adaptiveCard: {
    alignItems: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.28)',
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    padding: 13,
  },
  adaptiveCardSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(18, 135, 74, 0.3)',
  },
  adaptiveCardText: {
    color: colors.text,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 15,
  },
  primaryButtonText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 13,
  },
  secondaryButtonText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
});
