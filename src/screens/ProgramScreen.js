import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import EmptyState from '../components/EmptyState';
import EventCard from '../components/EventCard';
import ScreenContainer from '../components/ScreenContainer';
import { useFavorites } from '../context/FavoritesContext';
import { days, events } from '../data/events';
import { colors, radius } from '../theme';
import { pluralize } from '../utils/format';

export default function ProgramScreen() {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [query, setQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState('all');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return events.filter((event) => {
      const matchesDay = selectedDay === 'all' || event.day === selectedDay;
      const searchableText = [
        event.title,
        event.speaker,
        event.room,
        event.category,
        event.description,
      ]
        .join(' ')
        .toLowerCase();

      return matchesDay && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [query, selectedDay]);

  const groups = useMemo(
    () =>
      days
        .map((day) => ({
          ...day,
          items: filteredEvents.filter((event) => event.day === day.id),
        }))
        .filter((day) => day.items.length > 0),
    [filteredEvents]
  );

  const isFiltering = query.trim().length > 0 || selectedDay !== 'all';

  function resetFilters() {
    setQuery('');
    setSelectedDay('all');
  }

  return (
    <ScreenContainer>
      <Text style={styles.kicker}>PROGRAMMA</Text>
      <Text style={styles.title}>Scegli i tuoi momenti</Text>
      <Text style={styles.lead}>
        {pluralize(events.length, 'appuntamento', 'appuntamenti')} in {days.length} giorni.
        Tocca un evento per salvarlo tra i preferiti.
      </Text>

      <View style={[styles.searchBox, isSearchFocused && styles.searchBoxFocused]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setIsSearchFocused(false)}
          placeholder="Cerca per titolo, speaker o sala"
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Cerca nel programma"
          style={styles.searchInput}
        />
        {query.length > 0 ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Cancella la ricerca"
            hitSlop={10}
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <FilterChip
          label="Tutti"
          active={selectedDay === 'all'}
          onPress={() => setSelectedDay('all')}
        />
        {days.map((day) => (
          <FilterChip
            key={day.id}
            label={day.short}
            active={selectedDay === day.id}
            onPress={() => setSelectedDay(day.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.resultsRow}>
        <Text style={styles.resultsText}>
          {pluralize(filteredEvents.length, 'evento', 'eventi')}
        </Text>
        {isFiltering ? (
          <Pressable onPress={resetFilters} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.resetText}>Azzera filtri</Text>
          </Pressable>
        ) : null}
      </View>

      {groups.length === 0 ? (
        <EmptyState
          title="Nessun evento trovato"
          message="Prova a cambiare giorno o a cercare un altro termine."
          actionLabel="Azzera i filtri"
          onAction={resetFilters}
        />
      ) : (
        groups.map((day) => (
          <View key={day.id} style={styles.group}>
            <View style={styles.dayHeader}>
              <View style={styles.dayDot} />
              <Text style={styles.dayTitle}>{day.full}</Text>
              <Text style={styles.dayCount}>{day.items.length}</Text>
            </View>
            {day.items.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isFavorite={isFavorite(event.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </View>
        ))
      )}
    </ScreenContainer>
  );
}

function FilterChip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && styles.chipPressed,
      ]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 560,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 2,
  },
  searchBoxFocused: {
    borderColor: colors.primary,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    minHeight: 40,
    ...Platform.select({
      web: { outlineStyle: 'none' },
    }),
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 4,
    paddingRight: 8,
    paddingTop: 14,
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.white,
  },
  resultsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 18,
  },
  resultsText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  resetText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  group: {
    marginBottom: 8,
  },
  dayHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    marginTop: 8,
  },
  dayDot: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: 8,
    width: 8,
  },
  dayTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
  },
  dayCount: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 24,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    textAlign: 'center',
  },
});
