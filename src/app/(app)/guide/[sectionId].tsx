import { Stack, useLocalSearchParams } from 'expo-router';

import { NotMigrated } from '@/components/not-migrated';
import { guideSections } from '@/content/guide';

// TEMPORARY — worklist item 6 (web: pages/GuideSection.jsx).
export default function GuideSection() {
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const section = guideSections.find((s) => s.id === sectionId);
  return (
    <>
      <Stack.Screen options={{ title: section?.title ?? 'Guide' }} />
      <NotMigrated title={section?.title ?? 'Guide'} webPath={`/guide/${sectionId}`} />
    </>
  );
}
