import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space, TAP_MIN } from '@/theme/tokens';

/*
 * Native port of the web's pages/Landing.jsx — same sections and copy.
 *
 * Phone adaptations: the web's top-bar Sign In/Register buttons duplicated
 * the hero buttons just below them, so the bar keeps only the brand; the
 * hero gradient is a solid navy; paragraphs are left-aligned rather than
 * justified (justified text leaves wide gaps on a narrow screen).
 *
 * A signed-in user who opens the app goes straight to the dashboard. The
 * dashboard's Home button opens this page with ?from=dashboard, which shows
 * it with "Go to Dashboard", as on the web.
 */

const areas = [
  {
    icon: '🌙',
    title: 'Going to the Toilet at Night',
    desc: 'Learn practical ways to manage fluid timing, evening habits, and night-time routines that may support better sleep and fewer interruptions.',
  },
  {
    icon: '🛏️',
    title: 'Sleep & Rest',
    desc: 'Improve sleep habits that may support both better rest and better bladder symptom management.',
  },
  {
    icon: '🚶',
    title: 'Staying Active and Healthy',
    desc: 'Build confidence, mobility, strength, and healthy daily habits through gentle activity and movement.',
  },
  {
    icon: '🧠',
    title: 'Coping with Stress and Worry',
    desc: 'Discover practical strategies that may help reduce stress, improve confidence, and make symptoms feel easier to manage.',
  },
];

const steps = [
  { number: '1', title: 'Register', desc: 'Create your free account in less than a minute.' },
  {
    number: '2',
    title: 'Explore Your Guide',
    desc: 'Choose the sections that matter most to you and work through them at your own pace.',
  },
  {
    number: '3',
    title: 'Create Your Personal Plan',
    desc: 'Select one or two areas to focus on and set small, realistic goals that fit your daily life.',
  },
  {
    number: '4',
    title: 'Track Your Progress',
    desc: 'Monitor symptoms, sleep, activity, and habits to identify patterns and celebrate improvements over time.',
  },
];

const whoFor = [
  'Men who wake up frequently during the night to urinate',
  'Men who experience urgency, leakage, or reduced bladder control',
  'Men who feel less confident leaving home because of bladder symptoms',
  'Men who want practical self-management strategies',
  'Men who want to improve sleep, confidence, and daily wellbeing',
  'Men who prefer small, manageable lifestyle changes',
  'Men who want to take an active role in improving their bladder health',
];

const whyUse = [
  'Easy-to-follow guidance',
  'Practical strategies you can try at home',
  'Personal goal setting',
  'Progress tracking and symptom monitoring',
  'Private and self-paced',
  'Designed specifically for older men',
];

const symptoms = [
  'urine leakage',
  'rushing urgently to the toilet',
  'waking multiple times during the night to urinate',
  'concerns about possible accidents',
];


export default function Landing() {
  const { user } = useAuth();
  // Set when the app brings the user here on purpose: the dashboard's Home
  // button (from=dashboard) or signing out (from=signout).
  const { from } = useLocalSearchParams<{ from?: string }>();
  const isLoggedIn = !!user;

  if (isLoggedIn && !from) return <Redirect href="/dashboard" />;
  return <LandingPage isLoggedIn={isLoggedIn} />;
}

