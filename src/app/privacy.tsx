import { LegalPage } from '@/components/legal-page';
import { privacyIntro, privacySections } from '@/content/legal';

// Public: linked from Landing and Profile, and given to Google Play as the
// Privacy policy URL.
export default function PrivacyPolicy() {
  return <LegalPage title="Privacy Policy" intro={privacyIntro} sections={privacySections} />;
}
