import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CLUE_TYPES, getClueMeta } from '../data/categories';
import { colors, radius } from '../theme';

const BONUS_POINTS = 6;

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function buildOptions(message) {
  const present = [...new Set((message.indizi ?? []).map((clue) => clue.tipo))].filter(
    (type) => CLUE_TYPES[type]
  );
  const allTypes = Object.keys(CLUE_TYPES);
  const decoys = allTypes.filter((type) => !present.includes(type));

  const correctOptions = shuffle(present).slice(0, 2);
  const needed = Math.max(0, 4 - correctOptions.length);
  const options = [...correctOptions, ...shuffle(decoys).slice(0, needed)];

  return { present, options: shuffle(options) };
}

/**
 * Mini-gioco "caccia all'indizio": riconoscere il tipo di segnale presente.
 * Assegna un bonus una sola volta per messaggio.
 */
export default function ClueGame({ message, onSolve }) {
  const { present, options } = useMemo(() => buildOptions(message), [message]);
  const [picked, setPicked] = useState(null);
  const [awarded, setAwarded] = useState(false);

  const solved = picked !== null;
  const correct = picked ? present.includes(picked) : false;

  function handlePick(type) {
    if (solved) {
      return;
    }

    setPicked(type);

    if (present.includes(type) && !awarded) {
      setAwarded(true);
      onSolve?.(BONUS_POINTS);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Ionicons name="game-controller-outline" size={16} color={colors.primary} />
        </View>
        <View style={styles.topTexts}>
          <Text style={styles.kicker}>GIOCO BONUS</Text>
          <Text style={styles.title}>
            {message.eTruffa ? 'Trova il segnale che tradisce la truffa' : 'Trova il segnale di sicurezza'}
          </Text>
        </View>
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsText}>+{BONUS_POINTS}</Text>
        </View>
      </View>

      {!solved ? (
        <>
          <Text style={styles.hint}>Tocca il tipo di indizio presente nel messaggio.</Text>
          <View style={styles.options}>
            {options.map((type) => {
              const meta = getClueMeta(type);
              return (
                <Pressable
                  key={type}
                  onPress={() => handlePick(type)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                >
                  <Ionicons name={meta.icon} size={15} color={colors.primary} />
                  <Text style={styles.optionText}>{meta.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <View style={[styles.result, correct ? styles.resultCorrect : styles.resultWrong]}>
          <Ionicons
            name={correct ? 'checkmark-circle' : 'close-circle'}
            size={18}
            color={correct ? colors.success : colors.danger}
          />
          <View style={styles.resultTexts}>
            <Text style={[styles.resultTitle, { color: correct ? colors.success : colors.danger }]}>
              {correct ? `Esatto! +${BONUS_POINTS} punti bonus` : 'Non è il segnale giusto'}
            </Text>
            <Text style={styles.resultText}>
              {correct
                ? 'Hai riconosciuto il tipo di indizio. Continua così.'
                : 'Nessun bonus questa volta: guarda il tipo corretto qui sotto.'}
            </Text>
          </View>
        </View>
      )}

      {solved ? (
        <View style={styles.presentRow}>
          <Text style={styles.presentLabel}>Presenti nel messaggio:</Text>
          {present.map((type) => {
            const meta = getClueMeta(type);
            return (
              <View key={type} style={styles.presentChip}>
                <Ionicons name={meta.icon} size={11} color={colors.success} />
                <Text style={styles.presentText}>{meta.label}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.backgroundElevated,
    borderColor: 'rgba(29, 91, 240, 0.26)',
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 15,
    padding: 13,
  },
  top: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  topTexts: {
    flex: 1,
  },
  kicker: {
    color: colors.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 15,
    marginTop: 1,
  },
  pointsBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pointsText: {
    color: colors.onPrimary,
    fontSize: 10,
    fontWeight: '900',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 9,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 8,
  },
  option: {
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
  optionPressed: {
    opacity: 0.7,
  },
  optionText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  result: {
    alignItems: 'flex-start',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 9,
  },
  resultCorrect: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(18, 135, 74, 0.3)',
  },
  resultWrong: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(217, 45, 32, 0.3)',
  },
  resultTexts: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 11,
    fontWeight: '900',
  },
  resultText: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  presentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 9,
  },
  presentLabel: {
    color: colors.textDim,
    fontSize: 9,
    fontWeight: '700',
  },
  presentChip: {
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  presentText: {
    color: colors.success,
    fontSize: 8,
    fontWeight: '800',
  },
});
