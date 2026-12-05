import { StyleSheet, Text } from 'react-native';

import { isPositiveClue } from '../data/categories';
import { colors } from '../theme';
import { buildHighlightSegments } from '../utils/highlight';

/**
 * Testo con evidenziazione degli indizi. Gli indizi "positivi"
 * (link ufficiale, segnale di sicurezza) usano il verde.
 */
export default function HighlightedText({ text, clues = [], style, numberOfLines }) {
  const segments = buildHighlightSegments(text, clues);

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {segments.map((segment, index) => {
        if (!segment.clue) {
          return segment.text;
        }

        const positive = isPositiveClue(segment.clue.tipo);
        return (
          <Text
            key={`${segment.clue.tipo}-${index}`}
            style={[styles.highlight, positive ? styles.positive : styles.warning]}
          >
            {segment.text}
          </Text>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  highlight: {
    borderRadius: 4,
    fontWeight: '700',
  },
  warning: {
    backgroundColor: colors.primary,
    color: colors.onPrimary,
  },
  positive: {
    backgroundColor: colors.success,
    color: colors.onPrimary,
  },
});
