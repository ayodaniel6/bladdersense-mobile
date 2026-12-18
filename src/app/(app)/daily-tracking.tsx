import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type HostInstance, type ScrollViewInstance } from 'react-native';

import { HeaderBackTo } from '@/components/app-header';
import { Alert, AlertText, AppText, Body, Button, Card, Divider, Gap, Screen, TextField } from '@/components/ui';
import { CategoryKey } from '@/content/category-key';
import { api, ApiError } from '@/lib/api';
import { localDateString } from '@/lib/date';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, space, TAP_MIN } from '@/theme/tokens';

/*
 * Native port of the web's pages/DailyTracking.jsx — same five questions,
 * answers, wording and rules: one record per day, which can't be changed
 * once saved.
 *
 * Answers are large buttons rather than a native picker/wheel: every
 * choice stays visible and is one tap, which suits older users better.
 */

type FieldId = 'nightTimeUrination' | 'eveningFluids' | 'activityLevel' | 'stressLevel' | 'sleepQuality';

const FIELDS: { id: FieldId; label: string; sublabel: string; options: string[] }[] = [
  {
    id: 'nightTimeUrination',
    label: 'Night-time urination',
    sublabel: 'How many times did you get up?',
    options: ['0', '1', '2', '3+'],
  },
  {
    id: 'eveningFluids',
    label: 'Evening fluid intake',
    sublabel: 'How much did you drink after 6pm?',
    options: ['None', 'Small', 'Moderate', 'Large'],
  },
  {
    id: 'activityLevel',
    label: 'Activity level today',
    sublabel: 'How active were you?',
    options: ['None', 'Light', 'Moderate', 'High'],
  },
  {
    id: 'stressLevel',
    label: 'Stress level today',
    sublabel: '1 = very calm, 5 = very stressed',
    options: ['1', '2', '3', '4', '5'],
  },
  {
    id: 'sleepQuality',
    label: 'Sleep quality last night',
    sublabel: 'How well did you sleep?',
    options: ['Poor', 'Fair', 'Good'],
  },
];

