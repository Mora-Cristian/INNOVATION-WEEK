import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { cardShadow, colors, radius } from '../theme';

const TONES = {
  primary: { icon: colors.primary, background: colors.primarySoft },
  success: { icon: colors.success, background: colors.successSoft },
  danger: { icon: colors.danger, background: colors.dangerSoft },
  neutral: { icon: colors.textMuted, background: colors.surfaceMuted },
};

export default function StatTile({ icon, value, label, tone = 'primary', hint }) {
  const palette = TONES[tone] ?? TONES.primary;

  return (
    <View style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: palette.background }]}>
        <Ionicons name={icon} size={18} color={palette.icon} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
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
    flex: 1,
    minWidth: 140,
    padding: 14,
  },
  iconCircle: {
    alignItems: 'center',
    borderRadius: radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  value: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 10,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  hint: {
    color: colors.textDim,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 5,
  },
});
