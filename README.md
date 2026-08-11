# Planner — Calendar, Tasks & Budget

A calendar-first planner: every day is a workspace for schedules, checklists,
notes, activities, and per-activity budgets. Built with Next.js 15, Prisma,
Postgres, Auth.js, and shadcn/ui.

## Status

- [x] Phase 1 — Project setup
- [x] Phase 2 — Database
- [x] Phase 3 — Authentication
- [x] Phase 4 — Calendar
- [x] Phase 5 — Daily Planner
- [x] Phase 6 — Budget Planner
- [x] Phase 7 — Dashboard
- [x] **Phase 8 — Polish** (this delivery)
- [ ] Phase 3 — Authentication (Auth.js, Google + email)
- [ ] Phase 4 — Calendar (month/week/day/agenda views)
- [ ] Phase 5 — Daily planner (schedule, checklist, notes)
- [ ] Phase 6 — Budget planner (activities, categories, expenses, charts)
- [ ] Phase 7 — Dashboard
- [ ] Phase 8 — Polish (empty states, undo, keyboard nav, PWA)

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Prisma ·
PostgreSQL (Supabase/Neon) · Auth.js v5 · React Hook Form + Zod ·
TanStack Query · Framer Motion · Recharts · dnd-kit

## Folder structure

```
src/
  app/            # routes (App Router) — pages, layouts, route handlers
  components/
    ui/           # shadcn primitives (button, dialog, etc.)
    calendar/      planner/      budget/      dashboard/      shared/
  features/        # feature modules: co-located logic per domain
    calendar/  planner/  budget/  auth/
  hooks/          # shared React hooks
  services/       # data-access layer (Prisma queries, external APIs)
  lib/            # cross-cutting singletons (prisma client, auth config, cn())
  types/          # shared TypeScript types
  utils/          # pure helper functions
prisma/
  schema.prisma   # added in Phase 2
docs/
  design-plan.md  # visual direction and rationale
```

`components/` holds presentation; `features/` holds the domain logic
(hooks, server actions, validation) that a page composes together. This
keeps files small and keeps a budget calculation testable without a
React tree around it.

## Database (Phase 2)

Schema is in `prisma/schema.prisma` — 16 models covering auth (Auth.js
adapter tables), the calendar (`PlannerDay`, `ScheduleBlock`, `Activity`),
budgeting (`Budget` 1:1 per `Activity`, `BudgetCategory`, `Expense`,
`Participant`), and planner content (`Task`, `Note`, `Reminder`,
`Attachment`, `RecurringRule`). Nothing is stored as loose JSON — every
relationship is a real foreign key. Budget totals (expected/actual/remaining)
are intentionally **not** columns; they're computed from categories +
expenses in Phase 6's services layer so they can never drift out of sync.

