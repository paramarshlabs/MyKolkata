# Publishing MyKolkata on Google Play

Follows https://docs.expo.dev/deploy/submit-to-app-stores/. The repo side is set up; the steps below need the Play Console.

## Already in the repo

- `mobile/eas.json`: `production` builds an `.aab`; `submit.production` uploads to the internal track as a draft.
- Release workflow: run it with `play: bundle` to get the `.aab`, or `play: submit` to upload it too.
- Package `in.paramarshlabs.mykolkata`, target API 36.
- In-app account deletion (Profile → Delete account) and a web page for it.
- Report and Block on community stories and in Ashtami date.
- Child safety standards, privacy policy and terms pages.

## Steps for you

1. **Developer account.** Register at https://play.google.com/console (one-time fee). Choose an organisation account if Paramarsh Labs can verify as one. A new personal account must run a closed test with 12 testers for 14 days before it can publish to production.
2. **Deploy the web app** so the pages and API routes below are live. `SUPABASE_SECRET_KEY` must be set on Vercel, or account deletion answers 503.
3. **Create the app** in Play Console: name `MyKolkata`, free.
4. **Get the bundle:** run the Release workflow with `play: bundle`, and upload the `.aab` to Testing → Internal testing.
5. **For later uploads from CI:** create a Google service account key ([guide](https://github.com/expo/fyi/blob/main/creating-google-service-account.md)), upload it with `npx eas-cli@28 credentials -p android`, then use `play: submit`.
6. Fill in the store listing and App content below, then promote the release.

## Store listing

- **App name:** MyKolkata
- **Short description:** Pandals, places and stories from Kolkata, in one city guide.
- **Full description:**

  > MyKolkata is a guide to the city. Find pujo pandals and plan your route, discover cafés, food and places near you, read what the city is following, and share a story that stays up for a day.
  >
  > Take the Pujo Personality quiz to find which of nine ways you do Pujo. Adults can also join Find your Ashtami date to find someone to go pandal-hopping with.

- **Category:** Travel & Local
- **Contact email:** paramarshlabs@gmail.com
- **App icon:** `web/public/micon-512.png`
- **Still needed:** a 1024×500 feature graphic and at least two phone screenshots.

## App content

| Item | Answer |
|---|---|
| Privacy policy | https://mykolkata.vercel.app/privacy |
| Account deletion URL | https://mykolkata.vercel.app/delete-account |
| Child safety standards | https://mykolkata.vercel.app/child-safety |
| Child safety contact | paramarshlabs@gmail.com (or a named person's address) |
| Target audience | 18 and over |
| Category declarations | Declare the dating feature and the user-written stories |
| Ads | No |
| App access | Sign-in is required: give reviewers a Google account made for this, without two-step verification |
| Content rating | Answer yes to user-generated content, user interaction and dating |

### Data safety

Check these against the app before you submit; you are the one declaring them.

| Data | Collected | Purpose | Note |
|---|---|---|---|
| Name, email, user ID | Yes | Account management | From Google sign-in |
| Photos | Yes, optional | App functionality | Profile and Ashtami date photos |
| Approximate and precise location | Yes, optional | App functionality | Used for a search, not stored |
| Other user-generated content | Yes, optional | App functionality | Stories, feedback, pin reports |
| In-app messages | Yes, optional | App functionality | Ashtami date chat, deleted after 24 hours |
| Date of birth, gender, who you want to see | Yes, optional | App functionality | Ashtami date. "Who you want to see" can reveal sexual orientation, so declare it |

Data is encrypted in transit, can be deleted by the user, and is not sold or shared for advertising.

## Reviewing reports

There is no admin screen. Reports are rows in the `date_reports` table with status `OPEN` (story reports have reason `story`, with a copy of the story). Check it often while the app is public, remove what breaks the terms, and mark rows `REVIEWED`.
