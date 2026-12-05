import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getCategoryMeta } from '../data/categories';
import { cardShadow, colors, radius } from '../theme';
import ClueGame from './ClueGame';
import ClueList from './ClueList';

export default function FeedbackPanel({ message, answered, isLast, onNext, onSolveClue }) {
  const category = getCategoryMeta(message.categoria);
  const correctLabel = message.eTruffa ? 'Truffa' : 'Sicuro';
  const chosenLabel = answered.choice === 'truffa' ? 'Truffa' : 'Sicuro';
  const isCorrect = answered.isCorrect;

  return (
    <View
      style={[
        styles.card,
        isCorrect ? styles.cardCorrect : styles.cardWrong,
      ]}
    >
      <View style={styles.resultRow}>
        <View
          style={[
            styles.resultIcon,
            isCorrect ? styles.resultIconCorrect : styles.resultIconWrong,
          ]}
        >
          <Ionicons
            name={isCorrect ? 'checkmark' : 'close'}
            size={20}
            color={isCorrect ? colors.success : colors.danger}
          />
        </View>
        <View style={styles.resultTexts}>
          <Text style={[styles.resultTitle, { color: isCorrect ? colors.success : colors.danger }]}>
            {isCorrect ? 'Risposta corretta' : 'Non era questa la risposta'}
          </Text>
          <Text style={styles.resultSubtitle}>
            {isCorrect
              ? `Esatto: era ${correctLabel === 'Truffa' ? 'una truffa' : 'un messaggio sicuro'}.`
              : `Hai risposto ${chosenLabel}, ma era ${
                  correctLabel === 'Truffa' ? 'una truffa' : 'un messaggio sicuro'
                }.`}
          </Text>
        </View>
      </View>

      {isCorrect ? (
        <View style={styles.pointsRow}>
          <View style={styles.pointsTotal}>
            <Ionicons name="sparkles" size={12} color={colors.onPrimary} />
            <Text style={styles.pointsTotalText}>+{answered.points ?? 0} pt</Text>
          </View>
          {answered.speed > 0 ? (
            <ScoreChip icon="flash" text={`+${answered.speed} velocità`} />
          ) : null}
          {answered.comboBonus > 0 ? (
            <ScoreChip icon="flame" text={`combo x${answered.combo} +${answered.comboBonus}`} />
          ) : null}
          {answered.boss ? <ScoreChip icon="trophy" text="round finale x2" /> : null}
        </View>
      ) : null}

      <ClueGame message={message} onSolve={onSolveClue} />

      <Text style={styles.sectionLabel}>Perché</Text>
      <Text style={styles.explanation}>{message.spiegazione}</Text>

      <Text style={styles.sectionLabel}>
        {message.eTruffa ? 'Indizi nel messaggio' : 'Segnali di sicurezza'}
      </Text>
      <ClueList indizi={message.indizi} />

      <View style={styles.lesson}>
        <View style={styles.lessonTop}>
          <View style={styles.lessonIcon}>
            <Ionicons name="school-outline" size={15} color={colors.primary} />
          </View>
          <Text style={styles.lessonTitle}>Mini-lezione</Text>
          <View style={styles.lessonCategory}>
            <Text style={styles.lessonCategoryText}>{category.label}</Text>
          </View>
        </View>
        <Text style={styles.lessonText}>{message.miniLezione}</Text>
      </View>

      {!isCorrect ? (
        <View style={styles.adaptiveNote}>
          <Ionicons name="trending-up-outline" size={15} color={colors.primary} />
          <Text style={styles.adaptiveText}>
            La prossima sessione includerà più messaggi di questa categoria.
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={onNext}
        accessibilityRole="button"
        style={({ pressed }) => [styles.nextButton, pressed && styles.nextButtonPressed]}
      >
        <Text style={styles.nextButtonText}>{isLast ? 'Vedi riepilogo' : 'Prossimo messaggio'}</Text>
        <Ionicons name="arrow-forward" size={17} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}

function ScoreChip({ icon, text }) {
  return (
    <View style={styles.scoreChip}>
      <Ionicons name={icon} size={11} color={colors.primary} />
      <Text style={styles.scoreChipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    marginTop: 14,
    padding: 16,
  },
  cardCorrect: {
    borderColor: 'rgba(18, 135, 74, 0.35)',
  },
  cardWrong: {
    borderColor: 'rgba(217, 45, 32, 0.35)',
  },
  resultRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
  },
  resultIcon: {
    alignItems: 'center',
    borderRadius: radius.pill,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  resultIconCorrect: {
    backgroundColor: colors.successSoft,
  },
  resultIconWrong: {
    backgroundColor: colors.dangerSoft,
  },
  resultTexts: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  resultSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  pointsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  pointsTotal: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pointsTotalText: {
    color: colors.onPrimary,
    fontSize: 10,
    fontWeight: '900',
  },
  scoreChip: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scoreChipText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  sectionLabel: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 7,
    marginTop: 17,
    textTransform: 'uppercase',
  },
  explanation: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 20,
  },
  lesson: {
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 17,
    padding: 13,
  },
  lessonTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  lessonIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    height: 27,
    justifyContent: 'center',
    width: 27,
  },
  lessonTitle: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  lessonCategory: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lessonCategoryText: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  lessonText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 9,
  },
  adaptiveNote: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    marginTop: 14,
  },
  adaptiveText: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  nextButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 15,
  },
  nextButtonPressed: {
    opacity: 0.8,
  },
  nextButtonText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
});
