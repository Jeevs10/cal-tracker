# Setup

One-time steps to get this running against a real Supabase project and deployed on Vercel.
Local dev uses Node 22 (`.nvmrc`) — run `nvm use` first if you have multiple Node versions installed.

## 1. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Project Settings → API: copy the **Project URL**, **anon public key**, and **service_role key**.
3. Project Settings → Database → Connection string → **Transaction pooler** (port 6543): copy that URL.
4. Authentication → Sign In / Providers → Email: **turn off "Allow new users to sign up"**. This app has exactly one user, created via script, not the sign-up page.

Copy `.env.local.example` to `.env.local` and fill in the four Supabase values plus `DATABASE_URL` from the steps above.

## 2. Create the database schema

```bash
npm run db:push
```

Then open the Supabase SQL editor and run `lib/db/rls.sql` — it enables Row Level Security on every table and creates the private `food-photos` storage bucket with per-user access policies. (`db:push` only creates tables; it doesn't run this file.)

## 3. Create your login

Set `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` in `.env.local`, then:

```bash
npm run seed:user
```

This uses the service-role key to create the single account directly (no public sign-up flow exists). Log in with the same email/password at `/login`.

## 4. Seed achievement definitions

```bash
npm run seed:achievements
```

Safe to re-run — it upserts by id, so re-running after editing `scripts/seed-achievements.ts` updates existing rows instead of duplicating them.

## 5. Food-photo estimates: real API key, or free local testing

Two backends, swappable via `ESTIMATION_BACKEND` in `.env.local` — no other code changes needed either way.

**`ESTIMATION_BACKEND=api` (production)** — set `ANTHROPIC_API_KEY` in `.env.local`. `ANTHROPIC_MODEL` defaults to `claude-opus-5` if unset — override it if you want a different model (e.g. `claude-sonnet-5` for lower cost). This is metered, pay-per-token billing separate from any Claude.ai subscription — realistically a fraction of a cent per photo.

**`ESTIMATION_BACKEND=listener` (local dev/testing only)** — routes estimates through the Claude Code CLI on your machine instead, billed against your Claude Code login (Pro/Max plan usage) rather than a metered key. Requires:
- The `claude` CLI installed and logged in (`claude auth status` should show `"loggedIn": true`).
- `npm run listener` running in a second terminal alongside `npm run dev`.
- A machine that stays on — this can't run on Vercel; it's a local polling process (see `scripts/estimate-listener.ts`).

The `/log/food` flow becomes async in this mode (upload → poll → estimate appears, usually within ~10s) instead of near-instant. Good for refining the prompt/schema for free before switching to `api` for real mobile use.

## 6. Run locally

```bash
npm install
npm run dev
```

## 7. Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add every variable from `.env.local` to the Vercel project's Environment Variables (all of them — `NEXT_PUBLIC_*` ones are needed at build time too).
3. Deploy. `SEED_USER_EMAIL`/`SEED_USER_PASSWORD` aren't needed on Vercel — they're only read by the one-off `seed:user` script you already ran locally.

## Notes

- Node 22+ is required (`@supabase/storage-js` declares it as a minimum). `.nvmrc` pins this.
- The Drizzle connection talks to Postgres directly, not through Supabase's PostgREST layer, so RLS's `auth.uid()` isn't populated on that connection — every server-side query filters by the authenticated user's id explicitly (see `lib/auth.ts`). RLS from `rls.sql` still applies as defense-in-depth on top of that.
- `npm run db:studio` opens Drizzle Studio against your database if you want to inspect data directly.
