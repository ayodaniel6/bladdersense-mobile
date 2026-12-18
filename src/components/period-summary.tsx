import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import {
  getStatusColor,
  summarizeField,
  TREND_LABELS,
  type EntryMap,
  type ProgressField,
} from '@/content/progress-fields';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor } from '@/theme/tokens';

/*
 * Summary of one tracked item over a longer period (web:
 * components/PeriodSummary.jsx): the average or most common answer, whether
 * the second half of the period was better than the first, and how many
 * days each answer was given.
 */
export function PeriodSummary({ field, days, entryMap }: { field: ProgressField; days: string[]; entryMap: EntryMap }) {
  const fonts = useFonts();
  const { recorded, counts, headline, trend } = summarizeField(field, days, entryMap);
  const sm = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.4) };

  if (recorded === 0) {
    return (
      <AppText style={[sm, styles.empty]}>No answers recorded in these {days.length} days.</AppText>
    );
  }

  const trendLabel = TREND_LABELS[trend];

  return (
    <View style={styles.wrap}>
      <AppText style={[styles.headline, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4) }]}>
        {headline}
      </AppText>

      <View style={styles.trendRow}>
        <View style={[styles.badge, { borderColor: trendLabel.color }]}>
          <AppText style={[sm, styles.badgeText, { color: trendLabel.color }]}>
            {trendLabel.icon ? `${trendLabel.icon} ` : ''}
            {trendLabel.text}
          </AppText>
        </View>
        {trend !== 'insufficient' && (
          <AppText style={[sm, styles.trendNote]}>second half compared with first half</AppText>
        )}
      </View>

      <View style={styles.counts} accessibilityLabel="Days per answer">
        {field.options.map((option) => (
          <View key={option} style={styles.count}>
            <View style={[styles.dot, { backgroundColor: getStatusColor(option, field) }]} />
            <AppText style={[sm, { color: colors.text }]}>
              {option}: <AppText style={{ fontWeight: '700' }}>{counts[option]}</AppText>{' '}
              {counts[option] === 1 ? 'day' : 'days'}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12, gap: 8 },
  empty: { color: colors.textMuted, marginBottom: 12 },
  headline: { fontWeight: '700', color: colors.text },
  trendRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4 },
  badge: {
    borderWidth: 2,
    borderRadius: 20,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  badgeText: { fontWeight: '700' },
  trendNote: { color: colors.textMuted },
  counts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
