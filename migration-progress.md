# BladderSense → Expo native migration

**Web source:** `EmmanuelAdemuwagun/BladderSense_Web_Application` @ `origin/main` (`b0d5e1f`), read from a read-only export. The local clone is 59 commits behind and was not changed.
**Native target:** this project (`bladdersense-mobile`, Expo SDK 58, expo-router, routes in `src/app/`).
**API:** `https://bladdersense-582048c5cf7e.herokuapp.com/api`. The web app calls it through the Netlify `/api` proxy. The native app calls it directly.

## Design rules for every screen

- Body text 20px or larger. Headings scale from that.
- High contrast. Primary colour is navy `#1F4E79` on white. Text is `#1a1a1a`.
- Every tap target is at least 52px tall.
- One column, scrollable, with no side-by-side layouts.
- Respect the text-size setting (Standard / Large / Largest from Profile). Text scales from one theme token, as `data-text-size` does on the web.

## Buckets

- **nativize-now:** rebuild with native components (@expo/ui → expo-router → RN core) now.
- **port-as-is:** keep the logic 1:1 and only swap web-only APIs. Nothing is redesigned.
- **nativize-later:** not needed for the patient launch. It gets a stop-gap until it is rebuilt.

### nativize-now (in migration order)

| # | Web page | Native route | Notes |
|---|---|---|---|
| [x] 1 | `SignIn.jsx` | `src/app/signin.tsx` | Done 2026-12-18. Both steps, every error branch, resend verification. Shared foundation built: `lib/api.ts`, `lib/session.ts`, `lib/auth.tsx`, `lib/storage.ts`, `theme/*`, `components/ui.tsx`, `components/app-header.tsx`. |
| [x] 2 | `Register.jsx` | `src/app/register.tsx` | Done 2026-12-18. Same 4 fields, copy and validation. The keyboard "Next" key moves between fields. The "Check Your Email" state changes the header title as on the web. "Sign In" goes back to the existing Sign In screen (`dismissTo`) instead of stacking a copy. |
| [x] 3 | `VerifyRegistration.jsx` | `src/app/verify-registration.tsx` | Done 2026-12-18. Manual code entry with the email pre-filled. Links carrying `?email=&token=` auto-verify, as on the web (also `bladdersense://verify-registration?...`). Resend works. The keyboard opens on whichever box is empty. The code box is now a shared `CodeField`, also used by Sign In. |
| [x] 4 | `Landing.jsx` | `src/app/index.tsx` | Done 2026-12-18. Every section and line of copy kept, plus both logos (resized for phones). The top bar shows only the brand, because the web's small 48px nav buttons repeated the hero buttons. Solid navy instead of the gradient, and left-aligned instead of justified text. A signed-in user opening the app goes straight to the dashboard. Returning to Landing later shows "Go to Dashboard". Signing out now lands here, as on the web. |
| [x] 5 | `Dashboard.jsx` | `src/app/(app)/dashboard.tsx` | Done 2026-12-18. Welcome banner, "Your Guide" progress with Start / Continue / Read the Guide Again (resets on the server), Daily Tracking with "Done today" status, My Progress, all 13 topics with ✓ Read, and the text-size link. Header has Home and the avatar. Admin opens the website in an in-app browser. Native additions: refreshes whenever the screen comes back into view, and pull-to-refresh. |
| [x] 6 | `GuideSection.jsx` | `src/app/(app)/guide/[sectionId].tsx` | Done 2026-12-18. Renders every block type in `guide.js` (paragraph with bold, heading, list, checklist, timeline, tip with link, warning, resource), plus "Part n of 13", the full title and the key message. Next and Previous name their destination. A part is marked read when it opens. Next and Previous replace the current part, so header Back always returns to the Dashboard, including when a part is opened directly. A tip containing a link is tappable as a whole box, and the resource link is a 54px row; both open in the in-app browser. |
| [x] 7 | `DailyTracking.jsx` | `src/app/(app)/daily-tracking.tsx` | Daily form with choice questions and a notes textarea. Shows today's entry if one exists. Uses `CategoryKey` and `localDateString`; its question list is defined in the page itself. |
| [x] 8 | `Progress.jsx` | `src/app/(app)/progress.tsx` | 7- and 30-day views, `PeriodSummary`, and `ProgressChart`. The chart is SVG on the web and moves to `react-native-svg`. The PDF report moves from jsPDF + browser download to `expo-print` + `expo-sharing`, built from HTML. |
| [x] 9 | `Profile.jsx` | `src/app/(app)/profile.tsx` | Account details (read-only, as on the web), preferred name, text-size picker, sign out, and delete account with a confirmation step. |

### port-as-is (shared non-screen modules: copied over, web-only APIs swapped)

