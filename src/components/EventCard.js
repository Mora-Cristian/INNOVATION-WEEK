import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, colors, getCategoryColors, radius } from '../theme';

export default function EventCard({ event, isFavorite, onToggleFavorite }) {
  const category = getCategoryColors(event.category);

  return (
    <Pressable
      onPress={() => onToggleFavorite(event.id)}
      accessibilityRole="button"
      accessibilityLabel={
        isFavorite
          ? `${event.title}. Rimuovi dai preferiti`
          : `${event.title}. Aggiungi ai preferiti`
      }
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={[styles.timeBox, { backgroundColor: category.background }]}>
        <Text style={[styles.time, { color: category.text }]}>{event.start}</Text>
        <Text style={[styles.timeEnd, { color: category.text }]}>{event.end}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={[styles.badge, { backgroundColor: category.background }]}>
            <Text style={[styles.badgeText, { color: category.text }]}>{event.category}</Text>
          </View>
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={22}
            color={isFavorite ? colors.danger : colors.textMuted}
          />
        </View>

        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {event.description}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="person-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{event.speaker}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{event.room}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
    padding: 14,
  },
  cardPressed: {
    opacity: 0.85,
  },
  timeBox: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.md,
    minWidth: 62,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  time: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timeEnd: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    opacity: 0.7,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: 8,
  },
  description: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
  },
  metaItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  metaText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
