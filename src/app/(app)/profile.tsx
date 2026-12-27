import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type HostInstance, type ScrollViewInstance } from 'react-native';

import { HeaderBackTo } from '@/components/app-header';
import { Alert, AppText, Body, Button, Card, FormField, Gap, Heading, Screen, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { User } from '@/lib/session';
import { useFonts, useTextSize } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space, TAP_MIN, TEXT_SIZES, type TextSizeId } from '@/theme/tokens';

/*
 * Native port of the web's pages/Profile.jsx: account details, preferred
 * name, text size, sign out and delete account, with the same wording.
 *
 * The page opens straight away with the details saved on this phone and
 * refreshes them from the server, so it still works with no signal.
 */

// Size of the "A" sample on each text-size choice, as on the web
const SAMPLE_SIZE: Record<TextSizeId, number> = { standard: 22, large: 28, largest: 34 };

/*
 * Lets a long email address wrap before a "." or after the "@" rather than
 * mid-word (the web's components/Email.jsx), using invisible break points.
 */
function breakableEmail(email: string) {
  const at = email.indexOf('@');
  if (at === -1) return email;
  const local = email.slice(0, at).split('.').join('\u200B.');
  return `${local}@\u200B${email.slice(at + 1)}`;
}

export default function Profile() {
  const fonts = useFonts();
  const { user: savedUser, updateUser, signOut } = useAuth();
  const { size: textSize, setSize } = useTextSize();
  const { focus } = useLocalSearchParams<{ focus?: string }>();

  const scrollRef = useRef<ScrollViewInstance>(null);
  const textSizeRef = useRef<HostInstance>(null);
  const scrolledToFocus = useRef(false);

  const [user, setUser] = useState<User | null>(savedUser);
  const [preferredName, setPreferredName] = useState(savedUser?.preferredName || '');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Fresh details from the server; the saved copy shows until they arrive
  useEffect(() => {
    let mounted = true;
    api
      .getProfile()
      .then((data) => {
        const profile: User | undefined = data?.user || data;
        if (!mounted || !profile?.email) return;
        setUser(profile);
        setPreferredName(profile.preferredName || '');
        void updateUser(profile);
      })
      .catch(() => {
        // An expired session signs out (via the API's 401 handler); with no
        // signal the saved details stay on screen.
      });
    return () => {
      mounted = false;
    };
  }, [updateUser]);

  // "Make text bigger" on the Dashboard lands here: jump to that setting
  function scrollToTextSize() {
    if (focus !== 'text-size' || scrolledToFocus.current) return;
    const card = textSizeRef.current;
    const content = scrollRef.current?.getInnerViewRef();
    if (!card || !content) return;
    scrolledToFocus.current = true;
    card.measureLayout(
      content,
      (_x, y) => scrollRef.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: false }),
      () => {}
    );
  }

  if (!user) return null;

  const displayName = (user.preferredName || '').trim() || user.firstName || 'User';
  const initials = `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`.toUpperCase();

  async function handleSave() {
    if (!user) return;
    setError('');
    setSuccess(false);
    setSaving(true);

    const updatedPreferredName = preferredName.trim();

    try {
      const data = await api.updateProfile({ preferredName: updatedPreferredName });
      const updatedUser: User = data?.user || { ...user, preferredName: updatedPreferredName };
      setUser(updatedUser);
      setPreferredName(updatedUser.preferredName || '');
      // Header initials and the Dashboard greeting use the saved copy
      await updateUser(updatedUser);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleteError('');
    setDeleting(true);
    try {
      await api.deleteAccount();
      await signOut({ serverEnded: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error && err.message ? err.message : 'We could not delete your account. Please try again.'
      );
      setDeleting(false);
    }
  }

  const sm = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.5) };
  const description = [sm, styles.description];

  return (
    <Screen scrollRef={scrollRef}>
      <Stack.Screen options={{ headerLeft: () => <HeaderBackTo href="/dashboard" /> }} />

      <Card>
        {/* Introduction */}
        <View style={styles.intro}>
          <View style={styles.introRow}>
            <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <AppText maxFontSizeMultiplier={1.2} style={styles.avatarText}>
                {initials || 'U'}
              </AppText>
            </View>
            <View style={styles.introText}>
              <AppText style={[sm, { color: colors.textMuted, marginBottom: 4 }]}>Welcome back</AppText>
              <Heading level={2}>{displayName}</Heading>
            </View>
          </View>
          <AppText style={[sm, { color: colors.textMuted }]}>{breakableEmail(user.email)}</AppText>
        </View>

        {/* Personal information */}
        <View style={styles.section}>
          <Heading level={3}>Personal information</Heading>
          <AppText style={description}>These are the details associated with your BladderSense account.</AppText>

          <View style={styles.infoList}>
            {[
              { label: 'First name', value: user.firstName },
              { label: 'Last name', value: user.lastName },
              { label: 'Email address', value: breakableEmail(user.email) },
            ].map((row, i) => (
              <View key={row.label} style={[styles.infoRow, i > 0 && styles.infoRowBorder]} accessible>
                <AppText style={[styles.infoLabel, { fontSize: Math.max(17, fonts.sm - 2) }]}>{row.label}</AppText>
                <AppText
                  style={[styles.infoValue, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4) }]}>
                  {row.value}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.divider} />

        {/* Preferred name */}
        <View>
          <Heading level={3}>How should we call you?</Heading>
          <AppText style={description}>
            Your preferred name is what we will use when addressing you throughout the app. This is optional.
          </AppText>

          {success && (
            <View style={styles.mb}>
              <Alert kind="success">Your preferred name has been updated successfully.</Alert>
            </View>
          )}
          {error ? (
            <View style={styles.mb}>
              <Alert kind="error">{error}</Alert>
            </View>
          ) : null}

          <FormField label="Preferred Name" hint="Leave this blank if you would rather be called by your first name.">
            <TextField
              accessibilityLabel="Preferred Name"
              value={preferredName}
              onChangeText={(text) => {
                setPreferredName(text);
                setSuccess(false);
                setError('');
              }}
              autoCapitalize="words"
              autoComplete="nickname"
              textContentType="nickname"
              placeholder={user.firstName || 'Enter a preferred name'}
              editable={!saving}
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
          </FormField>

          <Button label="Save Preferred Name" loadingLabel="Saving…" loading={saving} onPress={handleSave} />
        </View>
      </Card>

      {/* Text size */}
      <View ref={textSizeRef} onLayout={scrollToTextSize} style={styles.mt}>
        <Card compact>
          <Heading level={3}>Text size</Heading>
          <AppText style={description}>
            Choose the size that is most comfortable to read. This changes the text on every page, on this device.
          </AppText>

          <View style={styles.sizeRow} accessibilityRole="radiogroup" accessibilityLabel="Text size">
            {TEXT_SIZES.map((option) => {
              const selected = textSize === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setSize(option.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  style={({ pressed }) => [styles.sizeBtn, selected && styles.sizeBtnSelected, pressed && styles.pressed]}>
                  <AppText
                    maxFontSizeMultiplier={1}
                    style={[
                      styles.sample,
                      { fontSize: SAMPLE_SIZE[option.id], lineHeight: SAMPLE_SIZE[option.id] + 4 },
                      selected && styles.selectedText,
                    ]}>
                    A
                  </AppText>
                  <AppText
                    maxFontSizeMultiplier={1.2}
                    numberOfLines={1}
                    style={[styles.sizeLabel, selected && styles.selectedText]}>
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </View>

      {/* Account */}
      <View style={styles.mt}>
        <Card compact>
          <Heading level={3}>Account</Heading>
          <AppText style={description}>Finished for now? You can safely sign out of your account.</AppText>
          <Button variant="secondary" label="Sign Out" onPress={() => signOut()} />

          <View style={styles.divider} />

          <Heading level={3} tone="error">
            Delete account
          </Heading>
          <AppText style={description}>
            This permanently deletes your BladderSense account and all of your tracking data. This cannot be undone.
          </AppText>

          {deleteError ? (
            <View style={styles.mb}>
              <Alert kind="error">{deleteError}</Alert>
            </View>
          ) : null}

          {!confirmingDelete ? (
            <Button
              variant="danger"
              label="Delete My Account"
              onPress={() => {
                setDeleteError('');
                setConfirmingDelete(true);
              }}
            />
          ) : (
            <View style={styles.confirm}>
              <AppText
                accessibilityRole="alert"
                style={[styles.warning, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.5) }]}>
                Are you sure? This will erase your account and every tracking entry for good.
              </AppText>
              <Button
                variant="danger"
                label="Yes, permanently delete everything"
                loadingLabel="Deleting…"
                loading={deleting}
                onPress={handleDeleteAccount}
              />
              <Gap size="sm" />
              <Button
                variant="secondary"
                label="Cancel"
                disabled={deleting}
                onPress={() => setConfirmingDelete(false)}
              />
            </View>
          )}
        </Card>
      </View>

      <View style={styles.mt}>
        <Button variant="ghost" label="Privacy Policy" onPress={() => router.push('/privacy')} />
      </View>

      <Body center tone="muted" size="sm" style={styles.footer}>
        BladderSense · Your personal tracking space
      </Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mt: { marginTop: space.md },
  mb: { marginBottom: space.md },
  pressed: { opacity: 0.85 },
  divider: { borderTopWidth: 2, borderTopColor: colors.border, marginVertical: space.lg },
  intro: {
    gap: space.sm,
    paddingBottom: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  introRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  introText: { flex: 1, minWidth: 0 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '700' },
  section: { marginTop: 24 },
  description: { color: colors.textMuted, marginTop: 6, marginBottom: 18 },
  infoList: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  infoRow: { paddingVertical: 14, paddingHorizontal: 16 },
  infoRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  infoLabel: { color: colors.textMuted, marginBottom: 2 },
  infoValue: { fontWeight: '600', color: colors.text },
  sizeRow: { flexDirection: 'row', gap: space.sm },
  sizeBtn: {
    flex: 1,
    minWidth: 0,
    minHeight: TAP_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.controlBorder,
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  sizeBtnSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  sample: { fontWeight: '800', color: colors.text },
  sizeLabel: { fontSize: 17, lineHeight: 22, color: colors.text, fontWeight: '600' },
  selectedText: { color: colors.white },
  confirm: {
    borderWidth: 2,
    borderColor: colors.error,
    borderRadius: radius,
    backgroundColor: colors.errorBg,
    padding: space.md,
  },
  warning: { color: colors.error, fontWeight: '700', marginBottom: space.sm },
  footer: { marginVertical: space.md },
});
