@AGENTS.md

# Wardwell — project instructions for Claude

## Mission

Wardwell is a portfolio-quality, real-working two-sided marketplace connecting families with caregivers (childcare, eldercare, family care). Its differentiator is a transparent, continuous, plain-language trust layer — tiered verification badges that explain what they cover, a visible "continuously monitored since [date]" indicator, and structured reference checks — instead of the industry-standard one-time badge. See [README.md](./README.md) for the full problem statement and feature list.

## The core invariant

**Never use live vendor credentials or process real user PII outside of sandbox/test mode without explicit human sign-off that legal review has happened.**

This is the one rule that overrides convenience, momentum, and "just to test it once." It applies to every vendor integration in this project: Checkr, Stripe (Identity and Connect), Clerk, and anything added later.

- All background checks run against Checkr's **staging** environment.
- All identity verification runs in Stripe Identity **test mode**.
- All payments run through Stripe Connect **test mode**.
- All seed/demo data is fabricated — never a real person's name, SSN, address, or document.
- If a task would require a live/production vendor key, or real PII, to proceed: **stop and ask a human.** Do not substitute a "just this once" workaround, a hardcoded live key, or a mock that silently becomes real. This is treated the same way Stratum treats "never write directly to the underlying tables" — it is not a style preference, it is a hard boundary.

## Stack and why

| Layer | Choice | Why |
|---|---|---|
| Frontend + backend | Next.js (App Router) + TypeScript | One codebase, server-rendered for organic discovery by both sides of the marketplace |
| Database | Postgres (Neon via Vercel Marketplace) + Prisma ORM | Marketplace entities are inherently relational (users → profiles → verifications → bookings → payments) |
| Auth | Clerk | Native Vercel Marketplace integration; handles dual account types (family/caregiver) with less custom code than NextAuth |
| Background checks | Checkr, Continuous Check product (staging) | The whole point is *ongoing* monitoring, not a one-time report |
| Identity verification | Stripe Identity (test mode) | Document + liveness check, same vendor family as payments reduces integration surface |
| Payments | Stripe Connect (test mode) | Purpose-built for two-sided marketplace payouts (destination charges, Connect accounts) |
| Messaging | In-app `Message`/`Conversation` tables, no third-party vendor | Keeping contact on-platform until both sides opt in is itself a safety feature, not just a build shortcut |
| Hosting | Vercel | Fluid Compute (Node.js runtime) for the app, native Marketplace integrations for Neon/Clerk |

## Folder structure

```
prisma/
  schema.prisma        # single source of truth for the data model
  seed.ts               # fabricated demo data (sandbox only) — see prisma.config.ts migrations.seed
scripts/
  promote-admin.ts       # the ONLY way to grant role: ADMIN — shell/DB access required, no UI path
  clean-test-data.ts      # deletes accounts matching "+clerk_test@example.com" (Playwright verification runs), leaves prisma/seed.ts data untouched
  record-demo.mjs          # regenerates docs/demo.gif — run clean-test-data + prisma db seed first so the recording shows real seed data, not leftover test accounts
docs/
  demo.gif               # README walkthrough recording — see scripts/record-demo.mjs
src/
  app/                  # Next.js App Router — routes, layouts, route handlers
    admin/                # trust-ops dashboard — every route wrapped in requireAdminUser()
    <feature>/actions.ts # Server Actions colocated with the route that uses them
  components/            # shared UI (trust-badge, trust-panel, caregiver-card, site chrome)
  lib/
    prisma.ts             # Prisma client singleton (Neon driver adapter)
    auth.ts                # getDbUser/requireDbUser/requireFamilyUser/requireCaregiverUser/requireAdminUser
    verification.ts         # tier + check-status copy, plus computeTier() — the one place tier is derived
  generated/prisma/          # generated Prisma client — do not edit, gitignored
  proxy.ts                    # Clerk middleware (Next.js 16 renamed middleware.ts → proxy.ts)
README.md               # product-facing: problem, features, stack, setup, roadmap
CLAUDE.md               # this file — mission, invariants, dev conventions
AUDIT.md                # append-only build log: what/why/assumptions/deviations
STATUS.md               # current phase status, checklist, known issues
```

Route handlers live under `src/app/api/**` if/when a vendor webhook needs one (Phase 2+); most server-side logic so far is Server Actions colocated in `actions.ts` next to the page that calls them. Keep vendor-specific client code (Checkr, Stripe) behind a thin wrapper in `src/lib/<vendor>.ts` rather than calling SDKs directly from routes — it's the natural seam for sandbox/live gating. Every protected page calls a `require*User()` helper from `src/lib/auth.ts` directly (resource-based auth check) rather than relying solely on `src/proxy.ts` — Clerk's own middleware-only pattern is deprecated upstream in favor of this.

## Dev commands

```bash
npm run dev              # start dev server (localhost:3000)
npm run build             # production build
npm run lint               # ESLint

npx prisma generate        # regenerate Prisma client after a schema change
npx prisma db push          # push schema to the dev database (no migration history)
npx prisma migrate dev      # create a migration + apply it (use once schema stabilizes)
npx prisma studio            # visual data browser
npx prisma db seed            # (re)populate fabricated demo data — see prisma/seed.ts

vercel env pull .env.local --yes   # sync env vars from the linked Vercel project

npx tsx scripts/promote-admin.ts <email>     # grant ADMIN to an already-onboarded account
npx tsx scripts/clean-test-data.ts             # remove Playwright-verification accounts, keep seed data
node scripts/record-demo.mjs                    # regenerate the raw walkthrough recording (then convert with ffmpeg — see AUDIT.md 2026-08-05 Phase 5 entry for the exact invocation)
```

## Coding conventions

- TypeScript strict mode is on — don't weaken it.
- Prisma 7 requires a driver adapter; the app never instantiates `PrismaClient()` bare. Always go through `src/lib/prisma.ts`.
- Server Components and Server Actions by default; reach for client components only where interactivity requires it (forms, filters, the messaging UI).
- No comments explaining *what* code does — name things clearly instead. Comment only non-obvious *why* (a vendor quirk, a compliance constraint, a workaround).
- Don't build abstractions or config options for vendors we haven't integrated yet. Add the Checkr/Stripe/Clerk wrapper when the phase that needs it starts, not before.
- Trust & Safety UI (badges, monitoring indicator, incident reporting) is a first-class element on every relevant screen, not a secondary page — see README's UI/UX direction.
- Any `<form>` that a Server Action re-renders **in place** (edit-and-save-without-navigating, e.g. the admin override forms) must `key={row.updatedAt.toISOString()}` the form. React only applies uncontrolled `defaultValue`/`defaultChecked` on initial mount — without the key, the form silently shows stale values after a successful save even though the database is correct. Forms that `redirect()` on success, or plain GET search forms, don't need this (see AUDIT.md's 2026-08-05 Phase 4 entry for how this was found).

## Process

- Work through the phases in the README roadmap in order.
- After each phase: update **STATUS.md** (what's done, what's known-broken) and append a timestamped entry to **AUDIT.md** (what was built, why, assumptions made, any deviation from the original brief and the reasoning).
- Routine steps within a phase don't need a pause for permission. Stop and ask when a decision touches real compliance exposure — most concretely, anything that would require live vendor credentials instead of sandbox ones.
