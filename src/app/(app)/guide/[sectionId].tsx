import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeaderBackTo } from '@/components/app-header';
import { AppText, Body, Button, Card, Divider, Gap, Screen } from '@/components/ui';
import { guideSections, type GuideBlock, type GuideLink } from '@/content/guide';
import { markSectionRead } from '@/lib/guide-progress';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor, radius, space, TAP_MIN, type FontScale } from '@/theme/tokens';

/*
 * Native port of the web's pages/GuideSection.jsx. The guide text comes
 * unchanged from content/guide.js (a byte-for-byte copy of the web file).
 *
 * Next/Previous replace the current part rather than stacking 13 screens,
 * so the header's Back always returns to the dashboard (as the web's
 * header does) and each part opens at the top.
 *
 * Links: words inside a sentence make a tiny tap target, so a tip that
 * contains a link is tappable as a whole box, and the resource link is a
 * full-height row. Links open in the in-app browser.
 */

const openLink = (url: string) => WebBrowser.openBrowserAsync(url);

// Shows the words in `bold` inside the sentence in bold.
function withBold(text: string, bold?: string) {
  const at = bold ? text.indexOf(bold) : -1;
  if (!bold || at === -1) return text;
  return (
    <>
      {text.slice(0, at)}
      <AppText style={styles.bold}>{bold}</AppText>
      {text.slice(at + bold.length)}
    </>
  );
}

// Underlines link.text inside the sentence (the whole box opens it).
function withLink(text: string, link?: GuideLink) {
  const at = link ? text.indexOf(link.text) : -1;
  if (!link || at === -1) return text;
  return (
    <>
      {text.slice(0, at)}
      <AppText style={styles.linkText}>{link.text}</AppText>
      {text.slice(at + link.text.length)}
    </>
  );
}

function Bullets({
  items,
  marker,
  markerColor,
  fonts,
  render = (item) => item,
  divided,
}: {
  items: string[];
  marker: string;
  markerColor: string;
  fonts: FontScale;
  render?: (item: string) => ReactNode;
  divided?: boolean;
}) {
  const body = { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base) };
  return (
    <View style={styles.list}>
      {items.map((item, j) => (
        <View key={j} style={[styles.listRow, divided && styles.listRowDivided]}>
          <AppText style={[body, { color: markerColor, fontWeight: '700' }]} accessible={false}>
            {marker}
          </AppText>
          <AppText style={[body, styles.listText]}>{render(item)}</AppText>
        </View>
      ))}
    </View>
  );
}

