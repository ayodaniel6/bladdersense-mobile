import { useLocalSearchParams } from 'expo-router';

import { NotMigrated } from '@/components/not-migrated';

// TEMPORARY — worklist item 3 (web: pages/VerifyRegistration.jsx).
export default function VerifyRegistration() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const query = email ? `?email=${encodeURIComponent(email)}` : '';
  return <NotMigrated title="Enter Your Verification Code" webPath={`/verify-registration${query}`} />;
}
