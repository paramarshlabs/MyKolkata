# MyKolkata mobile (Expo)

Native client for the Next.js app in `../frontend`. It talks to the same `/api` route handlers and signs in with the same Supabase project.

## Run

```bash
cd mobile
cp .env.example .env     # fill in the three public values
npm install
npx expo start
```

`EXPO_PUBLIC_API_URL` must be reachable from the phone (your deployed URL, or your LAN IP for `next dev`).

## How it fits together

- **Auth**: Google through Supabase (PKCE). The session is stored in the device keychain/keystore with Expo SecureStore (`lib/supabase.ts`), not cookies. Redirect URL to allow in Supabase > Auth > URL Configuration: `mykolkata://auth/callback` (add the Expo Go URL from `Linking.createURL('auth/callback')` for development).
- **Protected routes**: the app sends `Authorization: Bearer <access token>` (`lib/api.ts`). `frontend/lib/auth.ts` `currentUserId()` verifies that JWT's signature server-side (`getClaims`), exactly as it does for the cookie session, so every existing route handler works unchanged.
- **CORS**: native apps need none. For the Expo web build, set `MOBILE_ALLOWED_ORIGINS` (comma-separated exact origins) on the Next.js server; unset means no cross-origin browser access. No credentials are allowed (`frontend/lib/cors.ts`).
- **Secrets**: only the Supabase publishable key and the API URL are in the app. The service-role/secret key, `DATABASE_URL` and the like stay on the server.
- **Native replacements**: browser Geolocation -> `expo-location`; cookies -> SecureStore; `next/image` -> `expo-image`; web map SDK (Ola) -> `react-native-maps`; Server Components -> plain fetches to the route handlers. Photos for Ashtami Date are redrawn on the phone with `expo-image-manipulator` (right way up, long edge 1600px, fresh JPEG) before upload, exactly as the web canvas step does.

## Screens

- **Tabs**: Home (news), Pujo (every pujo on a native map from `GET /api/pujo/index`, searchable, plus the catalogue list), Places, Near you (native map + nearby list from `/api/explore/nearby`), Community (the 24-hour story wall — read, post, edit and delete your own — plus the communities list), Profile.
- **Experiences** (`app/experience/`): the hub, the full Pujo Personality (thirteen questions, rapid round, tie-breaker, reveal, DNA, recommendations, prefs, feedback, share links and friend compare, scored on the phone from the same model JSON as the web; answers kept in AsyncStorage and mirrored to `user_metadata.pujo` for signed-in users), and the nine archetypes.
- **Find your Ashtami date** (`app/date/`): the 18+ gate, the five onboarding steps (photos via the device library, stripped and resized on the phone), the swipe deck (like / pass / the one-a-day shiuli, match moment), matches, and chat (polling every 5s, extension, unmatch, block, report).

The server gained one route for the maps: `GET /api/pujo/index` (`frontend/app/api/pujo/index/route.ts`), the same client index the web pujo page renders from.

Not ported: the web's share-card images (SVG/OG artwork) — the phone shares the link with the card token instead; the Guess game (its web page stands on its own, links open in the browser); transport (a "coming soon" page on web too).
