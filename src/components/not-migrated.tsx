import * as WebBrowser from 'expo-web-browser';
import type { ReactNode } from 'react';

import { Body, Button, Card, Gap, Heading, Screen } from '@/components/ui';

export const WEBSITE = 'https://bladdersense.com';

/*
 * TEMPORARY stand-in for a screen that is still on the migration worklist
 * (see migration-progress.md). Offers the website version meanwhile.
 */
export function NotMigrated({
  title,
  webPath,
  children,
}: {
  title: string;
  webPath?: string;
  children?: ReactNode;
}) {
  return (
    <Screen>
      <Card>
        <Heading>{title}</Heading>
        <Gap />
        <Body>This part of the app is coming soon.</Body>
        {webPath ? (
          <>
            <Gap />
            <Button
              variant="secondary"
              label="Open on the website"
              onPress={() => WebBrowser.openBrowserAsync(`${WEBSITE}${webPath}`)}
            />
          </>
        ) : null}
        {children}
      </Card>
    </Screen>
  );
}