No *screen* qualifies. Each web page uses DOM, CSS or `window` APIs that have no 1:1 native equivalent. These modules move over unchanged apart from the storage and URL swaps noted:

- `content/guide.js`: ✔ byte-for-byte copy in `src/content/guide.js` (types in `guide.d.ts`). To update, copy the web file over.
- `content/progressFields.js`: ✔ `src/content/progress-fields.ts`. Data and rules are unchanged; the date formatters moved to `src/lib/date.ts`. A script runs both side by side: identical data, status colours, and 15,000 random summaries and trends. (Correction: an earlier entry said Daily Tracking used this file. It doesn't; `DailyTracking.jsx` has its own question list, copied into `daily-tracking.tsx`.)
- `components/ProgressChart.jsx`, `components/PeriodSummary.jsx`: ✔ `src/components/progress-chart.tsx` (react-native-svg) and `period-summary.tsx`. The chart geometry lives in `src/lib/progress.ts`, shared with the PDF.
- `utils/progressReport.js`: ✔ `src/lib/progress-report.ts`. It builds HTML; `expo-print` turns it into a PDF and `expo-sharing` opens the share sheet.
- `content/categoryKey.jsx`: ✔ `src/content/category-key.tsx`. The data is identical (checked by script); the JSX is rewritten from HTML tags to `View`/`Text`.
- `utils/date.js`: ✔ `src/lib/date.ts`, plus the web's en-GB date formats built by hand, so they don't depend on the phone's date support. Checked against the browser's own output for every day of 2025–2027. The formatters in `utils/admin.js`: verbatim, when needed
- `utils/guideProgress.js`: ✔ ported to `src/lib/guide-progress.ts`, with the same keys and sync logic. Native addition: this phone's copy is cleared on sign-out.
- `utils/textSize.js`: ✔ `src/theme/text-size.tsx`. `localStorage` becomes AsyncStorage (same key, `bs_text_size`); `document.dataset` becomes a theme context, so a new choice resizes every screen at once.
- `components/Email.jsx`: ✔ inlined in `profile.tsx` as `breakableEmail()`. Invisible break points let a long address wrap before a "." or after the "@".
- `utils/api.js`: same endpoints. The base URL becomes absolute and the session is sent as described below.

### nativize-later

| Web page | Stop-gap in the app | Why later |
|---|---|---|
| `Admin.jsx` (`/admin`) | The Dashboard's Admin link opens the website's `/admin` in the in-app browser (`expo-web-browser`). | Staff-only tool with search, filters and tables. It isn't part of the patient journey. Wrapping it as an Expo DOM component would not share the native session, so a straight port would not stay signed in. |
| `AdminUser.jsx` (`/admin/users/:id`) | Reached from the website's admin, as above. | Same reasons. |
| Email-link deep linking | Users type the 6-character code. | Needs universal / app links and an EAS build. The web link keeps working in the browser. |

### Not migrated

- `Welcome.jsx`: no route points to it in `App.jsx`. It is dead code, and Landing replaces it.
- `Seo.jsx`, `ScrollToTop.jsx`, `content/seo.mjs`: these only matter on the web.

## Session persistence (decided 2026-12-18: option 1)

The backend only sets an **HTTP-only `bladdersense_session` cookie** (`authController.js` `verifyLogin`). It never returns the session id in the response body. `authMiddleware.js` reads only `req.cookies`.

That means the app cannot store the session in `expo-secure-store` as things stand. The options are:

1. **Recommended: a small backend change**, made in the backend repo, not the web app:
   - `verify-login` also returns `sessionId` in the JSON when the request sends `X-Client: mobile`.
   - `authMiddleware` accepts `Authorization: Bearer <sessionId>` as well as the cookie.
   - The app keeps the id in `expo-secure-store` and the user object in AsyncStorage. Web behaviour does not change.
2. **No backend change:** rely on the OS cookie jar that RN `fetch` uses. Nothing goes in secure-store. The cookie usually survives restarts on iOS, but persistence on Android is less dependable, so sign-in may not survive reliably.

## Decisions

- **Session:** the token is kept in `expo-secure-store`, sent as `Authorization: Bearer`, and also `credentials: 'include'`, so the app keeps working against the current cookie-only backend until the change below is deployed. The backend change is in `docs/backend-bearer-session.patch`, for the `ayodaniel6/BladderSense` repo. It was merged as ayodaniel6/BladderSense PR #4.
- **@expo/ui vs RN core:** `@expo/ui`'s universal `Button` and `TextInput` use native SwiftUI/Compose styling, which can't guarantee the 23px bold button labels, 54px height, brand colours and text-size scaling. They also can't do the live code filter. Buttons and inputs therefore use RN core (`Pressable`, `TextInput`). `@expo/ui` was considered for pickers, switches and bottom sheets, but no screen ended up needing it. For the tracking choices, its `Picker` offers only `wheel` and `menu` styles, which hide the answers behind a tap. The web shows every answer as a large button, so the choices are RN core `Pressable` chips with radio semantics instead.
- **Navigation:** a single expo-router Stack with no tabs (the web has none). Signed-in screens live in `src/app/(app)/` behind `Stack.Protected`. The custom `AppHeader` copies the web header, with all tap targets at least 54px.
- **Temporary placeholders:** none left. The `NotMigrated` placeholder component was removed; the website address the Admin link uses moved to `src/lib/website.ts`.
- **Sign-out:** goes to Landing first, then locks the signed-in area. This fixed a brief `/profile` detour. Landing redirects a signed-in user to the dashboard unless it was opened on purpose, via `?from=dashboard` (Home button) or `?from=signout`. A launch-time flag was tried first and failed, because the navigator draws its first screen after the root layout's startup step.
- **Font sizes:** system fonts (San Francisco / Roboto). Body text is 21pt, which equals iOS body text at the "extra-extra-large" accessibility setting. The phone's own text enlargement is honoured but capped at 1.5× (`MAX_FONT_SCALE`, applied by `AppText` and `TextField`), so 21pt can grow to about 32pt without breaking layouts.

- **PDF report:** the web draws the PDF with jsPDF and downloads it. The app writes the report as HTML, `expo-print` turns it into an A4 PDF, and the share sheet opens, from which the user can save it to Files, print it, or email it to their doctor. The file keeps the web's name (`bladdersense-7-day-progress-<from>-to-<to>.pdf`). Same sections, wording and colours. One difference: the disclaimer appears once at the end rather than in a footer on every page, and there are no "Page X of Y" numbers, because HTML-to-PDF on phones can't number pages. The button keeps the web's label, "📄 Download PDF Report".
- **Progress load errors:** the web offers "Sign In Again" for any load error. In the app an expired session (401) already signs the user out, so other errors (e.g. no signal) offer "Try Again" instead, and the screen supports pull-to-refresh.
- **Chart taps:** as on the web, tapping a day shows its answer under the chart, and screen readers hear the whole period as one description. With 30 days each day's tap area is narrow on a phone (same as the web); the period summary above the chart carries the same information in large text.

- **Text size and delete confirmation:** the text-size picker is three large radio buttons, each with an "A" sample at its size, as on the web; a native wheel or menu would hide the choices. Delete account keeps the web's in-page confirmation (red box, "Yes, permanently delete everything" / "Cancel"), not a system alert. Its full sentences and large buttons are easier to read than a small dialog.
- **Profile offline:** the web returns to the home page if the profile can't be loaded. The app opens Profile straight away with the details saved on the phone and refreshes them from the server. With no signal the saved details stay on screen; an expired session (401) still signs out.
- **Delete account sign-out:** after the account is deleted, the app clears this phone and goes to Landing without calling the logout endpoint. The session no longer exists, and calling it would trigger the 401 handler mid-navigation. (`signOut({ serverEnded: true })`.)

## Log

- 2026-12-18: Inventory created. No screens migrated yet.
- 2026-12-18: **Item 1, SignIn.** Checks: tsc ✔, expo lint ✔, `expo export` for Android and iOS ✔. Headless web e2e with a mocked API: 27/27 checks pass (validation, no-account, unverified and resend, wrong code, Try again, sign in, still signed in after reopening, Bearer sent on logout, signed-out guard, no runtime errors, button 54px, input 56px, body 21px). Not yet run on a physical device or simulator.
- 2026-12-18: **Item 2, Register.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Register e2e 25/25 (copy, validation, server error, payload trimmed and lower-cased, success state, links to Verify and Sign In, no duplicate history, no runtime errors, inputs 56px, button 54px). Sign In e2e re-run 27/27.
- 2026-12-18: **Item 3, VerifyRegistration.** Checks: tsc ✔, lint ✔ (fixed a setState-in-effect), `expo export` for Android and iOS ✔. Verify e2e 24/24 (validation, wrong code, resend, success, link auto-verify, bad link, link missing email, full Sign In → Register → Verify → Sign In round trip, no runtime errors, all controls ≥ 54px). Re-runs: Sign In 27/27, Register 25/25.
- 2026-12-18: **Item 4, Landing.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Landing e2e 16/16 (34 copy checks against the web text, CTAs 58px, body 21px, no overflow, logos load, CTAs navigate, reopening while signed in skips to the dashboard, "Go to Dashboard" variant, no runtime errors). Re-runs: Sign In 28/28 (sign-out now lands on Landing), Register 25/25, Verify 24/24.
- 2026-12-18: **Item 5, Dashboard.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Dashboard e2e 35/35 (new / part-way / finished reader, refresh on return, Done today, admin card, all topics, Read Again resets the server, Home goes to Landing, text-size link, sign-out straight to Landing with local progress cleared, a 401 signs out, no runtime errors). Also checked at the "Largest" text size, with no overflow. Re-runs: Landing 17/17, Sign In 28/28, Register 25/25, Verify 24/24.
- 2026-12-18: **Item 6, Guide Section.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Guide data validated: all 115 blocks match the declared types. Guide e2e 31/31: walked all 13 parts with Next, and all 328 text items from `guide.js` appear on screen. Also covered: all 13 parts marked read on the server, end of guide, Previous, Back to the Dashboard (including a directly opened part), links open the right sites with tap targets ≥ 54px, unknown part shows Not Found, no runtime errors. Re-runs: Dashboard 35/35, Landing 17/17, Sign In 28/28, Register 25/25, Verify 24/24.
- 2026-12-18: **Item 7, Daily Tracking.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Category key data matches the web exactly. Tracking e2e 33/33. Covered: today's date in the web's en-GB format; all 5 questions with their wording and answers; every answer ≥ 52px tall; number answers on one row; category keys; Save with answers missing jumps to the first missing question, flags it and sends nothing; radio checked state; the payload matches the web's shape with notes trimmed; the saved summary; reopening shows the saved record; a 409 shows the record saved elsewhere; a save error appears at the top; a load error leaves the form usable; Done today on the Dashboard; View My Progress; no runtime errors. Fixed during testing: the scroll ref was given only after loading, and react-native-web never attached it; the question position is now measured with `measureLayout`, because `onLayout` reports different offsets on web. Re-runs: Guide 31/31, Dashboard 35/35, Landing 17/17, Sign In 28/28, Register 25/25, Verify 24/24.
- 2026-12-18: **Item 8, Progress.** New dependencies, installed at the SDK 58 versions with `expo install`: react-native-svg, expo-print, expo-sharing, expo-file-system. Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Parity script: no differences. Progress e2e 79/79. Covered:
  - the 7/30 toggle and header title
  - range, count, and stepping back and forward, with the buttons disabled at the ends
  - empty-period messages
  - each chart's description of every day; tapping a day; tapping a gap
  - 30-day headlines and trends, which match the web's code
  - legend, category keys, notes and tip
  - load error and Try Again; Back to Daily Tracking; a 401 signs out; no overflow; no runtime errors
  - the report: name, period, count, sections, rows and charts, notes escaped, disclaimer; 30-day summary and percentage

  Reports rendered to A4 and checked: the week fits on one page; 30 days takes two pages, as on the web. The largest text size at 360px has no overflow. Header fix: "← Back" no longer wraps when the title is long; the title wraps instead. Re-runs: Tracking 33/33, Guide 31/31, Dashboard 35/35, Landing 17/17, Sign In 28/28, Register 25/25, Verify 24/24. The share sheet itself needs a phone to test.
- 2026-12-18: **Item 9, Profile.** Checks: tsc ✔, lint ✔, `expo export` for Android and iOS ✔. Profile e2e 49/49. Covered:
  - opening from the header avatar; no avatar on its own page; initials, "Welcome back" and name
  - details and all page copy; a long email wraps with no overflow
  - preferred name: trimmed save, success message, error message; clearing it falls back to the first name; the Dashboard greeting updates
  - text size: changes the text at once, is saved on the phone and kept after reopening, with no overflow at Largest
  - the Dashboard's "Make it bigger" link lands on Text size
  - delete: confirm, Cancel, error; a successful delete sends DELETE only (no logout call), clears the session, goes to Landing and locks the signed-in screens
  - Sign Out; offline shows the saved details; fresher server details replace them; a 401 signs out; no runtime errors

  Header fix: titles stay centred now that the sides size to their content (checked on 5 screens). Re-runs: Progress 79/79, Tracking 33/33, Guide 31/31, Dashboard 35/35, Landing 17/17, Sign In 28/28, Register 25/25, Verify 24/24. **All nativize-now items are done.** Next: device testing (EAS preview build), then the nativize-later items if wanted.
- 2026-12-18: **Header follow-up.** Equal-width sides (to centre titles) left too little room beside "⌂ Home", so "My Dashboard" wrapped onto two lines. The header now measures the title and centres it only when it fits on one line; otherwise the sides keep their own widths. Measured at 390px and 360px on 5 screens. Also restored the project's code style in `app-header.tsx`, which a Prettier run had reformatted. All 9 suites pass (321 checks).
