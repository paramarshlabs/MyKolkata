# MyKolkata mobile (Expo)

Native client for the Next.js app in `../web`. It talks to the same `/api` route handlers and signs in with the same Supabase project.

## Run

Setup, Supabase redirect URLs, running on a phone, the browser preview and building an APK with EAS are in the [root README](../README.md#mobile).

```bash
cd mobile
cp .env.example .env     # fill in the three public values
npm install
npx expo start
```

## How it fits together

- **Auth**: Google through Supabase (PKCE). The session is stored in the device keychain/keystore with Expo SecureStore (`lib/supabase.ts`), not cookies. Redirect URL to allow in Supabase > Auth > URL Configuration: `mykolkata://auth/callback` (add the Expo Go URL from `Linking.createURL('auth/callback')` for development).
- **Protected routes**: the app sends `Authorization: Bearer <access token>` (`lib/api.ts`). `web/lib/auth.ts` `currentUserId()` verifies that JWT's signature server-side (`getClaims`), exactly as it does for the cookie session, so every existing route handler works unchanged.
- **CORS**: native apps need none. For the Expo web build, set `MOBILE_ALLOWED_ORIGINS` (comma-separated exact origins) on the Next.js server; unset means no cross-origin browser access. No credentials are allowed (`web/lib/cors.ts`).
- **Secrets**: only the Supabase publishable key and the API URL are in the app. The service-role/secret key, `DATABASE_URL` and the like stay on the server.
- **Native replacements**: browser Geolocation -> `expo-location`; cookies -> SecureStore; `next/image` -> `expo-image`; web map SDK (Ola) -> `react-native-maps`; Server Components -> plain fetches to the route handlers. Photos for Ashtami Date are redrawn on the phone with `expo-image-manipulator` (right way up, long edge 1600px, fresh JPEG) before upload, exactly as the web canvas step does.

## Look and feel

The app is the web at phone width (below 768px): same sections, copy, type and colours. Build screens from the kit rather than styling them one by one:

- `lib/theme.ts`: the brand tokens (from `web/styles/brand-tokens.css`); Clear Sans is Regular only, never bold.
- `components/kit/`: `<T>` for all text (it also handles the Bengali switch), buttons, chips, fields, cards, icons (generated from `web/components/brand/icons.tsx`) and the brand motifs.
- `components/shell/`: the page shell, the floating mark / ব / avatar, the bottom tab bar and the footer.

## Screens

All signed-in screens live under `app/(tabs)/`, so the tab bar stays with them as the web's navbar does.

- **Tabs**: Home, Pujo, Explore, Experiences, Community (the web's five sections). Near you sits under Explore; Profile and About the creator are reached from the account menu.
- **Home**: the hero, the news, what the paras are saying and what Kolkata is searching (`GET /api/live`), Instagram, the market and the closing band.
- **Pujo**: the countdown, the calendar, find a pujo, the famous ones, the map and list (`GET /api/pujo/index`), paras by area, routes and the quiz band.
- **Explore**: the live rows by category (`/api/explore/nearby`, `/api/explore/search`) and Near you's map, grid and list views with place details.
- **Experiences** (`app/(tabs)/experience/`): the hub, the full Pujo Personality (scored on the phone from the same model JSON as the web; answers kept in AsyncStorage and mirrored to `user_metadata.pujo` for signed-in users) and the nine archetypes.
- **Find your Ashtami date** (`app/(tabs)/date/`): the 18+ gate, five onboarding steps, the swipe deck, matches and chat.
- **Community**: the 24-hour story wall (read, post, edit and delete your own) and the communities.

The server gained two routes for the app: `GET /api/pujo/index` (the client index the web pujo page renders from) and `GET /api/live` (the live feeds the web's Home reads server-side).

Not ported: the share-card images (the phone shares the link instead), the Guess game (its web page stands on its own) and transport (a "coming soon" page on the web too).
