/*
 * Privacy policy and account-deletion text, shown by src/app/privacy.tsx and
 * src/app/delete-account.tsx. Their public web addresses are the ones given
 * to Google Play (Privacy policy URL, Delete account URL), so keep the text
 * true to what the app and backend actually do, and update LAST_UPDATED
 * whenever it changes.
 */

export const SUPPORT_EMAIL = 'support@bladdersense.com';
export const ORGANISATION = 'BladderSense';
export const LAST_UPDATED = '27 December 2026';

// A paragraph, or a bulleted list
export type LegalBlock = string | { bullets: string[] };
export type LegalSection = { heading: string; blocks: LegalBlock[] };

export const privacyIntro: LegalBlock[] = [
  `${ORGANISATION} ("we", "us") is based in Canada and runs the BladderSense app and website. BladderSense is a free self-management guide and daily tracker that helps men understand and improve their bladder control.`,
  'This policy explains what information we collect, why we collect it, who can see it, and the choices you have. We handle personal information in line with the Personal Information Protection and Electronic Documents Act (PIPEDA).',
];

export const privacySections: LegalSection[] = [
  {
    heading: '1. Information we collect',
    blocks: [
      'Information you give us when you register:',
      {
        bullets: [
          'Your first name and last name',
          'A preferred name, if you choose to add one',
          'Your email address',
        ],
      },
      'Health information you choose to record in Daily Tracking:',
      {
        bullets: [
          'How many times you got up at night to pass urine',
          'How much you drank in the evening',
          'Your activity level, stress level and sleep quality',
          'Any notes you write',
          'The date of each entry',
        ],
      },
      'How you use the guide: which of the 13 guide parts you have read.',
      'We do not collect your location, contacts, photos, or device identifiers for advertising. The app has no advertising and no third-party analytics or tracking tools.',
    ],
  },
  {
    heading: '2. Information kept only on your phone',
    blocks: [
      'Some information is stored on your device and is not sent to us:',
      {
        bullets: [
          'Your sign-in token, kept in your phone’s secure storage so you stay signed in',
          'Your text size setting',
          'A copy of your account details, so the app works without a signal',
        ],
      },
      'PDF progress reports are created on your phone. They are only shared if you choose to share them, for example with your doctor.',
      'Signing out removes the sign-in token and saved details from your phone.',
    ],
  },
  {
    heading: '3. How we use your information',
    blocks: [
      {
        bullets: [
          'To create your account and sign you in. We email you a one-time code instead of using a password.',
          'To save your tracking entries and show your progress over time',
          'To email you a weekly and monthly summary of your tracking figures, and tracking reminders if you have turned them on',
          'To remember which parts of the guide you have read',
          'To reply when you contact us for help',
          'To keep the service secure and working properly',
        ],
      },
      `We do not sell your information, use it for advertising, or share it with anyone for their own marketing. To stop the summary or reminder emails, email ${SUPPORT_EMAIL}.`,
    ],
  },
  {
    heading: '4. Who can see your information',
    blocks: [
      'Your information is only seen by:',
      {
        bullets: [
          'You',
          'A small number of authorised BladderSense team members, who use it to run and support the service and to understand how the guide is being used',
          'Service providers that host our servers and send our emails. They act on our behalf and may only use your information to provide that service to us.',
        ],
      },
      'Our servers are provided by Heroku (Salesforce) and may be located in the United States. If your information is stored outside Canada, it may be accessed by courts or authorities there under local law.',
      'We will only disclose your information otherwise if the law requires it.',
    ],
  },
  {
    heading: '5. How we protect your information',
    blocks: [
      {
        bullets: [
          'All information sent between the app and our servers is encrypted in transit (HTTPS).',
          'Sign-in uses one-time codes sent to your email, so there is no password that can be guessed or leaked.',
          'Your sign-in token is kept in your phone’s secure storage.',
          'Access to user information is limited to authorised team members.',
        ],
      },
      'No system is completely secure, but we work to protect your information and will tell you and the authorities if a breach puts you at real risk of significant harm, as the law requires.',
    ],
  },
  {
    heading: '6. How long we keep your information',
    blocks: [
      'We keep your account and tracking entries for as long as your account is open.',
      'When you delete your account, your account details, every tracking entry and your guide progress are permanently deleted from our systems.',
      `To delete your account, see the "Delete your account" page, or email ${SUPPORT_EMAIL}.`,
    ],
  },
  {
    heading: '7. Your choices and rights',
    blocks: [
      'You can:',
      {
        bullets: [
          'See your details on the My Profile screen, and your entries on My Progress',
          'Change your preferred name at any time',
          'Download a PDF report of your progress',
          'Delete your account and all of your data in the app, under My Profile → Delete account',
          'Ask us for a copy of your information, or ask us to correct it',
          'Withdraw your consent by deleting your account',
        ],
      },
      `To make a request, email ${SUPPORT_EMAIL}. We will reply within 30 days.`,
      'If you are unhappy with how we have handled your information, you can complain to the Office of the Privacy Commissioner of Canada (priv.gc.ca).',
    ],
  },
  {
    heading: '8. Children',
    blocks: [
      'BladderSense is designed for adult men and is not intended for anyone under 18. We do not knowingly collect information from children. If you think a child has created an account, email us and we will delete it.',
    ],
  },
  {
    heading: '9. Medical information',
    blocks: [
      'BladderSense offers general self-management information and is not a substitute for advice from a doctor or nurse. Please speak to a health professional about any symptoms that worry you.',
    ],
  },
  {
    heading: '10. Changes to this policy',
    blocks: [
      'If we change this policy, we will update the date at the top of this page. If the changes are significant, we will let you know in the app or by email.',
    ],
  },
  {
    heading: '11. Contact us',
    blocks: [`Questions about this policy or your information? Email ${SUPPORT_EMAIL}.`],
  },
];

export const deleteIntro: LegalBlock[] = [
  'You can delete your BladderSense account and all of your data at any time. You do not need to give a reason.',
];

export const deleteSections: LegalSection[] = [
  {
    heading: 'Delete your account in the app',
    blocks: [
      {
        bullets: [
          'Open the BladderSense app and sign in.',
          'Tap your initials in the top right corner to open My Profile.',
          'Scroll down to Delete account and tap Delete My Account.',
          'Tap Yes, permanently delete everything to confirm.',
        ],
      },
      'Your account is deleted straight away. You can do the same from My Profile on bladdersense.com.',
    ],
  },
  {
    heading: 'Can’t use the app?',
    blocks: [
      `Email ${SUPPORT_EMAIL} from the email address you registered with, with the subject "Delete my account". We will confirm by email once your account is deleted, within 30 days.`,
    ],
  },
  {
    heading: 'What is deleted',
    blocks: [
      'Everything linked to your account is permanently deleted:',
      {
        bullets: [
          'Your name, preferred name and email address',
          'Every Daily Tracking entry, including your notes',
          'Your guide reading progress',
        ],
      },
      'We do not keep any of this information after your account is deleted. This cannot be undone. If you want to use BladderSense again, you will need to register a new account.',
      'PDF reports you have already saved or shared are stored outside BladderSense, so they are not affected.',
    ],
  },
];
