import { LegalPage } from '@/components/legal-page';
import { deleteIntro, deleteSections } from '@/content/legal';

// Public: given to Google Play as the "Delete account" URL, so people can
// find out how to delete their account without installing the app.
export default function DeleteAccount() {
  return <LegalPage title="Delete Your Account" intro={deleteIntro} sections={deleteSections} />;
}