function Block({ block, fonts }: { block: GuideBlock; fonts: FontScale }) {
  const sm = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.5) };

  switch (block.type) {
    case 'paragraph':
      return <Body style={styles.paragraph}>{withBold(block.text, block.bold)}</Body>;

    case 'heading':
      return (
        <AppText
          accessibilityRole="header"
          style={[styles.heading, { fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3) }]}>
          {block.text}
        </AppText>
      );

    case 'list':
      return <Bullets items={block.items} marker="•" markerColor={colors.accent} fonts={fonts} />;

    case 'checklist':
      return <Bullets items={block.items} marker="✔" markerColor={colors.success} fonts={fonts} divided />;

    // "Early (weeks): …" — the time frame is shown in bold
    case 'timeline':
      return (
        <Bullets
          items={block.items}
          marker="•"
          markerColor={colors.accent}
          fonts={fonts}
          render={(item) => {
            const split = item.indexOf(': ');
            if (split === -1) return item;
            return (
              <>
                <AppText style={[styles.bold, { color: colors.primary }]}>{item.slice(0, split)}:</AppText>{' '}
                {item.slice(split + 2)}
              </>
            );
          }}
        />
      );

    case 'tip': {
      const content = <AppText style={[sm, styles.tipText]}>💡 {withLink(block.text, block.link)}</AppText>;
      if (!block.link) return <View style={[styles.box, styles.tip]}>{content}</View>;
      const { url, text } = block.link;
      return (
        <Pressable
          onPress={() => openLink(url)}
          accessibilityRole="link"
          accessibilityHint={`Opens ${text}`}
          style={({ pressed }) => [styles.box, styles.tip, styles.tappableBox, pressed && styles.pressed]}>
          {content}
        </Pressable>
      );
    }

    case 'warning':
      return (
        <View style={[styles.box, styles.warning]}>
          <AppText style={[styles.warningTitle, { fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base, 1.4) }]}>
            ⚠️ {block.title}
          </AppText>
          <Bullets items={block.items} marker="•" markerColor={colors.error} fonts={fonts} />
        </View>
      );

    case 'resource':
      return (
        <View style={[styles.box, styles.resource]}>
          <AppText style={[sm, styles.resourceTitle]}>🔗 {block.title}</AppText>
          <AppText style={[sm, { color: colors.text, marginBottom: space.xs }]}>{block.text}</AppText>
          <Pressable
            onPress={() => openLink(block.url)}
            accessibilityRole="link"
            accessibilityLabel={`Website: ${block.linkText || block.url}`}
            style={({ pressed }) => [styles.resourceLink, pressed && styles.pressed]}>
            <AppText style={[sm, { color: colors.text }]}>
              Website: <AppText style={styles.resourceLinkText}>{block.linkText || block.url}</AppText>
            </AppText>
          </Pressable>
        </View>
      );

    default:
      return null;
  }
}

export default function GuideSection() {
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const fonts = useFonts();

  const currentIndex = guideSections.findIndex((s) => s.id === sectionId);
  const section = currentIndex === -1 ? undefined : guideSections[currentIndex];
  const next = guideSections[currentIndex + 1];
  const prev = currentIndex > 0 ? guideSections[currentIndex - 1] : undefined;

  // Tick this part off on the dashboard's topic list.
  useEffect(() => {
    if (section) void markSectionRead(section.id);
  }, [section]);

  const goToPart = (id: string) => router.replace({ pathname: '/guide/[sectionId]', params: { sectionId: id } });
  const backToDashboard = () => router.dismissTo('/dashboard');

  if (!section) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Not Found', headerLeft: () => <HeaderBackTo href="/dashboard" /> }} />
        <Card>
          <Body center>This section could not be found.</Body>
          <Gap />
          <Button label="Back to Dashboard" onPress={backToDashboard} />
        </Card>
      </Screen>
    );
  }

  const small = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.4) };
  const big = { fontSize: fonts.xxl, lineHeight: lineHeightFor(fonts.xxl, 1.2) };

  return (
    <Screen>
      {/* The bar only has room for a short label; the full part name is the
          heading below, where it can wrap freely. */}
      <Stack.Screen options={{ title: 'Your Guide', headerLeft: () => <HeaderBackTo href="/dashboard" /> }} />

      <View style={styles.titleBlock}>
        <AppText style={[small, { fontWeight: '600', color: colors.textMuted }]}>
          Part {currentIndex + 1} of {guideSections.length}
        </AppText>
        <View style={styles.titleRow}>
          <AppText style={big} accessible={false}>
            {section.icon}
          </AppText>
          <AppText accessibilityRole="header" style={[big, styles.title]}>
            {section.title}
          </AppText>
        </View>
        {section.fullTitle ? (
          <AppText style={[small, { color: colors.textMuted, marginTop: 6 }]}>{section.fullTitle}</AppText>
        ) : null}
      </View>

      <View style={styles.keyMessage}>
        <AppText
          style={{ fontSize: fonts.base, lineHeight: lineHeightFor(fonts.base), fontWeight: '600', color: colors.primary }}>
          {section.content.keyMessage}
        </AppText>
      </View>

      {section.content.body.map((block, i) => (
        <Block key={i} block={block} fonts={fonts} />
      ))}

      <Divider />

      {/* Next is the main action, so it comes first and full width; each
          button names where it goes. */}
      <View style={styles.nav}>
        {next ? (
          <NavButton kind="primary" label="Next" target={`${next.title}\u00a0→`} onPress={() => goToPart(next.id)} />
        ) : (
          <View style={styles.done}>
            <AppText
              style={{
                fontSize: fonts.base,
                lineHeight: lineHeightFor(fonts.base, 1.4),
                fontWeight: '700',
                textAlign: 'center',
                color: colors.success,
              }}>
              ✓ You have reached the end of the guide.
            </AppText>
          </View>
        )}
        {prev ? (
          <NavButton kind="secondary" label="Previous" target={`←\u00a0${prev.title}`} onPress={() => goToPart(prev.id)} />
        ) : null}
        <Button variant="ghost" label="Back to Dashboard" onPress={backToDashboard} />
      </View>
      <Gap size="lg" />
    </Screen>
  );
}

