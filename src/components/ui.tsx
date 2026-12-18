import { type ReactNode, type Ref, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  RefreshControl,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, MAX_FONT_SCALE, radius, space, TAP_MIN } from '@/theme/tokens';

/*
 * Shared building blocks — native equivalents of the web's .page, .card,
 * .btn, .form-*, .alert classes in global.css. Everything reads its font
 * size from the reader's text-size setting.
 */

// ---------- Text base ----------

// Every piece of text in the app goes through this: caps the phone's
// system-wide text enlargement at MAX_FONT_SCALE (see tokens.ts).
export function AppText(props: TextProps) {
  return <Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

// ---------- Layout ----------

export function Screen({
  children,
  scrollRef,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
  // Pull-to-refresh, when the screen shows server data
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        style={styles.screen}
        contentContainerStyle={[styles.screenContent, { paddingBottom: space.md + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
          ) : undefined
        }>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Card({
  children,
  compact,
  style,
}: {
  children: ReactNode;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, compact && styles.cardCompact, style]}>{children}</View>;
}

export const Divider = () => <View style={styles.divider} />;

export const Gap = ({ size = 'md' }: { size?: keyof typeof space }) => <View style={{ height: space[size] }} />;

// ---------- Text ----------

type Tone = 'default' | 'muted' | 'primary' | 'error' | 'success' | 'white';
const toneColor: Record<Tone, string> = {
  default: colors.text,
  muted: colors.textMuted,
  primary: colors.primary,
  error: colors.error,
  success: colors.success,
  white: colors.white,
};

export function Body({
  children,
  tone = 'default',
  size = 'base',
  bold,
  center,
  style,
  ...rest
}: TextProps & {
  tone?: Tone;
  size?: 'sm' | 'base' | 'lg';
  bold?: boolean;
  center?: boolean;
}) {
  const fonts = useFonts();
  const fontSize = fonts[size];
  return (
    <AppText
      {...rest}
      style={[
        {
          fontSize,
          lineHeight: lineHeightFor(fontSize),
          color: toneColor[tone],
          fontWeight: bold ? '700' : '400',
          textAlign: center ? 'center' : 'left',
        },
        style,
      ]}>
      {children}
    </AppText>
  );
}

export function Heading({
  children,
  level = 2,
  center,
  tone = 'default',
  style,
}: {
  children: ReactNode;
  level?: 1 | 2 | 3;
  center?: boolean;
  tone?: Tone;
  style?: StyleProp<TextStyle>;
}) {
  const fonts = useFonts();
  const fontSize = level === 1 ? fonts.xxl : level === 2 ? fonts.xl : fonts.lg;
  return (
    <AppText
      accessibilityRole="header"
      style={[
        {
          fontSize,
          lineHeight: lineHeightFor(fontSize, 1.25),
          fontWeight: '700',
          color: tone === 'default' ? colors.primary : toneColor[tone],
          textAlign: center ? 'center' : 'left',
        },
        style,
      ]}>
      {children}
    </AppText>
  );
}

// ---------- Buttons ----------

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  loadingLabel,
  accessibilityHint,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  // Shown instead of label while loading, e.g. "Sending…"
  loadingLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const fonts = useFonts();
  const isDisabled = disabled || loading;
  const v = buttonVariants[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.btn,
        v.container,
        pressed && !isDisabled && (v.pressed ?? styles.btnPressed),
        isDisabled && styles.btnDisabled,
        style,
      ]}>
      {loading && <ActivityIndicator color={v.text.color} />}
      <AppText
        style={[
          styles.btnText,
          v.text,
          { fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3) },
        ]}>
        {loading && loadingLabel ? loadingLabel : label}
      </AppText>
    </Pressable>
  );
}

const buttonVariants: Record<
  ButtonVariant,
  { container: ViewStyle; text: TextStyle & { color: string }; pressed?: ViewStyle }
> = {
  primary: {
    container: { backgroundColor: colors.accent },
    text: { color: colors.white },
    pressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.98 }] },
  },
  secondary: {
    container: { backgroundColor: 'transparent', borderWidth: 3, borderColor: colors.primary },
    text: { color: colors.primary },
    pressed: { backgroundColor: 'rgba(31,78,121,0.08)', transform: [{ scale: 0.98 }] },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    text: { color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' },
    pressed: { backgroundColor: 'rgba(31,78,121,0.08)' },
  },
  danger: {
    container: { backgroundColor: colors.error },
    text: { color: colors.white },
  },
};

// ---------- Forms ----------

