import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { HeaderBackTo } from '@/components/app-header';
import { PeriodSummary } from '@/components/period-summary';
import { ProgressChart } from '@/components/progress-chart';
import { Alert, AppText, Body, Button, Card, Gap, Heading, Screen } from '@/components/ui';
import { CategoryKey } from '@/content/category-key';
import {
  longDate,
  PROGRESS_FIELDS as FIELDS,
  shortDate,
  STATUS_COLORS,
  type TrackingEntry,
} from '@/content/progress-fields';
import { api } from '@/lib/api';
import { buildEntryMap, getPeriodDays, normalizeDate } from '@/lib/progress';
import { shareProgressReport } from '@/lib/progress-report';
import { getSessionUser } from '@/lib/session';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space, TAP_MIN } from '@/theme/tokens';

/*
 * Native port of the web's pages/Progress.jsx: the last 7 or 30 days of
 * tracking, one chart per item, stepping back through earlier periods,
 * notes, and a PDF report of the period on screen (shared from the phone).
 */

const LEGEND = [
  { color: STATUS_COLORS.good, label: 'Good' },
  { color: STATUS_COLORS.fair, label: 'Fair' },
  { color: STATUS_COLORS.needsWork, label: 'Needs work' },
  { color: STATUS_COLORS.none, label: 'Not recorded' },
];

async function fetchEntries(): Promise<{ entries: TrackingEntry[] } | { error: string }> {
  try {
    const data = await api.getTracking();
    return { entries: Array.isArray(data?.entries) ? data.entries : [] };
  } catch (err) {
    return { error: err instanceof Error && err.message ? err.message : 'Unable to load your progress.' };
  }
}

