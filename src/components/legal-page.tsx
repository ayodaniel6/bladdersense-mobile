import * as Linking from 'expo-linking';
import { StyleSheet, View } from 'react-native';

import { Body, Button, Card, Gap, Heading, Screen } from '@/components/ui';
import { LAST_UPDATED, SUPPORT_EMAIL, type LegalBlock, type LegalSection } from '@/content/legal';
import { space } from '@/theme/tokens';

/*
 * A plain reading page for the privacy policy and account deletion text.
 * Both are public routes, so they also work as web pages for Google Play.
 */

function Blocks({ blocks }: { blocks: LegalBlock[] }) {
  return blocks.map((block, i) =>
    typeof block === 'string' ? (
      <Body key={i} style={styles.para}>
        {block}
      </Body>
    ) : (
      <View key={i} style={styles.list}>
        {block.bullets.map((item) => (
          <View key={item} style={styles.bulletRow}>
            <Body accessible={false} style={styles.bullet}>
              •
            </Body>
            <Body style={styles.flex}>{item}</Body>
          </View>
        ))}
      </View>
    )
  );
}

export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: LegalBlock[];
  sections: LegalSection[];
}) {
  return (
    <Screen>
      <Card>
        <Heading level={1}>{title}</Heading>
        <Gap size="xs" />
        <Body tone="muted" size="sm" style={styles.para}>
          Last updated: {LAST_UPDATED}
        </Body>
        <Blocks blocks={intro} />
      </Card>

      {sections.map((section) => (
        <Card key={section.heading} style={styles.mt}>
          <Heading level={3}>{section.heading}</Heading>
          <Gap size="sm" />
          <Blocks blocks={section.blocks} />
        </Card>
      ))}

      <View style={styles.mt}>
        <Button
          variant="secondary"
          label={`Email ${SUPPORT_EMAIL}`}
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mt: { marginTop: space.md },
  para: { marginBottom: space.sm },
  list: { marginBottom: space.sm, gap: space.xs },
  bulletRow: { flexDirection: 'row', gap: space.xs },
  bullet: { width: 18 },
  flex: { flex: 1 },
});
