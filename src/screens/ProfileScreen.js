import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import EmptyState from '../components/EmptyState';
import ProgressBar from '../components/ProgressBar';
import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import StatTile from '../components/StatTile';
import { useAuth } from '../context/AuthContext';
import { useSafeClick } from '../context/SafeClickContext';
import { getCategoryMeta } from '../data/categories';
import { cardShadow, colors, heroGradient, radius } from '../theme';
import { computeStreak, formatDateKey } from '../utils/date';
import { formatDuration, formatNumber, formatPercent } from '../utils/format';

export default function ProfileScreen({ navigation }) {
  const { user, logout, deleteAccount } = useAuth();
  const { progress, resetAllData } = useSafeClick();
  const [busy, setBusy] = useState(false);

  const streak = computeStreak(progress.dailySessions);
  const accuracy = progress.totalAnswered
    ? progress.totalCorrect / progress.totalAnswered
    : 0;
  const initial = (user?.username ?? 'U').slice(0, 1).toUpperCase();
  const memberSince = user?.createdAt ? formatDateKey(user.createdAt.slice(0, 10)) : null;

  const categories = useMemo(
    () =>
      Object.entries(progress.categoryStats)
        .filter(([, stat]) => stat.attempts > 0)
        .map(([categoryId, stat]) => ({
          id: categoryId,
          ...getCategoryMeta(categoryId),
          attempts: stat.attempts,
          errors: stat.errors,
          correct: stat.correct,
          errorRate: stat.errors / stat.attempts,
        }))
        .sort(
          (first, second) =>
            second.errorRate - first.errorRate || second.attempts - first.attempts
        ),
    [progress.categoryStats]
  );

  async function handleLogout() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await logout();
    } finally {
      setBusy(false);
    }
  }

  function confirmAction({ title, message, confirmLabel, onConfirm }) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        onConfirm();
      }
      return;
    }

    Alert.alert(title, message, [
      { text: 'Annulla', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ]);
  }

  async function handleResetProgress() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await resetAllData();
    } finally {
      setBusy(false);
    }
  }

  function handleResetRequest() {
    confirmAction({
      title: 'Azzera i progressi',
      message:
        'Vuoi cancellare risposte, punti, streak e cronologia? L’account resta attivo e potrai ricominciare da zero.',
      confirmLabel: 'Azzera',
      onConfirm: handleResetProgress,
    });
  }

  async function handleDeleteAccount() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await deleteAccount();
    } finally {
      setBusy(false);
    }
  }

  function handleDeleteRequest() {
    confirmAction({
      title: 'Elimina account',
      message:
        'Vuoi eliminare definitivamente account e progressi? L’operazione non si può annullare.',
      confirmLabel: 'Elimina',
      onConfirm: handleDeleteAccount,
    });
  }

  return (
    <ScreenContainer>
      <Text style={styles.kicker}>PROFILO</Text>
      <Text style={styles.title}>Il tuo account, i tuoi progressi.</Text>
      <Text style={styles.lead}>
        Uno username scelto da te, una password salvata come hash e i dati nel database SQL. Niente
        nome, cognome, email o numero di telefono.
      </Text>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.identity}
      >
        <View style={styles.identityOrb} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.identityTexts}>
          <Text style={styles.identityName}>{user?.username ?? 'Atleta'}</Text>
          <Text style={styles.identityRole}>
            {memberSince ? `Account attivo dal ${memberSince}` : 'Account personale SafeClick'}
          </Text>
        </View>
        <View style={styles.identityBadge}>
          <Ionicons name="person-circle" size={14} color={colors.white} />
          <Text style={styles.identityBadgeText}>ACCOUNT</Text>
        </View>
      </LinearGradient>

      <View style={styles.statsGrid}>
        <StatTile
          icon="flame"
          value={`${streak} gg`}
          label="Streak"
          hint={`Record ${progress.bestStreak} giorni`}
        />
        <StatTile
          icon="trophy-outline"
          value={formatNumber(progress.points)}
          label="Punti"
          tone="success"
          hint="con bonus velocità e combo"
        />
        <StatTile
          icon="calendar-outline"
          value={progress.sessionsCompleted}
          label="Sessioni"
          tone="neutral"
          hint={`${progress.totalAnswered} risposte`}
        />
        <StatTile
          icon="checkmark-done-outline"
          value={formatPercent(accuracy)}
          label="Precisione"
          tone="primary"
          hint={`${progress.totalCorrect} corrette`}
        />
      </View>

      <SectionTitle title="Account" subtitle="Accesso e sicurezza" />
      <View style={styles.card}>
        <InfoRow label="Username" value={user?.username ?? '—'} />
        <InfoRow label="Password" value="Salvata come hash (scrypt)" />
        <InfoRow label="Dati" value="Database SQL del server" />
        <InfoRow label="Report" value="Personale, solo per te" />
        <InfoRow label="Visibilità" value="Nessun nome reale" last />
      </View>

      <Pressable
        onPress={handleLogout}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.pressed,
          busy && styles.disabled,
        ]}
      >
        <Ionicons name="log-out-outline" size={17} color={colors.primary} />
        <Text style={styles.logoutButtonText}>Esci dall'account</Text>
      </Pressable>

      <SectionTitle
        title="Le tue categorie"
        subtitle="Tasso di errore per tipo di attacco"
      />
      {categories.length === 0 ? (
        <EmptyState
          icon="barbell-outline"
          title="Ancora nessun dato"
          message="Completa la prima sessione: qui vedrai quali categorie riconosci meglio e quali devi allenare."
          actionLabel="Vai all'allenamento"
          onAction={() => navigation?.navigate('Allenamento')}
        />
      ) : (
        <View style={styles.cardList}>
          {categories.map((category, index) => (
            <View
              key={category.id}
              style={[styles.categoryRow, index < categories.length - 1 && styles.rowBorder]}
            >
              <View style={styles.categoryTop}>
                <View style={styles.categoryIcon}>
                  <Ionicons name={category.icon} size={16} color={colors.primary} />
                </View>
                <View style={styles.categoryTexts}>
                  <Text style={styles.categoryTitle}>{category.label}</Text>
                  <Text style={styles.categoryMeta}>
                    {category.correct}/{category.attempts} corrette · {category.errors}{' '}
                    {category.errors === 1 ? 'errore' : 'errori'}
                  </Text>
                </View>
                <Text style={styles.categoryRate}>{formatPercent(category.errorRate)}</Text>
              </View>
              <ProgressBar
                value={category.errorRate}
                height={5}
                tone={category.errorRate > 0.3 ? colors.danger : colors.success}
              />
            </View>
          ))}
        </View>
      )}

      {progress.lastSession ? (
        <View style={styles.lastSessionCard}>
          <Ionicons name="time-outline" size={17} color={colors.primary} />
          <View style={styles.lastSessionTexts}>
            <Text style={styles.lastSessionTitle}>Ultima sessione</Text>
            <Text style={styles.lastSessionMeta}>
              {formatDateKey(progress.lastSession.date)} · {progress.lastSession.correct}/
              {progress.lastSession.total} corrette ·{' '}
              {formatDuration(progress.lastSession.durationSec)}
            </Text>
          </View>
        </View>
      ) : null}

      <SectionTitle title="Privacy e dati" subtitle="Tutto sotto il tuo controllo" />
      <Pressable
        onPress={() => navigation?.navigate('Privacy')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
      >
        <View style={styles.linkIcon}>
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
        </View>
        <View style={styles.linkTexts}>
          <Text style={styles.linkTitle}>Come trattiamo i dati</Text>
          <Text style={styles.linkText}>
            Informazioni semplici su cosa salviamo, cosa non salviamo e perché.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.textDim} />
      </Pressable>

      <Pressable
        onPress={handleResetRequest}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.resetButton,
          pressed && styles.pressed,
          busy && styles.disabled,
        ]}
      >
        <Ionicons name="refresh-outline" size={16} color={colors.primary} />
        <Text style={styles.resetButtonText}>Azzera solo i progressi</Text>
      </Pressable>

      <Pressable
        onPress={handleDeleteRequest}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.dangerButton,
          pressed && styles.pressed,
          busy && styles.disabled,
        ]}
      >
        <Ionicons name="trash-outline" size={16} color={colors.danger} />
        <Text style={styles.dangerButtonText}>Elimina account e dati</Text>
      </Pressable>

      <View style={styles.aboutCard}>
        <InfoRow label="App" value="SafeClick" />
        <InfoRow label="Versione" value="1.0.0" />
        <InfoRow label="Backend" value="Node + SQLite locale" />
        <InfoRow label="Report" value="Personale, esportabile CSV" />
        <InfoRow label="Contesto" value="Innovation Week" last />
      </View>

      <Text style={styles.footer}>
        Prototipo didattico per Innovation Week · account anonimo, nessun nome richiesto
      </Text>
    </ScreenContainer>
  );
}

