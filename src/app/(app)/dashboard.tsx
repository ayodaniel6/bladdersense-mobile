import { router, Stack, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeaderHomeButton } from '@/components/app-header';
import { NavCard, StatusPill } from '@/components/nav-card';
import { WEBSITE } from '@/components/not-migrated';
import { AppText, Body, Button, Gap, Screen } from '@/components/ui';
import { guideSections } from '@/content/guide';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { localDateString } from '@/lib/date';
import {
  getReadSections,
  nextUnreadSection,
  resetGuideProgress,
  syncGuideProgress,
} from '@/lib/guide-progress';
import type { User } from '@/lib/session';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space, TAP_MIN } from '@/theme/tokens';

/*
 * Native port of the web's pages/Dashboard.jsx.
 *
 * Shows the saved user straight away (no spinner), then refreshes the
 * profile, guide progress and today's tracking status in the background.
 * Native additions: data refreshes whenever the screen comes back into
 * view (e.g. after saving today's record) and on pull-to-refresh.
 */

const total = guideSections.length;

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const fonts = useFonts();

  // null = not known yet; true/false once today's entries have loaded
  const [trackedToday, setTrackedToday] = useState<boolean | null>(null);
  const [showTopics, setShowTopics] = useState(false);
  const [readSections, setReadSections] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);

  // This device's copy first, so progress shows instantly.
  useEffect(() => {
    getReadSections().then(setReadSections);
  }, []);

  const refresh = useCallback(async () => {
    const profile = api
      .getProfile()
      .then((data: { user?: User } & Partial<User>) => {
        const fresh = (data.user || data) as User;
        if (fresh?.id) return updateUser(fresh);
      })
      // Keep the signed-in user here if the API is unreachable; a 401 signs
      // out automatically (see lib/api.ts).
      .catch(() => {});

    const progress = syncGuideProgress().then(setReadSections);

    const tracking = api
      .getTracking()
      .then((data: { entries?: { entryDate: string }[] }) => {
        const today = localDateString();
        setTrackedToday((data.entries || []).some((entry) => String(entry.entryDate).slice(0, 10) === today));
      })
      // Leave the status unknown; the card still works without it.
      .catch(() => {});

    await Promise.all([profile, progress, tracking]);
  }, [updateUser]);

  // Refresh every time the dashboard comes into view.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  async function pullToRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  if (!user) return null;

  const displayName = user.preferredName || user.firstName;
  const readCount = guideSections.filter((s) => readSections.has(s.id)).length;
  const nextSection = nextUnreadSection(readSections);

  async function openGuide() {
    if (nextSection) {
      router.push({ pathname: '/guide/[sectionId]', params: { sectionId: nextSection.id } });
      return;
    }
    // Finished readers start over: clear progress, then open the first part.
    await resetGuideProgress();
    setReadSections(new Set());
    router.push({ pathname: '/guide/[sectionId]', params: { sectionId: guideSections[0].id } });
  }

  const guideLabel = readCount === 0 ? 'Start My Guide' : nextSection ? 'Continue My Guide' : 'Read the Guide Again';
  const guideNext = nextSection
    ? `Part ${guideSections.indexOf(nextSection) + 1}: ${nextSection.title} →`
    : 'You have read every part ✓';

  return (
    <Screen refreshing={refreshing} onRefresh={pullToRefresh}>
      <Stack.Screen options={{ title: 'My Dashboard', headerLeft: () => <HeaderHomeButton /> }} />

      {/* Welcome banner */}
      <View style={styles.welcome}>
        <AppText
          style={{ color: colors.white, fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3), fontWeight: '700' }}>
          Welcome, {displayName} 👋
        </AppText>
        <AppText
          style={{ color: 'rgba(255,255,255,0.9)', fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.4), marginTop: 6 }}>
          Your personal bladder health guide
        </AppText>
      </View>

      {/* Your guide — the one main next step */}
      <View style={styles.guideStart}>
        <AppText
          accessibilityRole="header"
          style={{ color: colors.primary, fontSize: fonts.xl, lineHeight: lineHeightFor(fonts.xl, 1.25), fontWeight: '700', marginBottom: 4 }}>
          Your Guide
        </AppText>
        <Body style={{ marginBottom: space.sm }}>
          {readCount === 0
            ? `${total} short parts. Read them in order, at your own pace.`
            : `You have read ${readCount} of ${total} parts.`}
        </Body>
        <View
          style={styles.bar}
          accessibilityRole="progressbar"
          accessibilityLabel="Guide parts read"
          accessibilityValue={{ min: 0, max: total, now: readCount }}>
          <View style={[styles.barFill, { width: `${(readCount / total) * 100}%` }]} />
        </View>
        <Pressable
          onPress={openGuide}
          accessibilityRole="button"
          accessibilityLabel={`${guideLabel}. ${guideNext}`}
          style={({ pressed }) => [styles.guideBtn, pressed && styles.guideBtnPressed]}>
          <AppText style={{ color: colors.white, fontWeight: '700', fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3), textAlign: 'center' }}>
            {guideLabel}
          </AppText>
          <AppText style={{ color: colors.white, fontWeight: '600', fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.35), textAlign: 'center' }}>
            {guideNext}
          </AppText>
        </Pressable>
      </View>

      <NavCard
        icon="📝"
        title="Daily Tracking"
        tone="blue"
        desc={
          trackedToday === true
            ? "Today's record is saved. Tap to view it."
            : 'Track your bladder symptoms and daily habits. It takes about a minute.'
        }
        onPress={() => router.push('/daily-tracking')}>
        {trackedToday !== null ? (
          <StatusPill done={trackedToday} label={trackedToday ? '✓ Done today' : 'Not done yet today'} />
        ) : null}
      </NavCard>

      <NavCard
        icon="📈"
        title="My Progress"
        tone="green"
        desc="See how you have been doing over 7 or 30 days"
        onPress={() => router.push('/progress')}
      />

      {/* Admin: staff tool, still on the website (see migration-progress.md) */}
      {user.isAdmin === true ? (
        <NavCard
          icon="🛠️"
          title="Admin"
          tone="gold"
          desc="Platform stats and user management"
          accessibilityHint="Opens the website"
          onPress={() => WebBrowser.openBrowserAsync(`${WEBSITE}/admin`)}
        />
      ) : null}

      {/* All topics — tucked behind one button so the screen offers one
          clear next step instead of thirteen choices at once */}
      <Button
        variant="secondary"
        label={showTopics ? 'Hide All Topics ▲' : `View All ${total} Topics ▼`}
        onPress={() => setShowTopics((open) => !open)}
        style={{ marginTop: space.sm }}
      />

      {showTopics ? (
        <View style={{ marginTop: space.md }} accessibilityLabel="All guide topics">
          {guideSections.map((section, i) => (
            <NavCard
              key={section.id}
              icon={section.icon}
              step={`Part ${i + 1}`}
              title={section.title}
              desc={section.shortDesc}
              onPress={() => router.push({ pathname: '/guide/[sectionId]', params: { sectionId: section.id } })}>
              {readSections.has(section.id) ? <StatusPill done label="✓ Read" /> : null}
            </NavCard>
          ))}
        </View>
      ) : null}

      <Gap size="lg" />
      <Pressable
        onPress={() => router.push({ pathname: '/profile', params: { focus: 'text-size' } })}
        accessibilityRole="link"
        style={styles.textLink}>
        <AppText
          style={{
            color: colors.primary,
            fontWeight: '700',
            textDecorationLine: 'underline',
            textAlign: 'center',
            fontSize: fonts.base,
            lineHeight: lineHeightFor(fonts.base, 1.4),
          }}>
          Text too small? Make it bigger
        </AppText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  welcome: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: space.md,
    marginBottom: space.md,
  },
  guideStart: {
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radius,
    padding: space.md,
    marginBottom: space.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  bar: {
    height: 12,
    marginBottom: space.md,
    borderRadius: 99,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    overflow: 'hidden',
  },
  barFill: { height: '100%', backgroundColor: colors.accent },
  guideBtn: {
    minHeight: TAP_MIN,
    borderRadius: radius,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  guideBtnPressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.98 }] },
  textLink: { minHeight: TAP_MIN, justifyContent: 'center' },
});