function LandingPage({ isLoggedIn }: { isLoggedIn: boolean }) {
  const insets = useSafeAreaInsets();
  const fonts = useFonts();

  const body = { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.7) };
  const sectionTitle = { fontSize: fonts.xxl, lineHeight: lineHeightFor(fonts.xxl, 1.2) };
  const cardTitle = { fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3) };

  const goDashboard = () => router.push('/dashboard');
  const goRegister = () => router.push('/register');
  const goSignIn = () => router.push('/signin');

  const Check = ({ item }: { item: string }) => (
    <View style={styles.checkRow}>
      <Text style={[styles.checkMark, body]} accessible={false}>
        ✔
      </Text>
      <Text style={[styles.text, body, styles.flex]}>{item}</Text>
    </View>
  );

  return (
    <View style={styles.flex}>
      {/* Brand bar */}
      <View style={[styles.nav, { paddingTop: insets.top + space.sm }]}>
        <Image
          source={require('@/assets/images/logo-icon.png')}
          style={styles.navLogo}
          contentFit="contain"
          accessibilityLabel="Bladder Sense"
        />
        <View>
          <Text style={[styles.navName, { fontSize: fonts.base }]} maxFontSizeMultiplier={1.3}>
            Bladder Sense
          </Text>
          <Text style={styles.navTagline} maxFontSizeMultiplier={1.3}>
            Better Days. Better Nights.
          </Text>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.container}>
            <Image
              source={require('@/assets/images/homepage-logo.png')}
              style={styles.heroLogo}
              contentFit="contain"
              accessibilityLabel="Bladder Sense"
            />
            <Text style={[styles.heroTagline, { fontSize: Math.max(21, fonts.lg) }]}>
              Small Steps. Better Control. Greater Confidence.
            </Text>
            <Text
              accessibilityRole="header"
              style={[styles.heroTitle, { fontSize: fonts.xxl, lineHeight: lineHeightFor(fonts.xxl, 1.15) }]}>
              Managing Bladder Control Made Simpler
            </Text>
            <Text style={[styles.heroSubtitle, body]}>
              A practical, private self-management guide designed to help older men improve bladder control, sleep,
              confidence, and daily wellbeing through small, manageable changes.
            </Text>

            <View style={styles.ctaStack}>
              {isLoggedIn ? (
                <CtaButton label="Go to Dashboard" kind="primary" onPress={goDashboard} />
              ) : (
                <>
                  <CtaButton label="Register — It's Free" kind="primary" onPress={goRegister} />
                  <CtaButton label="Already registered? Sign In" kind="white" onPress={goSignIn} />
                </>
              )}
            </View>

            <View style={styles.trust} accessibilityLabel="About Bladder Sense">
              {['For Men', 'Free to Use', 'Developed With Clinical Expertise'].map((tag) => (
                <Text key={tag} style={styles.trustTag}>
                  {tag}
                </Text>
              ))}
            </View>

            <Text style={[styles.heroSubtitle, body]}>
              Learn what may be affecting your symptoms, choose strategies that fit your lifestyle, and track your
              progress over time.
            </Text>
          </View>
        </View>

        {/* You Are Not Alone */}
        <View style={[styles.section, styles.sectionLight]}>
          <View style={styles.container}>
            <Text style={styles.bigIcon} accessible={false}>
              🤝
            </Text>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle]}>
              You Are Not Alone
            </Text>
            <Text style={[styles.text, body]}>
              Many older men experience urinary incontinence (loss of bladder control).
            </Text>
            <Text style={[styles.text, body]}>You may notice:</Text>
            <View style={styles.list}>
              {symptoms.map((item) => (
                <View key={item} style={styles.bulletRow}>
                  <Text style={[styles.bullet, body]} accessible={false}>
                    •
                  </Text>
                  <Text style={[styles.text, body, styles.flex, { marginBottom: 0 }]}>{item}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.text, body]}>
              These symptoms can affect sleep, confidence, daily activities, emotional wellbeing, and overall quality
              of life.
            </Text>
            <Text style={[styles.text, body, styles.bold]}>
              The good news is that small, practical changes can make a meaningful difference over time.
            </Text>
            <Text style={[styles.text, body]}>
              Bladder Sense helps you understand factors that may be affecting your bladder control and supports you in
              making gradual, manageable changes that fit your daily life.
            </Text>
            <Text style={[styles.text, body]}>
              There is no need to change everything at once. Start with one area that feels most relevant to you and
              build from there.
            </Text>
          </View>
        </View>

        {/* Four areas */}
        <View style={styles.section}>
          <View style={styles.container}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle]}>
              Four Areas That Can Make a Difference
            </Text>
            <Text style={[styles.text, body]}>
              These four areas were selected because they are common concerns in older men, are often linked to urinary
              symptoms, and are areas many people feel willing and able to work on.
            </Text>
            {areas.map((area) => (
              <View key={area.title} style={styles.areaCard}>
                <Text style={styles.areaIcon} accessible={false}>
                  {area.icon}
                </Text>
                <Text accessibilityRole="header" style={[styles.cardTitle, cardTitle]}>
                  {area.title}
                </Text>
                <Text style={[styles.text, body, { marginBottom: 0 }]}>{area.desc}</Text>
              </View>
            ))}
            <View style={styles.tip}>
              <Text style={[styles.tipText, body]}>
                💡 You do not need to work on all four areas. Start with the one that feels most relevant to you.
              </Text>
            </View>
          </View>
        </View>

        {/* How it works */}
        <View style={[styles.section, styles.sectionLight]}>
          <View style={styles.container}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle]}>
              How Bladder Sense Works
            </Text>
            {steps.map((step) => (
              <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${step.number}: ${step.title}. ${step.desc}`}>
                <View style={styles.stepNumber}>
                  <Text style={[styles.stepNumberText, { fontSize: fonts.lg }]}>{step.number}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.cardTitle, cardTitle]}>{step.title}</Text>
                  <Text style={[styles.text, body, { marginBottom: 0 }]}>{step.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Who it's for */}
        <View style={styles.section}>
          <View style={styles.container}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle]}>
              Who Is Bladder Sense For?
            </Text>
            {whoFor.map((item) => (
              <Check key={item} item={item} />
            ))}
          </View>
        </View>

        {/* Why use */}
        <View style={[styles.section, styles.sectionLight]}>
          <View style={styles.container}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle]}>
              Why Use Bladder Sense?
            </Text>
            {whyUse.map((item) => (
              <Check key={item} item={item} />
            ))}
          </View>
        </View>

        {/* Bottom call to action */}
        <View style={[styles.section, styles.sectionDark]}>
          <View style={styles.container}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, sectionTitle, { color: colors.white }]}>
              Ready to Get Started?
            </Text>
            <Text style={[body, styles.center, { color: 'rgba(255,255,255,0.9)', marginBottom: space.xs }]}>
              Small steps today can lead to meaningful improvements in bladder control, sleep, confidence, and quality
              of life over time.
            </Text>
            <Text
              style={[
                styles.center,
                { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm), color: 'rgba(255,255,255,0.8)', marginBottom: space.lg },
              ]}>
              Free to use • Private • Designed for older men
            </Text>
            <View style={styles.ctaStack}>
              {isLoggedIn ? (
                <CtaButton label="Go to Dashboard" kind="primary" onPress={goDashboard} />
              ) : (
                <>
                  <CtaButton label="Register — It's Free" kind="white" onPress={goRegister} />
                  <CtaButton label="Already registered? Sign In" kind="outlineLight" onPress={goSignIn} />
                </>
              )}
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm) }]}>
            © 2026 Bladder Sense · Private & Secure · Designed for older men
          </Text>
          <Pressable
            onPress={() => router.push('/privacy')}
            accessibilityRole="link"
            style={({ pressed }) => [styles.footerLink, pressed && { opacity: 0.7 }]}>
            <Text style={[styles.footerLinkText, { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm) }]}>
              Privacy Policy
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function CtaButton({
  label,
  kind,
  onPress,
}: {
  label: string;
  kind: 'primary' | 'white' | 'outlineLight';
  onPress: () => void;
}) {
  const fonts = useFonts();
  const k = ctaKinds[kind];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.cta, k.box, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
      <Text style={[styles.ctaText, { color: k.color, fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3) }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const ctaKinds = {
  primary: { box: { backgroundColor: colors.accent }, color: colors.white },
  white: { box: { backgroundColor: colors.white }, color: colors.primary },
  outlineLight: { box: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' }, color: colors.white },
} as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  container: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: space.md },

  nav: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    zIndex: 1,
  },
  navLogo: {
    width: TAP_MIN,
    height: TAP_MIN,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: '#1a3a5c',
  },
  navName: { color: colors.white, fontWeight: '700' },
  navTagline: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontStyle: 'italic' },

  hero: { backgroundColor: colors.primaryDark, paddingTop: 28, paddingBottom: space.xl },
  heroLogo: {
    width: 240,
    height: 140,
    alignSelf: 'center',
    marginBottom: space.md,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  heroTagline: {
    color: colors.gold,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: space.sm,
    lineHeight: 30,
  },
  heroTitle: { color: colors.white, fontWeight: '900', textAlign: 'center', marginBottom: space.md },
  heroSubtitle: { color: 'rgba(255,255,255,0.92)', textAlign: 'center', marginBottom: space.md },

  ctaStack: { gap: space.sm, width: '100%', maxWidth: 400, alignSelf: 'center' },
  cta: {
    minHeight: 58,
    borderRadius: radius,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontWeight: '800', textAlign: 'center' },

  trust: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginVertical: space.md },
  trustTag: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 99,
    paddingVertical: 6,
    paddingHorizontal: 14,
    fontSize: 17,
    color: colors.white,
    fontWeight: '600',
    overflow: 'hidden',
  },

  section: { paddingVertical: 40, backgroundColor: colors.white },
  sectionLight: { backgroundColor: colors.bg },
  sectionDark: { backgroundColor: colors.primary },
  sectionTitle: { color: colors.primary, fontWeight: '700', textAlign: 'center', marginBottom: space.md },
  text: { color: colors.text, marginBottom: space.md },
  bigIcon: { fontSize: 56, lineHeight: 68, textAlign: 'center', marginBottom: space.sm },

  list: { marginBottom: space.md, gap: 6 },
  bulletRow: { flexDirection: 'row', gap: 10 },
  bullet: { color: colors.accent, fontWeight: '900' },

  areaCard: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius,
    padding: space.md,
    marginBottom: space.md,
  },
  areaIcon: { fontSize: 40, lineHeight: 50, marginBottom: space.xs },
  cardTitle: { color: colors.primary, fontWeight: '700', marginBottom: space.xs },

  tip: {
    backgroundColor: colors.warningBg,
    borderWidth: 2,
    borderColor: colors.warningBorder,
    borderRadius: radius,
    padding: space.md,
  },
  tipText: { color: colors.warning, fontWeight: '600' },

  step: { flexDirection: 'row', gap: space.md, marginBottom: space.lg },
  stepNumber: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { color: colors.white, fontWeight: '800' },

  checkRow: { flexDirection: 'row', gap: space.sm, marginBottom: space.xs },
  checkMark: { color: colors.accent, fontWeight: '900' },

  footer: { backgroundColor: colors.primaryDark, padding: space.md },
  footerText: { color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  footerLink: { minHeight: TAP_MIN, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: space.md },
  footerLinkText: { color: colors.white, fontWeight: '700', textDecorationLine: 'underline', textAlign: 'center' },
});
