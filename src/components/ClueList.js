import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { getClueMeta, isPositiveClue } from '../data/categories';
import { colors, radius } from '../theme';

export default function ClueList({ indizi = [] }) {
  if (!indizi.length) {
    return (
      <View style={styles.safeBox}>
        <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
        <Text style={styles.safeText}>
          Nessun link, nessuna richiesta di dati o denaro: non emergono segnali di truffa.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {indizi.map((clue, index) => {
        const meta = getClueMeta(clue.tipo);
        const positive = isPositiveClue(clue.tipo);

        return (
          <View
            key={`${clue.tipo}-${index}`}
            style={[styles.chip, positive ? styles.chipPositive : styles.chipWarning]}
          >
            <Ionicons
              name={meta.icon}
              size={14}
              color={positive ? colors.success : colors.primary}
            />
            <View style={styles.chipTexts}>
              <Text
                style={[styles.chipLabel, { color: positive ? colors.success : colors.primary }]}
              >
                {meta.label}
              </Text>
              {clue.testo ? (
                <Text style={styles.chipQuote} numberOfLines={2}>
                  “{clue.testo}”
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  chip: {
    alignItems: 'flex-start',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  chipWarning: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.32)',
  },
  chipPositive: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(18, 135, 74, 0.3)',
  },
  chipTexts: {
    flex: 1,
  },
  chipLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  chipQuote: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  safeBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(18, 135, 74, 0.3)',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 11,
  },
  safeText: {
    color: colors.text,
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
