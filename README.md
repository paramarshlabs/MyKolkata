# MyKolkata

MyKolkata is a production-ready application for exploring Kolkata, sponsored by <img src="web/public/anakin.png" alt="Anakin" height="20" align="absmiddle" />.

<img width="1920" height="1080" alt="Coordination of agents" src="https://github.com/user-attachments/assets/1774a71c-ffcc-4927-a2dd-af6308bde718" />

### Download mobile app [here.](https://expo.dev/accounts/paramarsh/projects/my-kolkata/builds/63391f61-6cf2-4606-acff-14798ae43a9e)

### Download web mobile app [here.](https://mykolkata.life)

## What's in the repo


| Path                 | What it is                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`web/`](web/)       | The Next.js web app **and the backend**: every API route lives in `web/app/api/`. Deployed to Vercel at [https://mykolkata.vercel.app](https://mykolkata.vercel.app).                                    |
| [`mobile/`](mobile/) | The Expo (React Native) app for Android and iOS. It's a client of the same backend: it calls the web's `/api` routes and signs in with the same Supabase project. Its UI mirrors the web at phone width. |
| [`docs/`](docs/)     | Product and design docs — [`docs/DESIGN.md`](docs/DESIGN.md) is the brand spec.                                                                                                                          |
| [`db/`](db/)         | Data files.                                                                                                                                                                                              |


Features are built for both clients unless stated otherwise — see [`AGENTS.md`](AGENTS.md).

## Web

### Setup

```bash
cd web
npm install          # also generates the Prisma client
```

Put your `.env.local` in `web/` (database, Supabase and API keys), then set up the database and start the dev server:

```bash
npm run db:push      # push the Prisma schema to the database
npm run db:seed      # seed the catalogue tables
npm run dev          # http://localhost:3000
```

For a production build:

```bash
npm run build
npm start
```

### Scripts

Run these from `web/`:


| Command                | Description                                              |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Start the development server                             |
| `npm run build`        | Generate the Prisma client and create a production build |
| `npm start`            | Serve the production build                               |
| `npm test`             | Run the test suite (`web/tests/*.test.mjs`)              |
| `npm run lint`         | Lint with ESLint                                         |
| `npm run db:push`      | Push the Prisma schema to the database                   |
| `npm run db:seed`      | Seed the catalogue tables                                |
| `npm run live:refresh` | Refresh the live feeds behind Home                       |
| `npm run pujo:check`   | Check the pujo data                                      |


## Mobile

### Prerequisites

- Node.js 20+
- [Expo Go](https://expo.dev/go) on your Android phone or iPhone, on the same Wi-Fi as your computer — or an Android emulator
- An [Expo](https://expo.dev) account, only for building installable APKs

### Setup

```bash
cd mobile
cp .env.example .env
npm install
```

Fill in `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=https://mykolkata.vercel.app
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your publishable key>
```

- `EXPO_PUBLIC_API_URL` is the web app's base URL, **without** `/api` (the app adds it). Use the deployed URL, or your own web dev server (below).
- Only public values go here: everything prefixed `EXPO_PUBLIC_` is shipped inside the app. Never put the Supabase secret/service-role key or `DATABASE_URL` in it.

### Run it on your phone

```bash
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). After changing `.env`, restart with `npx expo start -c`.

**Against your local web server:** start the web app so the phone can reach it, and point the app at your computer's LAN IP (`ipconfig` / `ifconfig`):

```bash
cd web
npx next dev -H 0.0.0.0        # allow Node through the firewall if asked
```

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3000
```

On an Android emulator, use `http://10.0.2.2:3000` instead. (In PowerShell, call `npx next dev -H 0.0.0.0` directly — `npm run dev -- -H 0.0.0.0` loses the `--`.)

### Build an installable APK (EAS)

APKs are built in the cloud with [EAS](https://docs.expo.dev/build/introduction/), so no Java or Android SDK is needed:

```bash
cd mobile
npx eas-cli login
npx eas-cli build -p android --profile preview
```

When it finishes, open the build link on your phone to download and install the APK, or install it over USB with `adb install -r <file>.apk`.

- EAS doesn't upload `mobile/.env` (it's gitignored): the build's public values live in [`mobile/eas.json`](mobile/eas.json) under `build.preview.env`. The APK talks to the deployed web API, so deploy any API change to Vercel before building.
- **Maps on Android** need a Google Maps API key in `app.json` (`android.config.googleMaps.apiKey`). Without one, the map views are hidden and the screens show their lists.

### Browser preview

The app also runs in a browser at phone size, handy for comparing screens with the web:

```bash
# web/: allow the preview's origin
MOBILE_ALLOWED_ORIGINS=http://localhost:8081 npx next dev
# mobile/: point at it; skip the sign-in wall (dev builds only)
EXPO_PUBLIC_API_URL=http://localhost:3000 EXPO_PUBLIC_PREVIEW_NO_AUTH=1 npx expo start --web
```

Native maps show as a placeholder there, and personal routes answer 401 without a sign-in.

More on how the app is put together: [`mobile/README.md`](mobile/README.md).

## License

**Proprietary — All Rights Reserved**

The source code in this repository is publicly viewable but is **not open source**.

You may inspect the code for personal/reference purposes, but you may not copy,
modify, redistribute, sublicense, publish, or create derivative works from it
without explicit written permission from the copyright holder.

See [LICENSE](LICENSE) for the full terms.

© 2026 Rajarshi Datta. All rights reserved.
