import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, space } from '@/theme/tokens';

/*
 * Objective "Simple guide to categories" key — the CATEGORY_KEY data is
 * copied word for word from the web app's src/content/categoryKey.jsx.
 *
 * Shown beneath every tracked metric — on both the Daily Tracking form and the
 * Progress page — so users mean the same thing whenever they pick a
 * qualifier.
 *
 * - Evening fluid intake uses the latest quantified volumes.
 * - Activity and sleep use the owner's wording.
 * - Night-time urination and stress follow the guidebook's own scales
 *   (0-3+, and 1 low - 5 high) in the same plain-language style.
 */
export const CATEGORY_KEY: Record<string, { intro: string | null; items: [string, string][] }> = {
  nightTimeUrination: {
    intro: 'The number of times you got up to pass urine.',
    items: [
      ['0', 'Did not get up'],
      ['1–2', 'Got up once or twice'],
      ['3+', 'Got up three or more times'],
    ],
  },
  eveningFluids: {
    intro: 'Roughly how much you drank in the evening.',
    items: [
      ['Small', 'About 150–250 mL (½–1 cup)'],
      ['Moderate', 'About 300–500 mL (1–2 cups)'],
      ['Large', 'More than 500 mL (more than 2 cups)'],
    ],
  },
  activityLevel: {
    intro: null,
    items: [
      ['Light', 'Short walks or light movement'],
      ['Moderate', 'Regular walking or active movement'],
      ['High', 'Longer periods of movement or exercise'],
    ],
  },
  stressLevel: {
    intro: 'How stressed you felt today, from 1 to 5.',
    items: [
      ['1', 'Very calm and relaxed'],
      ['2–3', 'Mild to moderate stress'],
      ['4–5', 'High or very stressed'],
    ],
  },
  sleepQuality: {
    intro: null,
    items: [
      ['Poor', 'Very disrupted sleep'],
      ['Fair', 'Some disruption but manageable'],
      ['Good', 'Mostly restful sleep'],
    ],
  },
};

export function CategoryKey({ fieldId }: { fieldId: string }) {
  const fonts = useFonts();
  const key = CATEGORY_KEY[fieldId];
  if (!key) return null;

  const text = { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.45) };

  return (
    <View style={styles.box}>
      <AppText style={[text, styles.title]}>What the options mean</AppText>
      {key.intro ? <AppText style={[text, styles.intro]}>{key.intro}</AppText> : null}
      {key.items.map(([term, desc]) => (
        <AppText key={term} style={[text, styles.item]}>
          <AppText style={styles.term}>{term}</AppText>
          {' = '}
          {desc}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: space.md,
    padding: space.md,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 10,
  },
  title: { fontWeight: '800', color: colors.primary, marginBottom: 8 },
  intro: { fontWeight: '600', color: colors.text, marginBottom: 8 },
  item: { fontWeight: '600', color: colors.text, marginBottom: 6 },
  term: { fontWeight: '800', color: colors.primary },
});
