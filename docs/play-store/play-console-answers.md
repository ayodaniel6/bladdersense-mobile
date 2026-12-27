# Google Play Console: answers for BladderSense

Copy these into Play Console. Each heading matches a task on the app's **Dashboard** ("Set up your app"), or a page under **Grow → Store presence** for the store listing.

## Links

| Play Console field | Value |
|---|---|
| Privacy policy URL | https://bladdersense.expo.app/privacy |
| Delete account URL (Data safety) | https://bladdersense.expo.app/delete-account |
| Website (store listing) | https://bladdersense.com |
| Contact email (store listing) | support@bladdersense.com |

The pages come from `src/app/privacy.tsx` and `src/app/delete-account.tsx`, and their text lives in `src/content/legal.ts`. After changing the text, redeploy:

```
npx expo export -p web
npx eas-cli@latest deploy --prod
```

## App access

Choose **All or some functionality is restricted**, then **Add new instructions**:

- **Name:** Reviewer account
- **Username / email:** *(a reviewer account; see the warning below)*
- **Other information:** "BladderSense signs in with a 6-character code emailed to the address entered. Enter the email above on the Sign In screen, then enter the code: ______."

> ⚠️ **This must be sorted before review.** Reviewers can't read a one-time code sent to an inbox they don't have. Pick one:
> 1. **(Recommended)** Add a review account to the backend that always accepts a fixed code, e.g. `review@bladdersense.com` with the code set in a Heroku config var. Give that email and code above.
> 2. Create a Gmail account for review, register it in the app, and give Google its password so they can read the code. This is clumsier, and Google may get a sign-in challenge.

## Ads

**No, my app does not contain ads.**

## Content rating

Start the questionnaire. Category: **All Other App Types**. Email: support@bladdersense.com.

Answer **No** to everything: violence, sexual content, language, controlled substances, gambling, user interaction or content sharing between users, sharing location, digital purchases, and so on.

The usual result is **Everyone / PEGI 3**.

## Target audience and content

- **Target age:** 18 and over only
- **Appeals to children:** No

## News app

No.

## Health apps

Tick:
- **Disease and condition management**
- **Medical reference and education**

Not a medical device and no regulatory clearance: BladderSense gives general self-management information and tracking.

## Financial features, government apps, COVID-19

None, No and No.

## Data safety

**Overview**
- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes**
- Which ways do you provide for users to request that their data is deleted? **In-app** and **Delete account URL**: https://bladdersense.expo.app/delete-account

**Data types**: tick only these:

| Category → type | Collected | Shared | Processed ephemerally | Required or optional | Purposes |
|---|---|---|---|---|---|
| Personal info → **Name** | Yes | No | No | Required | App functionality, Account management |
| Personal info → **Email address** | Yes | No | No | Required | App functionality, Account management |
| Health and fitness → **Health info** | Yes | No | No | Optional (users choose what to track) | App functionality |
| App activity → **App interactions** (guide parts read) | Yes | No | No | Required | App functionality |
| App activity → **Other user-generated content** (tracking notes) | Yes | No | No | Optional | App functionality |

**Shared = No** for all of them. Hosting and email providers that act for BladderSense don't count as sharing under Google's rules.

Don't tick location, contacts, photos, files, device IDs, financial info, messages, or crash and diagnostics data. The app collects none of these.

## Store listing (Main store listing)

**App name** (30 characters max):
```
BladderSense
```

**Short description** (80 characters max):
```
Bladder control guide and daily tracker for men. Free, private and easy to read.
```

**Full description** (4,000 characters max):
```
BladderSense is a free, practical self-management guide that helps older men improve bladder control, sleep, confidence and daily wellbeing through small, manageable changes.

Developed with clinical expertise, BladderSense helps you understand what may be affecting your symptoms, choose strategies that fit your lifestyle, and see your progress over time.

YOUR GUIDE, IN 13 SHORT PARTS
• Going to the toilet at night: fluid timing, evening habits and night-time routines
• Practical steps you can start today, one area at a time
• Tips, checklists and trusted resources
• Pick up where you left off: your reading progress is saved

DAILY TRACKING IN UNDER A MINUTE
Answer five quick questions each day:
• How many times you got up at night
• How much you drank in the evening
• How active you were
• Your stress level
• How well you slept
Add notes if you want to.

SEE YOUR PROGRESS
• 7-day and 30-day views with clear charts and summaries
• Spot patterns between your habits and your symptoms
• Create a PDF report to share with your doctor or nurse

DESIGNED TO BE EASY TO USE
• Large text, with three text sizes to choose from
• Big buttons and high contrast
• Simple sign-in with an emailed code: no password to remember

PRIVATE AND SECURE
• No adverts and no tracking tools
• Your information is never sold
• Delete your account and all of your data at any time

BladderSense provides general self-management information and does not replace advice from your doctor or nurse. Please speak to a health professional about any symptoms that worry you.
```

**Graphics** (in this folder):
- App icon 512×512: `icon-512.png`
- Feature graphic 1024×500: `feature-graphic-1024x500.png`
- Phone screenshots: 2 to 8 are needed, 1080×1920 or similar portrait. Take them on your phone with the preview APK installed. Good screens to show: Landing, Dashboard, a Guide part, Daily Tracking, My Progress (with a few days of entries), and Text size on My Profile.

**Categorisation:**
- App category: **Health & Fitness**
- Tags: Health & fitness, Self-care, Habit tracker

## Closed testing track

- Countries: Canada, plus any others your testers are in
- Testers: an email list of at least 12 Google accounts. Share the opt-in link from the track's **Testers** tab.
- Personal developer accounts must keep 12+ testers opted in for 14 days in a row before **Apply for production** unlocks.