**1. Create a Postgres database** — pick one:
- [Supabase](https://supabase.com): New project → Project Settings →
  Database → copy the **Connection string** (URI, "Transaction" mode for
  `DATABASE_URL`, "Session"/direct for `DIRECT_URL`).
- [Neon](https://neon.tech): New project → copy the **pooled** connection
  string for `DATABASE_URL` and the **direct** one for `DIRECT_URL`.

**2. Add both to `.env`** (see `.env.example` for the exact variable names).

**3. Push the schema to your database:**
```bash
npm run db:push
```
This creates all the tables. (Later, once the schema is stable, switch to
`npm run db:migrate` to get versioned migration files instead.)

**4. Seed demo data** (a demo user + one fully populated day, so there's
something real to look at once the UI lands in later phases):
```bash
npm run db:seed
```
Demo login (once Phase 3 auth exists): `demo@planner.app` / `password123`.

**5. Browse the data directly:**
```bash
npm run db:studio
```
Opens Prisma Studio at http://localhost:5555 — a spreadsheet-like view of
every table. Useful to confirm the seed worked even before there's a UI.

## Authentication (Phase 3)

Auth.js v5 with the Prisma adapter, two ways to sign in: Google OAuth and
email+password (credentials). Every route is protected by default via
`middleware.ts` except `/login`, `/register`, `/forgot-password`,
`/reset-password`, and the `/api/auth/*` routes themselves.

**1. Generate `AUTH_SECRET`:**
```bash
openssl rand -base64 33
```
(No `openssl` on Windows? Use `node -e "console.log(require('crypto').randomBytes(33).toString('base64'))"` instead.)
Paste the output into `.env` as `AUTH_SECRET`.

**2. Set up Google OAuth:**
- [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials → **Create Credentials → OAuth client ID** → Application type: **Web application**.
- Authorized redirect URI: `http://localhost:3000/api/auth/callback/google` (add your production URL's equivalent later).
- Copy the Client ID and Client Secret into `.env` as `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.

**3. (Optional for now) Set up Resend for password-reset emails:**
- [resend.com](https://resend.com) → API Keys → create one → paste into `.env` as `RESEND_API_KEY`.
- Without a key set, reset links are just printed to your terminal instead of emailed — fine for local testing, not for production.

**4. Push the new database changes** (this phase added a `PasswordResetToken` table):
```bash
npm run db:push
```

**5. Try it:**
```bash
npm run dev
```
Visit http://localhost:3000 — you'll be redirected to `/login`. Either:
- Register a new account at `/register`, or
- Sign in with the seeded demo account: `demo@planner.app` / `password123`
  (works immediately — no need to register it, Phase 2's seed already created it with a hashed password).

A successful sign-in lands on `/dashboard`, a protected placeholder that
shows your name/email came through the session correctly. Try opening
`/dashboard` in an incognito window — you should get bounced to `/login`.

## Calendar (Phase 4)

Visit `/calendar` (linked from the header nav once you're signed in).

- **Month / Week / Day / Agenda** views, switchable via the tabs in the toolbar.
- **Month view** shows a "commitment ring" on each day — a small dual-tone ring: the cobalt arc is how much of the day is scheduled, the gold arc is budget used vs. allocated for that day's activities. This is the app's signature visual element (see `docs/design-plan.md`).
- **Drag and drop**: drag a schedule block or activity chip from one day to another in month view to reschedule it.
- **Quick add**: hover a day cell (or use the "Quick add" button in day/week view) to add a schedule block or activity without leaving the calendar. Schedule blocks can repeat weekly on chosen days — this materializes real rows per occurrence (see the `RecurringRule` comment in `schema.prisma`), so each occurrence can later be edited independently.
- **Search**: press `/` or click the search box to find any activity, schedule block, or task by title, with results linking straight to that day.
- **Filter**: filter agenda view by activity status (Planning/Confirmed/Completed/Cancelled).
- **Keyboard shortcuts**: `←`/`→` change period, `T` jumps to today, `/` focuses search.
- Clicking any day opens `/day/[date]` — a read-only preview of that day's schedule, activities, and checklist. Full editing (notes, checklist management, the budget breakdown) is Phases 5–6.

## Daily Planner (Phase 5)

Click any day (from the calendar or `/day/yyyy-MM-dd` directly) for the full editing view:

- **Schedule** — drag the grip handle to reorder time blocks; delete with the trash icon; add more via the "Add block" quick-add.
- **Checklist** — add tasks, check them off, drag to reorder, click the priority pill to cycle None → Low → Med → High, delete with the trash icon. (Scoped to day-level tasks for now — per-activity checklists arrive alongside the budget UI in Phase 6.)
- **Notes** — rich text (bold, italic, bullet list, links) via Tiptap, autosaves 800ms after you stop typing, with a "Saving…" / "Saved" indicator.
- **Activities** — read-only preview for now (title, status, budget spent/allocated at a glance); full activity editing and the budget breakdown (categories, expenses, charts) is Phase 6.

All of it writes through real API routes (`/api/tasks`, `/api/schedule/*`, `/api/notes`) backed by the services in `src/services/`, with optimistic UI updates so drag/check/delete feel instant while the request finishes in the background.

## Budget Planner (Phase 6)

Click into any activity (from a day page) to reach `/activity/[id]` — the feature your brief called out as most important.

- **Activity details** — title, description, location, start/end time, status (Planning/Confirmed/Completed/Cancelled), and a color label all edit inline and save on blur.
- **Participants** — add/remove people involved, for future expense-splitting.
- **Unlimited categories** — add as many budget categories as you want, each with an allocated amount and its own progress bar (turns red if that category alone is over its allocation).
- **Expenses** — every field from the brief: name, amount, category, paid by, notes, date, status (Planned/Paid), and an optional receipt URL. Click an expense's status pill to toggle Planned ↔ Paid.
- **Calculated automatically, never stored** (see the `Budget` model comment in `schema.prisma`): Expected Total, Actual Spending (paid only), Remaining Budget, Difference, usage %, and an over-budget banner — all derived live from categories + expenses so they can't drift out of sync.
- **Pie chart** of spend by category (Recharts), plus a progress bar per category and for the budget overall.

One scoping note: expenses currently support add/delete/status-toggle; editing the other fields (amount, category, etc.) after creation isn't wired up yet — flag it if you want that next.

## Dashboard (Phase 7)

`/dashboard` (also the redirect target after login) — the homepage, pulling together everything from Phases 4–6:

- **Monthly calendar** — a compact read-only version of the month grid with the same commitment ring per day; click a day to open it, or "Full calendar" for the drag/quick-add version at `/calendar`.
- **Upcoming tasks** — incomplete checklist items across the next 14 days, sorted by priority then date.
- **Today's schedule** — every schedule block and timed activity for today, in order.
- **Upcoming events** — Planning/Confirmed activities in the next 14 days.
- **Budget — [this month]** — total spent vs. allocated across every activity whose day falls in the current calendar month, with a usage bar (mirrors the per-activity summary from Phase 6, just rolled up).
- **Recent expenses** — the 6 most recent expenses across every activity, with their Planned/Paid status.

One honest limitation: the budget card assumes a single currency (₱) when summing across activities, since the schema allows a currency per budget but the seed data and UI so far only ever use PHP — if you start using multiple currencies, this total would need to change to group by currency instead of summing blindly.

## Polish (Phase 8)

- **Undo delete** — deleting a task, schedule block, budget category, or expense removes it instantly but doesn't actually hit the server for 5 seconds; a toast with an **Undo** button appears, and clicking it cancels the pending delete and restores the item exactly where it was. If you don't click Undo, the delete goes through silently once the window closes.
- **Loading skeletons** — the calendar, dashboard, day, and activity pages all show a skeleton matching their real layout while data loads, instead of a blank screen or spinner.
- **Quick add via keyboard** — the `N` shortcut (mentioned back in Phase 4 but never actually wired up) now opens quick-add from anywhere on the calendar page.
- **404 and error pages** — visiting a day or activity that doesn't exist (or belongs to someone else) shows a proper "Nothing here" page instead of a crash; any unexpected server error shows a "Something went wrong" screen with a Try again button instead of a blank page.

What's still open for a future pass, in rough priority order: editing an expense's fields after creation (currently add/delete/status-toggle only, per the note in Phase 6), a proper file-upload flow for receipts (currently a paste-a-URL field), and multi-currency budget rollups on the dashboard (currently assumes ₱ throughout).

## Post-launch fixes (after deploying to Vercel)

**Timezone bug fix.** Locally, your browser and your dev server run in the same timezone, so date math worked even though it was quietly relying on that. Once deployed, Vercel's servers run in UTC while you're in UTC+8 — so anything that inferred "which calendar day" from a timestamp instead of an explicit date could land on the wrong day (this is what caused items to shift back a day after adding them). Every place that crosses the client/server boundary with a calendar date now sends a plain `"yyyy-MM-dd"` string instead of a full timestamp, parsed with a timezone-independent helper (`parseDateOnly` in `src/utils/date.ts`) rather than derived from the server's notion of "local time." One known remaining edge case: the dashboard's "today" is still computed from the server's clock, so in the roughly 8-hour window where UTC and Philippine time disagree on the calendar date (midnight–8am PH time), the dashboard could show yesterday's schedule until you refresh past that window. Fixing this fully would mean storing a timezone per user — flag it if you want that built out.

**Monthly budget.** New — set a flat spending cap for the month (e.g. ₱10,000) from the dashboard's budget card. It tracks your total spending across every activity against that one number, independent of how you've broken it down into per-activity budgets. This required a schema change (`MonthlyBudget` model) — **run `npm run db:push` before this will work.**

**Simplified quick-add.** The "Schedule block vs Activity" choice — which was really just internal database jargon leaking into the UI — is gone. Quick-add is now one form: title, time, and a "Track a budget for this" toggle. Same two models under the hood, but you never have to know that.

**"Difference" removed** from the per-activity budget panel, per your note that it wasn't useful — it now shows Expected Total, Actual Spending, and Remaining Budget only.

## New: Wants/Needs budgeting, income, and savings goals

**⚠️ Schema change — run `npm run db:push` before this will work**, and be aware your existing monthly budget cap (the flat ₱10,000-style number from before) won't carry over — it's replaced by the split Wants/Needs caps below, so you'll re-enter it as two numbers instead of one.

- **Every budget category is now tagged Want or Need** — set it when creating a category, or click the pill on an existing one to toggle it. This is what all the Wants/Needs totals below are built from.
- **Monthly budget is now two caps, not one** — set a ₱ limit for Necessities and a separate one for Wants on the dashboard (either can be left blank). Spending is tracked against each independently, with its own progress bar and over-budget warning.
- **Planned Expenses page** (`/planned-expenses`, linked from the dashboard) — every expense you've logged as Planned but not yet Paid, across every activity, totaled by Wants vs. Needs.
- **Income** — log money coming in (allowance, salary, whatever) from the dashboard's Income card. Just a running list with a monthly total for now; it doesn't net against spending yet.
- **Savings goals ("ipon goals")** — set a target amount and optional target date, then log contributions (or withdrawals, using a negative amount) against it. Progress bar fills in as you go; hits "Goal reached 🎉" once you're there.
- **Quick-add simplified further, budget summary decluttered** — the Schedule-vs-Activity toggle is gone in favor of one "Track a budget for this" switch, and the per-activity budget panel no longer shows "Difference" (just Expected/Actual/Remaining).

## Mobile responsiveness fixes

No schema changes this time — safe to redeploy without touching the database.

- **Real bug, not just styling:** a lot of buttons (delete icons, drag handles, quick-add) were built with `opacity-0 group-hover:opacity-100` — visible on mouse-hover, invisible until then. Hover doesn't exist on a touchscreen, so on your iPhone those controls were just... gone. Fixed everywhere: visible by default on narrow/touch screens, hover-reveal only kicks in on screens wide enough that a mouse is likely.
- **Month view calendar** was genuinely broken at phone widths — 7 columns of text-filled cells has no way to stay legible under ~400px. It now switches to small colored dots per day on mobile (same pattern Apple/Google Calendar use), full detail chips return once there's room (tablet width and up). Tap any day to see the full list either way.
- **Drag-to-reorder** (schedule blocks, checklist items) now has explicit `touch-action: none` on the drag handles — without it, iOS Safari fights your drag gesture with its own scroll gesture and dragging feels broken/unresponsive on touch.
- **Header and calendar toolbar** rebuilt for narrow screens — email address and "Sign out" label hide on mobile (icon-only), and the toolbar's 6+ controls (search, filter, view tabs, quick-add) reflow into stacked rows instead of overlapping/overflowing.
- **Visual depth pass** — dashboard and budget cards now have a subtle shadow instead of a flat border, which was contributing to the "vanilla" feel.

One thing I didn't build in this pass: moving an activity/schedule block to a different day via drag only works on desktop now (month view is dot-only on mobile, nothing to drag). On mobile you'd currently delete and re-add on the new day instead. Flag it if you want a proper "move to date" picker added — that's a real feature, not a quick fix.

## Cash flow: deductions, auto-linking, and month filtering

**⚠️ Schema change — run `npm run db:push` before this will work.**

- **Income entries can now be Income or Deduction**, each with a purpose ("Sent to family," "Groceries," "Allowance"). The Income card shows all three: total in, total deducted, and net.
- **Paying an expense auto-deducts from your income** — when you flip an expense's status pill to Paid, a matching deduction is logged automatically (marked with a ✨ so you can tell it apart from manual entries), *if* it looks like you paid it: either no payer was listed, or the payer name matches your account name. If someone else is listed as `paidByName`, your income is left alone.
- **Savings contributions do the same** — depositing into a goal auto-deducts from income (money left what's available to spend); withdrawing auto-credits it back as income.
- One honest tradeoff: these auto-entries aren't linked back to their source by a foreign key (kept the schema change smaller). Deleting the original expense or contribution later won't remove the auto-generated entry — say so if that drift ends up mattering and I'll wire up the proper link.
- **Planned Expenses page now filters by month** — prev/next arrows, or toggle to "All time."

## Visibility & mobile polish pass

No schema changes needed for this part.

- Base font size bumped app-wide (17px root instead of 16px — scales every text size up automatically) and body line-height increased for easier reading.
- Muted/secondary text darkened for real contrast instead of borderline-legible light gray (this was likely the biggest single contributor to feeling hard to read, especially outdoors on a phone screen).
- Every card section header (`Categories`, `Expenses`, `Schedule`, etc.) went from small washed-out gray to a proper semibold heading with real contrast — establishes visual hierarchy that was mostly flat before.
- Cards got shadows in the prior update; this pass makes sure new cards (Income, Planned Expenses) match.

## Planned Expenses "Paid" button + larger calendar

No schema changes — safe to redeploy without touching the database.

- **Planned Expenses page now has a "Paid" button on every row.** Click it and the item disappears from that list immediately (it's no longer planned), the totals update, and — same as marking paid anywhere else — it triggers the income auto-deduction if it looks like you paid it, and invalidates the activity's budget summary and the calendar's data so both show the change the next time you visit them.
- **Calendar month view is noticeably bigger on larger screens** (`lg:` breakpoint, roughly laptop-width and up) — taller cells, bigger day numbers, a bigger commitment ring, and up to 4 visible items per day instead of 3. Phone view is unchanged (still dot-only, which is the right call at that width); tablet is unchanged too. This only affects genuinely spacious screens where the old sizing was leaving room on the table.

## Local installation

Requires Node.js 20+.

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables and fill them in
cp .env.example .env
# DATABASE_URL / DIRECT_URL come from Supabase or Neon (Phase 2)
# AUTH_SECRET: generate with `openssl rand -base64 33`
# AUTH_GOOGLE_ID / SECRET: from Google Cloud Console OAuth client (Phase 3)

# 3. Run the dev server
npm run dev
```

Open http://localhost:3000 — Phase 1 renders a placeholder confirming the
scaffold builds; no database or auth calls happen yet.

## Deployment (Vercel)

**One important architectural note first:** `middleware.ts` and `src/auth.config.ts` are deliberately split from `src/lib/auth.ts`. Middleware runs on Vercel's **Edge runtime**, which can't load the Prisma adapter (Prisma's engine needs Node.js APIs the Edge runtime doesn't have). `auth.config.ts` holds only the route-protection logic and has zero Prisma imports, so it's safe on the Edge; `lib/auth.ts` holds the full config (Google, credentials, Prisma adapter) and only ever runs in Node contexts (route handlers, server components). If you ever add new logic to auth, make sure anything Prisma-dependent goes in `lib/auth.ts`, not `auth.config.ts`.

### Steps

1. **Push this repo to GitHub** (see the git commands below if you haven't already).
2. **Import it in Vercel** — [vercel.com/new](https://vercel.com/new), select the repo. Framework preset should auto-detect as Next.js; leave build settings as default (`next build`, `npm install`).
3. **Add environment variables** — Project Settings → Environment Variables. Add every variable from your local `.env`:
   - `DATABASE_URL`, `DIRECT_URL` — same Supabase/Neon values you're already using, unless you want a separate production database (see note below).
   - `AUTH_SECRET` — generate a **fresh** one for production (`openssl rand -base64 33`), don't reuse your local dev secret.
   - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` — same values as local, but see step 4 below for a required Google Console change.
   - `EMAIL_FROM`, `RESEND_API_KEY` — add a real Resend key now if you want password-reset emails to actually send in production (locally they just print to your terminal).
   - `NEXT_PUBLIC_APP_URL` — set to your Vercel URL once you know it (e.g. `https://your-app.vercel.app`); it's used to build the link inside password-reset emails.
4. **Add the production redirect URI to Google Cloud Console** — Credentials → your OAuth client → Authorized redirect URIs → add `https://your-app.vercel.app/api/auth/callback/google` (alongside the existing `localhost:3000` one — you don't need to remove that).
5. **Deploy.** Vercel builds and gives you a URL.
6. **Go back and fill in `NEXT_PUBLIC_APP_URL`** with that real URL (if you didn't already know it in step 3), then redeploy so it takes effect.
7. **Verify the database is in sync** — if you're pointing at the same Supabase project you've been developing against, it already has the schema (you ran `db:push` locally). If you set up a *separate* production database, run `npm run db:push` once from your machine with `.env` pointed at the new production `DATABASE_URL`/`DIRECT_URL` before your first real visit.

### Using a separate production database (optional, but recommended once this is more than a personal project)

Create a second Supabase (or Neon) project, use its connection strings for the Vercel environment variables instead of your dev ones, and run `npm run db:push` against it once. This keeps your local testing from ever touching real data once you actually start using the app day-to-day.

### If the build fails with a Prisma engine error

Vercel builds on a different OS than your local machine, and very rarely a project needs an explicit binary target. If you hit an error mentioning "Query Engine" or "libssl" during the Vercel build, add this to `prisma/schema.prisma`'s `generator client` block and redeploy:
```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "rhel-openssl-3.0.x"]
}
```
This isn't needed by default on current Vercel — only mentioned here so you're not stuck if it comes up.

## Design

See [`docs/design-plan.md`](./docs/design-plan.md) for the color, type, and
layout rationale — short version: cobalt marks *time*, gold marks *money*,
and a small dual-tone "commitment ring" is the app's one signature motif.