type Values = Partial<Record<FieldId, string>>;
type Entry = Partial<Record<FieldId, string>> & { entryDate: string; notes?: string };

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "Friday, 18 December 2026" — the web's en-GB format, built by hand so it
// doesn't depend on the phone's date-formatting support.
function longToday(d = new Date()) {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// The API sends entryDate as a full timestamp ("2026-10-27T00:00:00.000Z").
const isOn = (day: string) => (entry: Entry) => String(entry.entryDate).slice(0, 10) === day;

function entryToValues(entry: Entry): Values {
  return Object.fromEntries(FIELDS.map((f) => [f.id, entry[f.id] || ''])) as Values;
}

function OptionGroup({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (option: string) => void;
  disabled?: boolean;
}) {
  const fonts = useFonts();
  // Number answers (0–3+, 1–5) always sit on a single row
  const numeric = options.every((opt) => opt.length <= 2);

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.optionGroup}>
      {options.map((opt) => {
        const selected = value === opt;
        return (
          <Pressable
            key={opt}
            onPress={() => onChange(opt)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityLabel={opt}
            accessibilityState={{ checked: selected, disabled: !!disabled }}
            aria-checked={selected}
            style={({ pressed }) => [
              styles.option,
              numeric ? styles.optionNumeric : styles.optionWord,
              selected && styles.optionSelected,
              pressed && !selected && styles.optionPressed,
              disabled && styles.optionDisabled,
            ]}>
            <AppText
              style={{
                fontSize: fonts.base,
                lineHeight: lineHeightFor(fonts.base, 1.3),
                fontWeight: '700',
                color: selected ? colors.white : colors.text,
                textAlign: 'center',
              }}>
              {opt}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

// Today's answers once saved. A day's record can't be changed after saving.
function TodaySummary({ values, notes }: { values: Values; notes: string }) {
  const fonts = useFonts();
  const text = { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4) };
  return (
    <Card compact>
      {FIELDS.map((field) => (
        <View key={field.id} style={styles.summaryRow}>
          <AppText style={[text, styles.flex, { color: colors.text }]}>{field.label}</AppText>
          <AppText style={[text, styles.summaryValue]}>{values[field.id] || '—'}</AppText>
        </View>
      ))}
      {notes ? (
        <AppText style={[text, { color: colors.text, marginTop: space.sm }]}>
          <AppText style={{ fontWeight: '700' }}>Notes:</AppText> {notes}
        </AppText>
      ) : null}
    </Card>
  );
}

export default function DailyTracking() {
  const fonts = useFonts();
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Each question card, to scroll to one the user missed
  const questionRefs = useRef<Partial<Record<FieldId, HostInstance | null>>>({});

  // Fixed when the screen opens, like the web page, so a form left open
  // past midnight still saves for the day it was started.
  const [today] = useState(() => localDateString());
  const [todayLabel] = useState(() => longToday());

  const [values, setValues] = useState<Values>({});
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');
  // The question the user skipped when they last pressed Save
  const [missingId, setMissingId] = useState<FieldId | ''>('');
  const [alreadyTracked, setAlreadyTracked] = useState(false);

  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  // Measured when needed, relative to the scroll view's content: onLayout's
  // y is not measured from the same place on every platform.
  function scrollToQuestion(id: FieldId) {
    const card = questionRefs.current[id];
    const content = scrollRef.current?.getInnerViewRef();
    if (!card || !content) return;
    card.measureLayout(
      content,
      (_x, y) => scrollRef.current?.scrollTo({ y: Math.max(0, y - space.md), animated: true }),
      () => {}
    );
  }

  function showSaved(entry: Entry) {
    setValues(entryToValues(entry));
    setNotes(entry.notes || '');
    setAlreadyTracked(true);
  }

  useEffect(() => {
    let mounted = true;
    api
      .getTracking()
      .then((data: { entries?: Entry[] }) => {
        const todayEntry = data.entries?.find(isOn(today));
        if (mounted && todayEntry) showSaved(todayEntry);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error && err.message ? err.message : 'Unable to load your tracking data.');
      })
      .finally(() => mounted && setFetchLoading(false));
    return () => {
      mounted = false;
    };
  }, [today]);

  function handleChange(fieldId: FieldId, option: string) {
    setValues((current) => ({ ...current, [fieldId]: option }));
    setError('');
    if (fieldId === missingId) setMissingId('');
  }

  async function handleSubmit() {
    setError('');

    const missingField = FIELDS.find((field) => !values[field.id]);
    if (missingField) {
      // Take the user to the question they missed rather than showing an
      // error at the top of the screen, out of sight.
      setMissingId(missingField.id);
      scrollToQuestion(missingField.id);
      return;
    }

    setLoading(true);
    const payload = {
      entryDate: today,
      ...Object.fromEntries(FIELDS.map((f) => [f.id, values[f.id]])),
      notes: notes.trim(),
    };

    try {
      await api.saveTracking(payload);
      setNotes(payload.notes);
      setAlreadyTracked(true);
      scrollToTop();
    } catch (err) {
      // Already saved today (e.g. on another device): show that record
      if (err instanceof ApiError && err.status === 409) {
        try {
          const data: { entries?: Entry[] } = await api.getTracking();
          const todayEntry = data.entries?.find(isOn(today));
          if (todayEntry) {
            showSaved(todayEntry);
            scrollToTop();
            return;
          }
        } catch {
          // Fall through to the error message below
        }
      }
      setError(err instanceof Error && err.message ? err.message : 'Unable to save your tracking entry.');
      // The error appears above the form, out of view of the Save button.
      scrollToTop();
    } finally {
      setLoading(false);
    }
  }

  const header = (
    <Stack.Screen options={{ title: 'Daily Tracking', headerLeft: () => <HeaderBackTo href="/dashboard" /> }} />
  );

  if (fetchLoading) {
    return (
      // Same ref as the form below: the scroll view is reused, and on web
      // a ref given only after it first appears is never attached.
      <Screen scrollRef={scrollRef}>
        {header}
        <Gap size="xl" />
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading" />
        <Gap />
        <Body center tone="muted">
          Loading…
        </Body>
      </Screen>
    );
  }

  const label = { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4), fontWeight: '700' as const, color: colors.text };

  return (
    <Screen scrollRef={scrollRef}>
      {header}

      <Body tone="muted" style={{ marginBottom: space.md }}>
        {todayLabel}
      </Body>

      {error ? <Alert kind="error">{error}</Alert> : null}

      {alreadyTracked ? (
        <>
          <Alert kind="success">
            <AlertText kind="success" bold>
              ✅ Today&apos;s record is saved.
            </AlertText>
            <AlertText kind="success">You can add a new record tomorrow.</AlertText>
          </Alert>
          <TodaySummary values={values} notes={notes} />
        </>
      ) : (
        <>
          <Alert kind="info">This is not about perfection. It is about noticing patterns over time.</Alert>

          {FIELDS.map((field) => (
            <View
              key={field.id}
              ref={(node) => {
                questionRefs.current[field.id] = node;
              }}
              style={[styles.question, missingId === field.id && styles.questionMissing]}>
              <AppText style={[label, { marginBottom: space.sm }]}>{field.label}</AppText>
              {missingId === field.id ? (
                <AppText
                  accessibilityRole="alert"
                  accessibilityLiveRegion="assertive"
                  style={{ fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.4), fontWeight: '700', color: colors.error, marginBottom: space.sm }}>
                  Please choose an answer for this question.
                </AppText>
              ) : null}
              <Body size="sm" tone="muted" style={{ marginBottom: 12 }}>
                {field.sublabel}
              </Body>
              <OptionGroup
                label={field.label}
                options={field.options}
                value={values[field.id] || ''}
                onChange={(opt) => handleChange(field.id, opt)}
                disabled={loading}
              />
              {/* Objective category key — shown under every question */}
              <CategoryKey fieldId={field.id} />
            </View>
          ))}

          <View style={styles.question}>
            <AppText style={[label, { marginBottom: space.sm }]}>Notes for today (optional)</AppText>
            <Body size="sm" tone="muted" style={{ marginBottom: space.xs }}>
              What did you try? What helped?
            </Body>
            <TextField
              accessibilityLabel="Notes for today (optional)"
              value={notes}
              onChangeText={(value) => {
                setNotes(value);
                setError('');
              }}
              editable={!loading}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="e.g. Reduced fluids after 7pm. Went for a short walk."
              style={styles.notes}
            />
          </View>

          <Body size="sm" tone="muted" style={{ marginBottom: space.md }}>
            Please check your answers. Once saved, today&apos;s record can&apos;t be changed.
          </Body>

          <Button label="Save Today's Record" loadingLabel="Saving…" loading={loading} onPress={handleSubmit} />
        </>
      )}

      <Divider />

      <Button variant="secondary" label="📈 View My Progress" onPress={() => router.push('/progress')} />

      {alreadyTracked ? (
        <>
          <Gap />
          <Button variant="secondary" label="Back to Dashboard" onPress={() => router.dismissTo('/dashboard')} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  question: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: space.md,
  },
  questionMissing: { borderColor: colors.error, borderWidth: 3 },
  optionGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: {
    minHeight: TAP_MIN,
    borderWidth: 2,
    borderColor: colors.controlBorder,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.sm,
  },
  // Numbers share one row equally; words wrap, each at least 68 wide
  optionNumeric: { flex: 1, paddingHorizontal: 0 },
  optionWord: { flexGrow: 1, minWidth: 68, paddingHorizontal: space.md },
  optionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionPressed: { borderColor: colors.accent },
  optionDisabled: { opacity: 0.55 },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingVertical: space.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.bg,
  },
  summaryValue: { fontWeight: '700', color: colors.primary, textAlign: 'right' },
  notes: { minHeight: 120, paddingTop: space.sm },
});
