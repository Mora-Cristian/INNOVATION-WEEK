import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import { getCountdown, pad2 } from '../utils/format';

/**
 * Conto alla rovescia che si aggiorna ogni secondo.
 * Funziona identico su Android, iOS e web.
 */
export default function Countdown({ targetDate }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const { days, hours, minutes, seconds, isPast } = getCountdown(targetDate, now);

  if (isPast) {
    return (
      <View style={styles.pastBox}>
        <Text style={styles.pastText}>L’edizione è iniziata. Buona Innovation Week!</Text>
      </View>
    );
  }

  const items = [
    { label: 'giorni', value: days },
    { label: 'ore', value: pad2(hours) },
    { label: 'minuti', value: pad2(minutes) },
    { label: 'secondi', value: pad2(seconds) },
  ];

  return (
    <View>
      <Text style={styles.caption}>Mancano</Text>
      <View style={styles.row}>
        {items.map((item) => (
          <View key={item.label} style={styles.box}>
            <Text style={styles.value}>{item.value}</Text>
            <Text style={styles.label}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  box: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: radius.md,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 58,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  value: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  label: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  pastBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 14,
  },
  pastText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
