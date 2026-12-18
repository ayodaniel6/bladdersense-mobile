import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space } from '@/theme/tokens';

/*
 * Native port of the web's .nav-card: icon, title, description, optional
 * extra (status pill), and a › arrow. The whole card is one tap target.
 */
export function NavCard({
  icon,
  title,
  desc,
  step,
  onPress,
  tone = 'default',
  children,
  accessibilityHint,
}: {
  icon: string;
  title: string;
  desc: string;
  // Small label above the title, e.g. "Part 3"
  step?: string;
  onPress: () => void;
  tone?: 'default' | 'blue' | 'green' | 'gold';
  children?: ReactNode;
  accessibilityHint?: string;
}) {
  const fonts = useFonts();
  const t = tones[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.bg, borderColor: t.border },
        pressed && styles.pressed,
      ]}>
      <AppText style={styles.icon} accessible={false}>
        {icon}
      </AppText>
      <View style={styles.text}>
        {step ? (
          <AppText style={[styles.step, { fontSize: Math.min(17, fonts.sm) }]}>{step}</AppText>
        ) : null}
        <AppText
          style={[styles.title, { color: t.title, fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.3) }]}>
          {title}
        </AppText>
        <AppText style={[styles.desc, { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.4) }]}>{desc}</AppText>
        {children}
      </View>
      <AppText style={[styles.arrow, { color: t.title }]} accessible={false}>
        ›
      </AppText>
    </Pressable>
  );
}

export function StatusPill({ done, label }: { done: boolean; label: string }) {
  return (
    <View style={[styles.pill, done ? styles.pillDone : styles.pillTodo]}>
      <AppText style={[styles.pillText, { color: done ? colors.white : colors.primary }]}>{label}</AppText>
    </View>
  );
}

const tones = {
  default: { bg: colors.card, border: colors.border, title: colors.primary },
  blue: { bg: colors.infoBg, border: colors.primary, title: colors.primary },
  green: { bg: '#d4edda', border: '#1a7a3c', title: '#1a7a3c' },
  gold: { bg: colors.warningBg, border: colors.gold, title: colors.primary },
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 2,
    borderRadius: radius,
    padding: space.md,
    minHeight: 80,
    marginBottom: space.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pressed: { borderColor: colors.primary, transform: [{ scale: 0.99 }] },
  icon: { fontSize: 36, lineHeight: 44, width: 52, textAlign: 'center' },
  text: { flex: 1, gap: 4 },
  step: { fontWeight: '700', color: colors.textMuted },
  title: { fontWeight: '700' },
  desc: { color: colors.textMuted },
  arrow: { fontSize: 28, lineHeight: 34 },
  pill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  pillDone: { backgroundColor: '#1a7a3c' },
  pillTodo: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.primary },
  pillText: { fontSize: 17, fontWeight: '700' },
});
