import { router, type NativeStackHeaderProps } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { useFonts } from '@/theme/text-size';
import { colors, space, TAP_MIN } from '@/theme/tokens';

/*
 * Native port of the web's components/Header.jsx: navy bar, "← Back" on
 * the left, title in the middle, initials avatar (→ Profile) on the right.
 * Used as the stack navigator's header so screen transitions stay native.
 *
 * Header text is capped like the web's min(var(--font-size-lg), 23px) so
 * titles are never cut off when the reader picks a larger text size.
 */
export function AppHeader({ options, route, back }: NativeStackHeaderProps) {
  const insets = useSafeAreaInsets();
  const fonts = useFonts();
  const { user } = useAuth();

  const title = typeof options.title === 'string' ? options.title : route.name;
  const showAvatar = !!user && route.name !== 'profile';
  const initials = `${user?.firstName?.charAt(0) ?? ''}${user?.lastName?.charAt(0) ?? ''}`.toUpperCase() || 'U';

  /*
   * The title is centred by giving both sides the width of the wider one,
   * but only when it then fits on one line. Otherwise ("My Dashboard" beside
   * "⌂ Home" on a narrow phone) the sides keep their own widths, so the
   * title gets the most room and wraps only if it must.
   */
  const [rowW, setRowW] = useState(0);
  const [leftW, setLeftW] = useState(0);
  const [rightW, setRightW] = useState(0);
  const [titleW, setTitleW] = useState(0);
  const equalSide = Math.max(TAP_MIN, leftW, rightW);
  const centredRoom = rowW - 2 * space.md - 2 * space.sm - 2 * equalSide;
  const centre = titleW > 0 && titleW <= centredRoom;
  const sideStyle = [styles.side, { minWidth: centre ? equalSide : TAP_MIN }];
  const titleStyle = [styles.title, { fontSize: Math.min(fonts.lg, 23) }];

  return (
    <View
      style={[styles.header, { paddingTop: insets.top + space.sm }]}
      onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
      {/* Measures the title on one line; never shown */}
      <Text
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        onLayout={(e) => setTitleW(e.nativeEvent.layout.width)}
        style={[titleStyle, styles.measure]}>
        {title}
      </Text>
      <View style={[sideStyle, styles.left]}>
        <View onLayout={(e) => setLeftW(e.nativeEvent.layout.width)}>
          {back ? (
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
              <Text maxFontSizeMultiplier={1.3} style={[styles.backText, { fontSize: Math.min(fonts.sm, 19) }]}>
                ← Back
              </Text>
            </Pressable>
          ) : options.headerLeft ? (
            // Screens without Back can supply their own (e.g. Dashboard's Home)
            options.headerLeft({ canGoBack: false, tintColor: colors.white })
          ) : null}
        </View>
      </View>

      <Text
        accessibilityRole="header"
        numberOfLines={2}
        maxFontSizeMultiplier={1.3}
        style={titleStyle}>
        {title}
      </Text>

      <View style={[sideStyle, styles.right]}>
        <View onLayout={(e) => setRightW(e.nativeEvent.layout.width)}>
          {showAvatar ? (
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Your profile and account"
              hitSlop={6}
              style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
              <Text maxFontSizeMultiplier={1.2} style={[styles.avatarText, { fontSize: fonts.sm }]}>
                {initials}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
    gap: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  // Sides keep their natural width, so "← Back" never wraps; the title takes
  // what's left and wraps onto a second line if it must.
  side: { flexShrink: 0, minHeight: TAP_MIN, justifyContent: 'center' },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  back: {
    minHeight: TAP_MIN,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: 8,
  },
  backText: { color: colors.white, fontWeight: '600' },
  measure: { position: 'absolute', opacity: 0, flex: 0, left: 0, top: 0 },
  title: {
    flex: 1,
    color: colors.white,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 29,
  },
  avatar: {
    width: TAP_MIN,
    height: TAP_MIN,
    borderRadius: TAP_MIN / 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontWeight: '800' },
  pressed: { backgroundColor: 'rgba(255,255,255,0.15)' },
});

/*
 * The web header's "Home" button, for root screens with no Back (the
 * dashboard): goes to the Landing page. Use as a screen's headerLeft.
 */
export function HeaderHomeButton() {
  const fonts = useFonts();
  return (
    <Pressable
      onPress={() => router.dismissTo({ pathname: '/', params: { from: 'dashboard' } })}
      accessibilityRole="button"
      accessibilityLabel="Go to the Bladder Sense home page"
      hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.backText, { fontSize: Math.min(fonts.sm, 19) }]}>
        ⌂ Home
      </Text>
    </Pressable>
  );
}

/*
 * "← Back" to a fixed place, for screens that can be opened directly (no
 * screen behind them), e.g. a guide part opened from a link. The web's
 * header has the same backTo behaviour. Use as a screen's headerLeft;
 * it only shows when there is no normal Back.
 */
export function HeaderBackTo({ href }: { href: '/dashboard' | '/daily-tracking' }) {
  const fonts = useFonts();
  return (
    <Pressable
      onPress={() => router.dismissTo(href)}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.backText, { fontSize: Math.min(fonts.sm, 19) }]}>
        ← Back
      </Text>
    </Pressable>
  );
}
