import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, colors, getCategoryColors, radius } from '../theme';
import { getDayById } from '../data/events';

export default function FeaturedCard({ event, isFavorite, onToggleFavorite }) {
  const category = getCategoryColors(event.category);
  const day = getDayById(event.day);

  return (
    <View style={styles.card}>
      <View style={[styles.accent, { backgroundColor: category.text }]} />
      <View style={styles.header}>
        <Text style={styles.day}>
          {day.short} · {event.start}
        </Text>
        <Pressable
          onPress={() => onToggleFavorite(event.id)}
          accessibilityRole="button"
          accessibilityLabel={
            isFavorite
              ? `${event.title}. Rimuovi dai preferiti`
              : `${event.title}. Aggiungi ai preferiti`
          }
          hitSlop={10}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={20}
            color={isFavorite ? colors.danger : colors.textMuted}
          />
        </Pressable>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {event.title}
      </Text>
      <Text style={styles.speaker}>{event.speaker}</Text>

      <View style={styles.footer}>
        <View style={[styles.badge, { backgroundColor: category.background }]}>
          <Text style={[styles.badgeText, { color: category.text }]}>{event.category}</Text>
        </View>
        <View style={styles.room}>
          <Ionicons name="location-outline" size={13} color={colors.textMuted} />
          <Text style={styles.roomText}>{event.room}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    minHeight: 176,
    overflow: 'hidden',
    padding: 16,
    width: 264,
  },
  accent: {
    height: 4,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    lineHeight: 22,
    marginTop: 12,
  },
  speaker: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 'auto',
    paddingTop: 14,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  room: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
  },
  roomText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
});