export default function Progress() {
  const fonts = useFonts();

  const [entries, setEntries] = useState<TrackingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  // Days per period: 7 (a week) or 30 (a month)
  const [period, setPeriod] = useState<7 | 30>(7);
  // 0 = the period ending today; each step goes one period further back
  const [offset, setOffset] = useState(0);

  // Sets the entries, or the error message, from one fetch
  const apply = useCallback((result: Awaited<ReturnType<typeof fetchEntries>>) => {
    if ('error' in result) {
      setError(result.error);
    } else {
      setEntries(result.entries);
      setError('');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchEntries().then((result) => {
      if (!mounted) return;
      apply(result);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [apply]);

  async function refresh() {
    setRefreshing(true);
    apply(await fetchEntries());
    setRefreshing(false);
  }

  const periodDays = getPeriodDays(period, offset);
  const entryMap = buildEntryMap(entries);
  const trackedCount = periodDays.filter((date) => Boolean(entryMap[date])).length;
  const isCurrent = offset === 0;
  const isWeek = period === 7;
  const windowStart = periodDays[0];
  const windowEnd = periodDays[periodDays.length - 1];
  // "Previous" only while there is still older data to show
  const hasOlderData = entries.some((entry) => normalizeDate(entry.entryDate) < windowStart);
  const rangeLabel = `${longDate(windowStart)} – ${longDate(windowEnd)}`;
  const notedDays = periodDays.filter((date) => entryMap[date]?.notes);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError('');
    try {
      await shareProgressReport({ days: periodDays, entryMap, user: getSessionUser() });
    } catch {
      setDownloadError('The report could not be created. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  function choosePeriod(length: 7 | 30) {
    setPeriod(length);
    setOffset(0);
    setDownloadError('');
  }

  const header = (
    <Stack.Screen
      options={{
        title: `My ${period}-Day Progress`,
        headerLeft: () => <HeaderBackTo href="/daily-tracking" />,
      }}
    />
  );

  if (loading) {
    return (
      <Screen>
        {header}
        <Gap size="xl" />
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading" />
        <Gap />
        <Body center tone="muted">
          Loading your progress…
        </Body>
      </Screen>
    );
  }

  const sm = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.5) };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {header}

      {error ? (
        <View style={styles.mb}>
          <Alert kind="error">{error}</Alert>
          <Gap size="sm" />
          <Button variant="secondary" label="Try Again" onPress={refresh} loading={refreshing} loadingLabel="Loading…" />
        </View>
      ) : null}

      {/* 7 days or 30 days */}
      <View style={[styles.toggle, styles.mb]} accessibilityRole="radiogroup" accessibilityLabel="Show progress for">
        {([7, 30] as const).map((length) => {
          const active = period === length;
          return (
            <Pressable
              key={length}
              onPress={() => choosePeriod(length)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              aria-checked={active}
              style={({ pressed }) => [styles.toggleBtn, active && styles.toggleBtnActive, pressed && !active && styles.pressed]}>
              <AppText
                style={[
                  styles.toggleText,
                  { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.3) },
                  active && { color: colors.white },
                ]}>
                {length} Days
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Summary */}
      <View style={[styles.summary, styles.mb]}>
        <AppText style={[styles.white, { fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3), fontWeight: '700' }]}>
          {isCurrent ? `Last ${period} Days` : isWeek ? 'Earlier Week' : 'Earlier 30 Days'}
        </AppText>
        <AppText
          style={[styles.white, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4), fontWeight: '600', marginTop: 6 }]}>
          {rangeLabel}
        </AppText>
        <AppText style={[styles.white, sm, { opacity: 0.88, marginTop: 4 }]}>
          {trackedCount} of {period} days recorded
        </AppText>
      </View>

      {/* Step back through earlier periods */}
      <View style={[styles.stepRow, styles.mb]}>
        <StepButton
          label={isWeek ? '◀ Previous week' : '◀ Previous 30 days'}
          a11yLabel={isWeek ? 'Show the previous week' : 'Show the previous 30 days'}
          disabled={!hasOlderData}
          onPress={() => setOffset((o) => o + 1)}
        />
        <StepButton
          label={isWeek ? 'Next week ▶' : 'Next 30 days ▶'}
          a11yLabel={isWeek ? 'Show the next week' : 'Show the next 30 days'}
          disabled={isCurrent}
          onPress={() => setOffset((o) => Math.max(0, o - 1))}
        />
      </View>

      {trackedCount === 0 && (
        <View style={styles.mb}>
          <Alert kind="info">
            {isCurrent
              ? `No entries yet for the last ${period} days. Start tracking today to see your progress here.`
              : isWeek
                ? 'No entries were recorded during this week.'
                : 'No entries were recorded during these 30 days.'}
          </Alert>
        </View>
      )}

      {/* PDF of the period on screen */}
      {trackedCount > 0 && (
        <View style={styles.mb}>
          <Button
            label="📄 Download PDF Report"
            loadingLabel="Creating report…"
            loading={downloading}
            onPress={handleDownload}
            accessibilityHint="Creates a PDF you can save, print or send"
          />
          {downloadError ? (
            <>
              <Gap size="sm" />
              <Alert kind="error">{downloadError}</Alert>
            </>
          ) : null}
        </View>
      )}

      {/* One card per tracked item */}
      {FIELDS.map((field) => (
        <View key={field.id} style={styles.mb}>
          <Card compact>
            <View style={styles.fieldHead}>
              <AppText style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
                {field.icon}
              </AppText>
              <AppText
                accessibilityRole="header"
                style={[styles.fieldLabel, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.3) }]}>
                {field.label}
              </AppText>
            </View>

            {/* 30 days: a short summary above the chart */}
            {!isWeek && <PeriodSummary field={field} days={periodDays} entryMap={entryMap} />}

            <ProgressChart field={field} days={periodDays} entryMap={entryMap} />

            <View style={styles.legend}>
              {LEGEND.map((item) => (
                <View key={item.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <AppText style={[sm, styles.legendText]}>{item.label}</AppText>
                </View>
              ))}
            </View>

            {/* Objective category key, under every section */}
            <CategoryKey fieldId={field.id} />
          </Card>
        </View>
      ))}

      {/* Notes */}
      {notedDays.length > 0 && (
        <View style={styles.mb}>
          <Card compact>
            <Heading level={3}>{isWeek ? '📝 Your Notes This Week' : '📝 Your Notes for These 30 Days'}</Heading>
            <Gap size="sm" />
            {notedDays.map((date) => (
              <View key={date} style={styles.note}>
                <AppText
                  style={[styles.noteDate, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4) }]}>
                  {shortDate(date)}
                </AppText>
                <AppText style={[sm, { color: colors.textMuted }]}>{entryMap[date]?.notes}</AppText>
              </View>
            ))}
          </Card>
        </View>
      )}

      {/* Reminder */}
      <View style={styles.tip}>
        <AppText style={[sm, styles.tipText]}>
          💡 Patterns matter more than single days. Keep recording daily for the best picture.
        </AppText>
      </View>
    </Screen>
  );
}

function StepButton({
  label,
  a11yLabel,
  disabled,
  onPress,
}: {
  label: string;
  a11yLabel: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const fonts = useFonts();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.stepBtn, pressed && !disabled && styles.pressed, disabled && styles.disabled]}>
      <AppText style={[styles.stepText, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.3) }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mb: { marginBottom: space.md },
  white: { color: colors.white },
  pressed: { backgroundColor: 'rgba(31,78,121,0.08)' },
  disabled: { opacity: 0.45 },
  toggle: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radius,
  },
  toggleBtn: {
    flex: 1,
    minHeight: TAP_MIN,
    borderRadius: radius - 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: { backgroundColor: colors.primary },
  toggleText: { color: colors.primary, fontWeight: '700' },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: space.md,
  },
  stepRow: { flexDirection: 'row', gap: 10 },
  stepBtn: {
    flex: 1,
    minHeight: TAP_MIN,
    borderWidth: 3,
    borderColor: colors.primary,
    borderRadius: radius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  stepText: { color: colors.primary, fontWeight: '700', textAlign: 'center' },
  fieldHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  fieldLabel: { flex: 1, fontWeight: '700', color: colors.primary },
  icon: { fontSize: 28, lineHeight: 36 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  legendText: { fontWeight: '700', color: colors.text },
  note: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  noteDate: { fontWeight: '700', color: colors.primary, marginBottom: 4 },
  tip: {
    backgroundColor: colors.warningBg,
    borderLeftWidth: 5,
    borderLeftColor: colors.warningBorder,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
  tipText: { color: colors.warning, fontWeight: '600' },
});
