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
- **Native replacements**: browser Geolocation -> `expo-location`; cookies -> SecureStore; `next/image` -> `expo-image`; web map SDK (Ola) -> list for now; Server Components -> plain fetches to the route handlers.

## Screens

Home (news), Pujo (pandals), Places, Near you, Profile (Bearer-authenticated `/api/ashtami-date/me`, sign out).

Not ported yet: Ashtami Date swipe/chat, community stories, the personality quiz, maps.