function InfoRow({ label, value, last }) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    maxWidth: 620,
  },
  identity: {
    alignItems: 'center',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
    overflow: 'hidden',
    padding: 17,
  },
  identityOrb: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radius.pill,
    height: 150,
    position: 'absolute',
    right: -45,
    top: -60,
    width: 150,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  avatarText: {
    color: colors.onPrimary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  identityTexts: {
    flex: 1,
  },
  identityName: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
  identityRole: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  identityBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  identityBadgeText: {
    color: colors.white,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  logoutButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: 'rgba(29, 91, 240, 0.4)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  logoutButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  cardList: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  categoryRow: {
    padding: 13,
  },
  rowBorder: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  categoryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 9,
  },
  categoryIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  categoryTexts: {
    flex: 1,
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  categoryMeta: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  categoryRate: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  lastSessionCard: {
    alignItems: 'center',
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    padding: 13,
  },
  lastSessionTexts: {
    flex: 1,
  },
  lastSessionTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  lastSessionMeta: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  linkCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    padding: 14,
  },
  linkIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  linkTexts: {
    flex: 1,
  },
  linkTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  linkText: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  resetButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: 'rgba(29, 91, 240, 0.4)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  resetButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  dangerButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: 'rgba(217, 45, 32, 0.4)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginTop: 9,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  dangerButtonText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.55,
  },
  aboutCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 24,
    paddingHorizontal: 14,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  infoRowBorder: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  infoValue: {
    color: colors.text,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
  },
  footer: {
    color: colors.textDim,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 20,
    textAlign: 'center',
  },
});
