# AGENTS.md

Instructions for any agent working in this repository.

## The repo

| Path | What it is |
|---|---|
| `web/` | The Next.js app **and the backend**: pages, plus every API route handler in `web/app/api/**` (Prisma + Supabase). Deployed to Vercel at https://mykolkata.vercel.app. See `web/AGENTS.md` for Next.js specifics. |
| `mobile/` | The Expo (React Native) app. A client of the same backend: it calls `web/app/api/**` over HTTP (`mobile/lib/api.ts`) and signs in with the same Supabase project. See `mobile/README.md`. |
| `docs/` | Product and design docs (`docs/DESIGN.md` is the brand spec), `docs/product-design/`, `docs/pictures/`. |
| `db/` | Data files. |

## The rule: one feature, both clients

`web/` and `mobile/` are two clients of one backend, and they ship as one product. **When the user asks for a feature or change in either one, build it in both** — unless the user explicitly scopes it ("web only", "just the app", "don't touch mobile", …). If you're unsure whether something is scoped, it isn't: do both.

This covers new screens and sections, changes to existing ones, copy, design and layout tweaks, behaviour and logic, and Bengali translations.

It does not cover work that only exists on one side by nature: server-only code (cron jobs, ingestion, migrations, SEO/metadata, OG images), Next.js config, or native build config (EAS, `app.json`, Android/iOS settings). Even then, check whether the other client needs to follow — e.g. a new database field the app should display.

### How to keep them in step

- **The app mirrors the web at phone width.** The mobile UI is the web's layout below 768px (the `@media (max-width: 767px)` rules), not a separate design. Port from the web's components and CSS; compare at 390×844.
- **Data goes through the API.** Mobile can't read Prisma or server components. If a web feature reads data server-side, add or extend a route under `web/app/api/` and have both use the same source of truth. Keep personal routes behind the verified session (`web/lib/auth.ts`); the app sends a Bearer token.
- **Use the mobile kit**, don't restyle per screen: `mobile/lib/theme.ts` (brand tokens from `web/styles/brand-tokens.css`), `mobile/components/kit/*` (`<T>` for all text, buttons, chips, cards, icons, motifs), `mobile/components/shell/*` (page shell, floating header, tab bar). Clear Sans is Regular only — never bold.
- **Shared logic and data are copies — change both.**
  - Bengali dictionary: `web/lib/i18n/bn.ts` → `mobile/lib/i18n/bn.ts` (copied verbatim).
  - Pujo Personality engine and content: `web/lib/pujo-personality/**` ↔ `mobile/lib/personality/**` (both derived from `docs/product-design/pujo-personality`).
  - Icons: `mobile/components/kit/Icon.tsx` is generated from `web/components/brand/icons.tsx` — regenerate, don't hand-edit.
  - Navigation: the five sections in `web/components/layout/Navbar.tsx` match `mobile/components/shell/TabBar.tsx`.
- **When a platform can't do it the same way** (a browser-only API, a missing native library), build the closest equivalent and say so. Don't silently drop it, and don't add a native dependency without asking.
- **Deploy order matters.** The app talks to the deployed web API, so a new or changed endpoint must be live on Vercel before an app build can use it. Keep API changes backward compatible with app builds already on phones.

### When you report back

Say what changed in `web/`, what changed in `mobile/`, and anything that differs between them and why. If you only touched one side, say why the other didn't need it.

## Other house rules

- Write tests when implementing a feature (`web/tests/*.test.mjs`, run with `npm test` in `web/`).
- Don't write `.env.example`.
- See also `.agents/rules.md`.
