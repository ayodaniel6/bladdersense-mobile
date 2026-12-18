import { NotMigrated } from '@/components/not-migrated';
import { Button, Gap } from '@/components/ui';
import { useAuth } from '@/lib/auth';

// TEMPORARY — worklist item 9 (web: pages/Profile.jsx).
export default function Profile() {
  const { signOut } = useAuth();
  return (
    <NotMigrated title="My Profile">
      <Gap />
      <Button variant="secondary" label="Sign Out" onPress={signOut} />
    </NotMigrated>
  );
}
