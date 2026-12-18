import { NotMigrated } from '@/components/not-migrated';
import { Body, Button, Gap } from '@/components/ui';
import { useAuth } from '@/lib/auth';

// TEMPORARY — worklist item 5 (web: pages/Dashboard.jsx).
export default function Dashboard() {
  const { user, signOut } = useAuth();
  const name = user?.preferredName || user?.firstName || user?.email;
  return (
    <NotMigrated title={`Welcome, ${name}`}>
      <Gap />
      <Body tone="muted">You are signed in. You will stay signed in when you reopen the app.</Body>
      <Gap />
      <Button variant="secondary" label="Sign Out" onPress={signOut} />
    </NotMigrated>
  );
}