export function FormField({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const fonts = useFonts();
  return (
    <View style={styles.formGroup}>
      <AppText
        style={{
          fontSize: fonts.base,
          lineHeight: lineHeightFor(fonts.base, 1.4),
          fontWeight: '700',
          color: colors.text,
          marginBottom: space.xs,
        }}>
        {label}
        {required ? ' *' : ''}
      </AppText>
      {hint ? (
        <Body size="sm" tone="muted" style={{ marginBottom: space.xs }}>
          {hint}
        </Body>
      ) : null}
      {children}
      {error ? (
        <AppText
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={{
            color: colors.error,
            fontSize: fonts.sm,
            lineHeight: lineHeightFor(fonts.sm, 1.4),
            fontWeight: '600',
            marginTop: space.xs,
          }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function TextField({
  hasError,
  style,
  ref,
  ...props
}: TextInputProps & { hasError?: boolean; ref?: Ref<TextInputInstance> }) {
  const fonts = useFonts();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      ref={ref}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primary}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        { fontSize: fonts.base },
        focused && styles.inputFocused,
        hasError && styles.inputError,
        props.editable === false && styles.inputDisabled,
        style,
      ]}
    />
  );
}

// Keep only letters and numbers, at most 6, upper-cased — as the web does
// on every keystroke for sign-in and verification codes.
export const cleanCode = (value: string) =>
  value
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();

/*
 * The large, letter-spaced 6-character code box used by Sign In and
 * Verify Email. Offers the code from the email/SMS on the keyboard
 * (oneTimeCode / one-time-code autofill).
 */
export function CodeField({
  onChangeCode,
  style,
  ...props
}: Omit<TextInputProps, 'onChangeText'> & {
  hasError?: boolean;
  ref?: Ref<TextInputInstance>;
  onChangeCode: (code: string) => void;
}) {
  const fonts = useFonts();
  return (
    <TextField
      {...props}
      onChangeText={(value) => onChangeCode(cleanCode(value))}
      maxLength={6}
      autoCapitalize="characters"
      autoCorrect={false}
      spellCheck={false}
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      style={[
        { fontSize: Math.max(28, fonts.xl), fontWeight: '700', letterSpacing: 7, textAlign: 'center' },
        style,
      ]}
    />
  );
}

// ---------- Alerts ----------

type AlertKind = 'error' | 'success' | 'info' | 'warning';
const alertStyles: Record<AlertKind, { bg: string; fg: string; border: string }> = {
  error: { bg: colors.errorBg, fg: colors.error, border: colors.error },
  success: { bg: colors.successBg, fg: colors.success, border: colors.success },
  info: { bg: colors.infoBg, fg: colors.primary, border: colors.accent },
  warning: { bg: colors.warningBg, fg: colors.warning, border: colors.warningBorder },
};

export function Alert({ kind, children }: { kind: AlertKind; children: ReactNode }) {
  const fonts = useFonts();
  const a = alertStyles[kind];
  const announce = kind === 'error' || kind === 'success';
  return (
    <View
      accessibilityRole={announce ? 'alert' : undefined}
      accessibilityLiveRegion={announce ? 'assertive' : 'none'}
      style={[styles.alert, { backgroundColor: a.bg, borderColor: a.border }]}>
      {typeof children === 'string' ? (
        <AppText
          style={{
            color: a.fg,
            fontSize: fonts.base,
            lineHeight: lineHeightFor(fonts.base, 1.5),
            fontWeight: '600',
          }}>
          {children}
        </AppText>
      ) : (
        children
      )}
    </View>
  );
}

// Text styled for use inside a non-string <Alert>.
export function AlertText({
  kind,
  children,
  bold,
}: {
  kind: AlertKind;
  children: ReactNode;
  bold?: boolean;
}) {
  const fonts = useFonts();
  return (
    <AppText
      style={{
        color: alertStyles[kind].fg,
        fontSize: fonts.base,
        lineHeight: lineHeightFor(fonts.base, 1.5),
        fontWeight: bold ? '800' : '600',
      }}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: space.md, width: '100%', maxWidth: 700, alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: space.lg,
    marginBottom: space.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardCompact: { padding: space.md, borderWidth: 2, borderColor: colors.border, shadowOpacity: 0, elevation: 0 },
  divider: { height: 2, backgroundColor: colors.border, marginVertical: space.lg },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    minHeight: TAP_MIN,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius,
  },
  btnText: { fontWeight: '700', textAlign: 'center' },
  btnPressed: { transform: [{ scale: 0.98 }] },
  btnDisabled: { opacity: 0.55 },
  formGroup: { marginBottom: space.lg },
  input: {
    width: '100%',
    minHeight: TAP_MIN,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderWidth: 2,
    borderColor: colors.controlBorder,
    borderRadius: radius,
    color: colors.text,
    backgroundColor: colors.white,
  },
  inputFocused: { borderColor: colors.primary },
  inputError: { borderColor: colors.error },
  inputDisabled: { opacity: 0.7 },
  alert: { borderRadius: radius, borderWidth: 2, padding: space.md, marginBottom: space.md },
});
