import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import EmptyState from '../components/EmptyState';
import ProgressBar from '../components/ProgressBar';
import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import StatTile from '../components/StatTile';
import { useAuth } from '../context/AuthContext';
import { useSafeClick } from '../context/SafeClickContext';
import { CHANNEL_LIST } from '../data/categories';
import { exportReportCsv } from '../services/exportService';
import { getPersonalReport } from '../services/reportService';
import { cardShadow, colors, heroGradient, radius } from '../theme';
import { formatDateKey, formatDateTime } from '../utils/date';
import { formatDuration, formatNumber, formatPercent } from '../utils/format';

export default function ReportScreen({ navigation }) {
  const { user } = useAuth();
  const { progress } = useSafeClick();
  const [exportStatus, setExportStatus] = useState('idle');

  const report = useMemo(
    () => getPersonalReport({ user, progress }),
    [user, progress]
  );

  const hasData = report.totals.attempts > 0;
  const initial = (report.user.username || 'U').slice(0, 1).toUpperCase();
  const memberSince = report.user.createdAt
    ? formatDateKey(report.user.createdAt.slice(0, 10))
    : null;

  async function handleExport() {
    setExportStatus('loading');
    try {
      const result = await exportReportCsv(report);
      setExportStatus(result.method === 'share' && !result.shared ? 'idle' : 'done');
    } catch (error) {
      console.warn('Export CSV non riuscito.', error);
      setExportStatus('error');
    }
  }

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerTexts}>
          <Text style={styles.kicker}>REPORT PERSONALE</Text>
          <Text style={styles.title}>I tuoi numeri, solo tuoi.</Text>
        </View>
        <View style={styles.lockBadge}>
          <Ionicons name="person-circle" size={17} color={colors.primary} />
        </View>
      </View>
      <Text style={styles.lead}>
        Una dashboard centrata su di te: precisione, categorie deboli, falsi allarmi e andamento
        giorno per giorno. Nessun confronto con la classe, nessun dato di altri studenti.
      </Text>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.identityCard}
      >
        <View style={styles.identityOrb} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.identityTexts}>
          <Text style={styles.identityName}>{report.user.username}</Text>
          <Text style={styles.identityMeta}>
            {memberSince ? `Account attivo dal ${memberSince}` : 'Account personale SafeClick'}
          </Text>
        </View>
        <View style={styles.identityBadge}>
          <Ionicons name="lock-closed" size={12} color={colors.white} />
          <Text style={styles.identityBadgeText}>SOLO TU</Text>
        </View>
      </LinearGradient>

      <View style={styles.statsGrid}>
        <StatTile
          icon="checkmark-done-outline"
          value={formatPercent(report.totals.accuracy, 1)}
          label="Precisione"
          tone="primary"
          hint={`${report.totals.correct}/${report.totals.attempts} corrette`}
        />
        <StatTile
          icon="barbell-outline"
          value={formatNumber(report.totals.attempts)}
          label="Risposte"
          tone="neutral"
          hint={`${report.totals.errors} errori totali`}
        />
        <StatTile
          icon="trophy-outline"
          value={formatNumber(report.totals.points)}
          label="Punti"
          tone="success"
          hint="bonus velocità e combo inclusi"
        />
        <StatTile
          icon="calendar-outline"
          value={report.totals.sessions}
          label="Sessioni"
          tone="neutral"
          hint={`${report.totals.activeDays} giorni attivi su 14`}
        />
      </View>

      <View style={styles.legitCard}>
        <View style={styles.legitIcon}>
          <Ionicons name="shield-checkmark-outline" size={19} color={colors.success} />
        </View>
        <View style={styles.legitTexts}>
          <Text style={styles.legitTitle}>Falsi allarmi sui messaggi legittimi</Text>
          <Text style={styles.legitText}>
            {report.legit.attempts > 0
              ? `${report.legit.errors} errori su ${report.legit.attempts} messaggi sicuri. Più basso è, meglio riconosci quando fidarti.`
              : 'Ancora nessun messaggio legittimo classificato: la prossima sessione ne conterrà almeno 3.'}
          </Text>
        </View>
        <Text style={styles.legitValue}>
          {report.legit.attempts > 0 ? formatPercent(report.legit.errorRate, 1) : '—'}
        </Text>
      </View>

      {!hasData ? (
        <>
          <EmptyState
            icon="stats-chart-outline"
            title="Il report parte dalla prima sessione"
            message="Rispondi a 10 messaggi: qui troverai precisione, categorie da allenare e andamento dei tuoi ultimi 14 giorni."
            actionLabel="Inizia l'allenamento"
            onAction={() => navigation?.navigate('Allenamento')}
          />
          <View style={styles.privacyPanel}>
            <View style={styles.privacyPanelIcon}>
              <Ionicons name="server-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.privacyPanelTexts}>
              <Text style={styles.privacyPanelTitle}>Dati separati per account</Text>
              <Text style={styles.privacyPanelText}>
                I progressi sono salvati nel database SQL con il tuo username. Nessun altro utente
                può leggere il tuo report.
              </Text>
            </View>
          </View>
        </>
      ) : (
        <>
          <SectionTitle
            title="Dove sbagli di più"
            subtitle="Categorie ordinate dal tasso di errore più alto"
          />
          <View style={styles.panel}>
            {report.categories.map((category, index) => (
              <View
                key={category.id}
                style={[
                  styles.categoryRow,
                  index < report.categories.length - 1 && styles.rowBorder,
                ]}
              >
                <View style={styles.categoryTop}>
                  <View style={styles.categoryIcon}>
                    <Ionicons name={category.icon} size={16} color={colors.primary} />
                  </View>
                  <View style={styles.categoryTexts}>
                    <View style={styles.categoryNameRow}>
                      <Text style={styles.categoryTitle}>{category.label}</Text>
                      {index === 0 && category.errorRate >= 0.3 ? (
                        <View style={styles.focusBadge}>
                          <Text style={styles.focusBadgeText}>PRIORITÀ</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.categoryMeta}>
                      {category.correct}/{category.attempts} corrette · {category.errors}{' '}
                      {category.errors === 1 ? 'errore' : 'errori'}
                    </Text>
                  </View>
                  <Text style={styles.categoryRate}>
                    {formatPercent(category.errorRate, 1)}
                  </Text>
                </View>
                <ProgressBar
                  value={category.errorRate}
                  height={6}
                  tone={category.errorRate >= 0.4 ? colors.danger : colors.primary}
                />
              </View>
            ))}
          </View>

          <SectionTitle title="Per canale" subtitle="Dove si concentrano i tuoi errori" />
          <View style={styles.channelGrid}>
            {CHANNEL_LIST.map((channel) => {
              const data = report.channels.find((item) => item.id === channel.id);
              return (
                <View key={channel.id} style={styles.channelCard}>
                  <View style={styles.channelTop}>
                    <View style={styles.channelIcon}>
                      <Ionicons name={channel.icon} size={17} color={colors.primary} />
                    </View>
                    <Text style={styles.channelName}>{channel.label}</Text>
                  </View>
                  <Text style={styles.channelValue}>
                    {data ? formatPercent(data.accuracy, 1) : '—'}
                  </Text>
                  <Text style={styles.channelMeta}>
                    {data
                      ? `${data.correct}/${data.attempts} corrette`
                      : 'nessuna risposta'}
                  </Text>
                  <ProgressBar
                    value={data?.accuracy ?? 0}
                    height={5}
                    tone={
                      !data
                        ? colors.textDim
                        : data.accuracy >= 0.75
                          ? colors.success
                          : colors.primary
                    }
                  />
                </View>
              );
            })}
          </View>

          {report.strongest || report.weakest ? (
            <>
              <SectionTitle
                title="Il tuo bilancio"
                subtitle="Un punto forte e la prossima sfida"
              />
              <View style={styles.duoRow}>
                {report.strongest ? (
                  <View style={[styles.duoCard, styles.duoStrong]}>
                    <View style={styles.duoTop}>
                      <Ionicons name="shield-checkmark" size={17} color={colors.success} />
                      <Text style={styles.duoKicker}>PUNTO FORTE</Text>
                    </View>
                    <Text style={styles.duoTitle}>{report.strongest.label}</Text>
                    <Text style={styles.duoMeta}>
                      {formatPercent(report.strongest.accuracy, 1)} di risposte corrette
                    </Text>
                  </View>
                ) : null}
                {report.weakest ? (
                  <View style={[styles.duoCard, styles.duoWeak]}>
                    <View style={styles.duoTop}>
                      <Ionicons name="trending-up" size={17} color={colors.primary} />
                      <Text style={styles.duoKicker}>PROSSIMA SFIDA</Text>
                    </View>
                    <Text style={styles.duoTitle}>{report.weakest.label}</Text>
                    <Text style={styles.duoMeta}>
                      {formatPercent(report.weakest.errorRate, 1)} di errori da ridurre
                    </Text>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}

          <SectionTitle
            title="Ultimi 14 giorni"
            subtitle="Precisione giornaliera: più alta è la barra, meglio è"
          />
          <View style={styles.chartCard}>
            <View style={styles.chartArea}>
              {report.trend.map((day) => {
                const height = day.hasData ? Math.max(5, day.accuracy * 100) : 0;
                const tone = !day.hasData
                  ? colors.textDim
                  : day.accuracy >= 0.8
                    ? colors.success
                    : day.accuracy >= 0.6
                      ? colors.primary
                      : colors.danger;
                return (
                  <View key={day.date} style={styles.chartColumn}>
                    <Text style={styles.chartValue}>
                      {day.hasData ? Math.round(day.accuracy * 100) : '·'}
                    </Text>
                    <View style={styles.chartTrack}>
                      <View
                        style={[
                          styles.chartFill,
                          { height: `${height}%`, backgroundColor: tone },
                        ]}
                      />
                    </View>
                    <Text style={styles.chartLabel}>{day.shortLabel}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.chartLegend}>
              <Ionicons name="information-circle-outline" size={14} color={colors.primary} />
              <Text style={styles.chartLegendText}>
                Le barre vuote indicano giorni senza allenamento. La precisione è calcolata solo
                sulle risposte effettive.
              </Text>
            </View>
          </View>

          {report.recentSessions.length > 0 ? (
            <>
              <SectionTitle title="Ultime sessioni" subtitle="Durata, punteggio e precisione" />
              <View style={styles.panel}>
                {report.recentSessions.map((session, index) => (
                  <View
                    key={`${session.date}-${session.at ?? index}`}
                    style={[
                      styles.sessionRow,
                      index < report.recentSessions.length - 1 && styles.rowBorder,
                    ]}
                  >
                    <View style={styles.sessionIcon}>
                      <Ionicons
                        name={session.mode === 'blitz' ? 'flash' : 'barbell'}
                        size={15}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.sessionTexts}>
                      <Text style={styles.sessionTitle}>
                        {session.mode === 'blitz' ? 'Sessione blitz' : 'Sessione giornaliera'}
                      </Text>
                      <Text style={styles.sessionMeta}>
                        {formatDateKey(session.date)} · {formatDuration(session.durationSec)} ·{' '}
                        +{session.points} bonus
                      </Text>
                    </View>
                    <Text style={styles.sessionScore}>
                      {session.correct}/{session.total}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <View style={styles.privacyPanel}>
            <View style={styles.privacyPanelIcon}>
              <Ionicons name="server-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.privacyPanelTexts}>
              <Text style={styles.privacyPanelTitle}>Il report è tuo, non della scuola</Text>
              <Text style={styles.privacyPanelText}>
                I dati arrivano dal database SQL e sono filtrati sul tuo account. Il CSV contiene
                solo le tue statistiche: nessun nome, email o telefono.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleExport}
            disabled={exportStatus === 'loading'}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.exportButton,
              pressed && styles.pressed,
              exportStatus === 'loading' && styles.exportButtonDisabled,
            ]}
          >
            <Ionicons name="download-outline" size={18} color={colors.onPrimary} />
            <Text style={styles.exportButtonText}>
              {exportStatus === 'loading' ? 'Preparo il CSV…' : 'Esporta il mio CSV'}
            </Text>
          </Pressable>

          {exportStatus === 'done' ? (
            <View style={styles.exportFeedback}>
              <Ionicons name="checkmark-circle" size={15} color={colors.success} />
              <Text style={styles.exportFeedbackText}>
                CSV pronto: contiene solo i tuoi dati.
              </Text>
            </View>
          ) : null}
          {exportStatus === 'error' ? (
            <View style={styles.exportFeedback}>
              <Ionicons name="alert-circle" size={15} color={colors.danger} />
              <Text style={styles.exportFeedbackText}>Export non riuscito. Riprova.</Text>
            </View>
          ) : null}
        </>
      )}

      <Text style={styles.generated}>
        Report generato il {formatDateTime(report.generatedAt)} · account {report.user.username}
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  headerTexts: {
    flex: 1,
  },
  kicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  lockBadge: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.28)',
    borderRadius: radius.lg,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    maxWidth: 660,
  },
  identityCard: {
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
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  avatarText: {
    color: colors.onPrimary,
    fontSize: 21,
    fontWeight: '900',
  },
  identityTexts: {
    flex: 1,
  },
  identityName: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '900',
  },
  identityMeta: {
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
  legitCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: 'rgba(18, 135, 74, 0.22)',
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    marginTop: 12,
    padding: 13,
  },
  legitIcon: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  legitTexts: {
    flex: 1,
  },
  legitTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  legitText: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  legitValue: {
    color: colors.success,
    fontSize: 17,
    fontWeight: '900',
  },
  panel: {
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
  categoryNameRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  focusBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  focusBadgeText: {
    color: colors.onPrimary,
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  categoryMeta: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  categoryRate: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  channelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  channelCard: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    minWidth: 100,
    padding: 12,
  },
  channelTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  channelIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 29,
    justifyContent: 'center',
    width: 29,
  },
  channelName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  channelValue: {
    color: colors.primary,
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 10,
  },
  channelMeta: {
    color: colors.textMuted,
    fontSize: 9,
    marginBottom: 8,
    marginTop: 1,
  },
  duoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  duoCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    minWidth: 150,
    padding: 14,
  },
  duoStrong: {
    borderColor: 'rgba(18, 135, 74, 0.28)',
  },
  duoWeak: {
    borderColor: 'rgba(29, 91, 240, 0.28)',
  },
  duoTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  duoKicker: {
    color: colors.textMuted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  duoTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 8,
  },
  duoMeta: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 14,
  },
  chartArea: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 5,
    height: 150,
  },
  chartColumn: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartValue: {
    color: colors.textMuted,
    fontSize: 8,
    fontWeight: '800',
    marginBottom: 5,
  },
  chartTrack: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    flex: 1,
    justifyContent: 'flex-end',
    maxHeight: 100,
    overflow: 'hidden',
    width: '100%',
  },
  chartFill: {
    borderRadius: radius.sm,
    width: '100%',
  },
  chartLabel: {
    color: colors.textDim,
    fontSize: 8,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  chartLegend: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
    padding: 9,
  },
  chartLegendText: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 10,
    lineHeight: 14,
  },
  sessionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    padding: 13,
  },
  sessionIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  sessionTexts: {
    flex: 1,
  },
  sessionTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  sessionMeta: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  sessionScore: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  privacyPanel: {
    alignItems: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.28)',
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    marginTop: 16,
    padding: 14,
  },
  privacyPanelIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(29, 91, 240, 0.12)',
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  privacyPanelTexts: {
    flex: 1,
  },
  privacyPanelTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '900',
  },
  privacyPanelText: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  exportButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 15,
  },
  exportButtonDisabled: {
    opacity: 0.6,
  },
  exportButtonText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.78,
  },
  exportFeedback: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 10,
  },
  exportFeedbackText: {
    color: colors.textMuted,
    fontSize: 10,
  },
  generated: {
    color: colors.textDim,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 26,
    textAlign: 'center',
  },
});
