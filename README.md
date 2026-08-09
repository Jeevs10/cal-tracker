# Calorie Tracker

Personal, single-user calorie and health tracker. Photograph food and Claude estimates
calories/macros/serving size for you to review and save; also tracks weight, water,
exercise, goals, and streak-based achievements. Mobile-first, installable as a PWA.

Stack: Next.js (App Router) + TypeScript, Supabase (Postgres + Storage + Auth), Drizzle
ORM, Tailwind CSS, Anthropic API.

See [SETUP.md](./SETUP.md) for one-time setup (Supabase project, schema, seeding, deploy).

**Starting a new session? Read [PROJECT_STATE.md](./PROJECT_STATE.md) first** — it has
the live deployment URLs/accounts, the listener architecture you need to know about,
and what's mid-flight vs. done.

```bash
npm install
npm run dev
```
