import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Countdown from '../components/Countdown';
import EventCard from '../components/EventCard';
import FeaturedCard from '../components/FeaturedCard';
import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import { useFavorites } from '../context/FavoritesContext';
import { conference, days, events, featuredEvents, getEventById } from '../data/events';
import { cardShadow, colors, radius } from '../theme';
import { pluralize } from '../utils/format';

export default function HomeScreen({ navigation }) {
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  const favoriteEvents = favoriteIds.map(getEventById).filter(Boolean);
  const speakerCount = new Set(events.map((event) => event.speaker)).size;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text
          style={styles.brand}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          SAFECLICK<Text style={styles.brandDot}>.</Text>
        </Text>
        <Text style={styles.kicker}>
          {conference.dateLabel.toUpperCase()} · INNOVATION WEEK
        </Text>
        <Text style={styles.lead}>
          Tre giorni di idee, laboratori e persone che costruiscono il futuro.
        </Text>
      </View>

      <LinearGradient
        colors={['#312E81', '#4338CA', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOrbLarge} />
        <View style={styles.heroOrbSmall} />
        <Text style={styles.heroKicker}>{conference.edition.toUpperCase()}</Text>
        <Text style={styles.heroTitle}>Il futuro inizia qui.</Text>
        <Countdown targetDate={conference.startDate} />
        <View style={styles.heroFooter}>
          <Ionicons name="location-outline" size={14} color="rgba(255, 255, 255, 0.78)" />
          <Text style={styles.heroFooterText}>{conference.venue}</Text>
        </View>
      </LinearGradient>

      <View style={styles.statsCard}>
        <Stat value={events.length} label="eventi" />
        <View style={styles.statsDivider} />
        <Stat value={days.length} label="giorni" />
        <View style={styles.statsDivider} />
        <Stat value={speakerCount} label="speaker" />
      </View>

      <SectionTitle title="In evidenza" subtitle="I momenti da non perdere" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.featuredRow}
      >
        {featuredEvents.map((event) => (
          <FeaturedCard
            key={event.id}
            event={event}
            isFavorite={isFavorite(event.id)}
            onToggleFavorite={toggleFavorite}
          />
        ))}
      </ScrollView>

      <SectionTitle
        title="La tua agenda"
        subtitle={
          favoriteEvents.length
            ? pluralize(favoriteEvents.length, 'evento salvato', 'eventi salvati')
            : 'Salva gli eventi che ti interessano'
        }
        actionLabel={favoriteEvents.length ? 'Vedi programma' : undefined}
        onAction={() => navigation.navigate('Programma')}
      />

      {favoriteEvents.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyTop}>
            <View style={styles.emptyIcon}>
              <Ionicons name="heart-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.emptyTexts}>
              <Text style={styles.emptyTitle}>Ancora nessun preferito</Text>
              <Text style={styles.emptyText}>
                Tocca il cuore su un evento: lo ritroverai qui anche dopo aver chiuso l’app.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Programma')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>Sfoglia il programma</Text>
            <Ionicons name="arrow-forward" size={15} color={colors.white} />
          </Pressable>
        </View>
      ) : (
        favoriteEvents
          .slice(0, 2)
          .map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isFavorite={isFavorite(event.id)}
              onToggleFavorite={toggleFavorite}
            />
          ))
      )}

      <Text style={styles.footer}>{conference.hashtag}</Text>
    </ScreenContainer>
  );
}

function Stat({ value, label }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-start',
  },
  brand: {
    color: colors.primaryDark,
    fontSize: 46,
    fontWeight: '900',
    letterSpacing: 1,
    lineHeight: 52,
  },
  brandDot: {
    color: colors.accent,
  },
  kicker: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginTop: 4,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 520,
  },
  hero: {
    borderRadius: radius.xl,
    marginTop: 22,
    overflow: 'hidden',
    padding: 22,
  },
  heroOrbLarge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radius.pill,
    height: 190,
    position: 'absolute',
    right: -50,
    top: -70,
    width: 190,
  },
  heroOrbSmall: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderRadius: radius.pill,
    bottom: -60,
    height: 140,
    left: -40,
    position: 'absolute',
    width: 140,
  },
  heroKicker: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginBottom: 18,
    marginTop: 6,
  },
  heroFooter: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 18,
  },
  heroFooterText: {
    color: 'rgba(255, 255, 255, 0.78)',
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  statsCard: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 14,
    paddingVertical: 16,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  statsDivider: {
    alignSelf: 'center',
    backgroundColor: colors.border,
    height: 34,
    width: 1,
  },
  featuredRow: {
    gap: 12,
    paddingBottom: 6,
    paddingRight: 8,
    paddingTop: 2,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
  },
  emptyTop: {
    flexDirection: 'row',
    gap: 12,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  emptyTexts: {
    flex: 1,
    paddingTop: 1,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  button: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: 32,
    textAlign: 'center',
  },
});