function NavButton({
  kind,
  label,
  target,
  onPress,
}: {
  kind: 'primary' | 'secondary';
  label: string;
  target: string;
  onPress: () => void;
}) {
  const fonts = useFonts();
  const color = kind === 'primary' ? colors.white : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${target.replace(/[←→\u00a0]/g, ' ').trim()}`}
      style={({ pressed }) => [
        styles.navBtn,
        kind === 'primary' ? styles.navPrimary : styles.navSecondary,
        pressed && (kind === 'primary' ? styles.navPrimaryPressed : styles.pressed),
      ]}>
      <AppText style={{ color, opacity: 0.9, fontWeight: '600', fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.3) }}>
        {label}
      </AppText>
      <AppText
        style={{ color, fontWeight: '700', textAlign: 'center', fontSize: fonts.lg, lineHeight: lineHeightFor(fonts.lg, 1.3) }}>
        {target}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  paragraph: { marginBottom: space.md },
  heading: { color: colors.primary, fontWeight: '700', marginTop: space.lg, marginBottom: space.sm },

  list: { marginBottom: space.md },
  listRow: { flexDirection: 'row', gap: space.sm, paddingVertical: 4 },
  listRowDivided: { paddingVertical: space.xs, borderBottomWidth: 1, borderBottomColor: colors.bg },
  listText: { flex: 1, color: colors.text },

  box: {
    borderLeftWidth: 5,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    marginVertical: space.md,
  },
  tappableBox: { minHeight: TAP_MIN, justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  tip: { backgroundColor: colors.warningBg, borderLeftColor: colors.warningBorder },
  tipText: { color: colors.warning, fontWeight: '600' },
  linkText: { textDecorationLine: 'underline', fontWeight: '700' },
  warning: { backgroundColor: colors.errorBg, borderLeftColor: colors.error },
  warningTitle: { fontWeight: '700', color: colors.error, marginBottom: space.xs },
  resource: { backgroundColor: colors.infoBg, borderLeftColor: colors.primary },
  resourceTitle: { fontWeight: '700', color: colors.primary, marginBottom: space.xs },
  resourceLink: { minHeight: TAP_MIN, justifyContent: 'center' },
  resourceLinkText: { fontWeight: '700', color: colors.primary, textDecorationLine: 'underline' },

  titleBlock: { marginTop: space.sm, marginBottom: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { flex: 1, fontWeight: '700', color: colors.primary },
  keyMessage: {
    backgroundColor: colors.infoBg,
    borderLeftWidth: 5,
    borderLeftColor: colors.primary,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    padding: space.md,
    marginBottom: space.lg,
  },

  nav: { gap: space.sm },
  navBtn: {
    minHeight: TAP_MIN,
    borderRadius: radius,
    paddingVertical: 12,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPrimary: { backgroundColor: colors.accent },
  navPrimaryPressed: { backgroundColor: colors.accentPressed },
  navSecondary: { borderWidth: 3, borderColor: colors.primary },
  done: { padding: space.md, borderRadius: radius, backgroundColor: colors.successBg },
});
