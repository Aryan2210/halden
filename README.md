# Wardwell

**Trust, explained — not just verified.**

A two-sided marketplace connecting families with caregivers for childcare, eldercare, and family care, built around a continuous, plain-language trust layer instead of a one-time badge.

**Live demo:** [wardwell-six.vercel.app](https://wardwell-six.vercel.app) — sign-up runs on Clerk's development-mode keys, so expect a "Development mode" badge on the auth screen; that's expected for a sandbox build, not a bug.

![Wardwell walkthrough: browsing verified caregivers, signing up, posting a care need, and messaging a caregiver](./docs/demo.gif)

*Browsing a caregiver's trust panel, signing up, posting a care need, and messaging a caregiver — all against the real (sandbox) app, not mockups.*

> **This is a portfolio/demo build.** It runs entirely on sandbox and test-mode vendor credentials (Checkr staging, Stripe test mode, Persona/Stripe Identity test mode). It does not process real background checks, real payments, or real personally identifiable information, and it is not a live service. See [CLAUDE.md](./CLAUDE.md) for the invariant that keeps it that way.

## The problem

Every family hiring a caregiver for a child or an aging parent is trusting a stranger with the most vulnerable person in their life — and the tools available to vet that stranger are thin. The dominant platform in this space has real, public scar tissue: a Wall Street Journal investigation found caregivers with documented police records had stayed active on listings, with slow removal after allegations surfaced, and the company was fined $8.5 million by the FTC in 2024 over misleading claims about what its background checks actually covered. It only recently hired its first dedicated Head of Safety.

Trust isn't a feature here — it's the entire product, and the incumbent has treated it as an upsell for two decades. Continuous background monitoring, verified-and-explained (not just verified) badges, and reference checks that actually happen are all cheap enough now to be the default, not the premium tier.

## Trust & Safety architecture (the headline feature)

This is not a bolt-on "Trust & Safety" page — it's the core of the data model and the UI.

- **Tiered verification, explained in plain language.** Every caregiver profile shows exactly which checks passed — identity, background check, references — each with a one-line explanation of what it actually covers. No unexplained badges.
- **Continuous, not one-time.** Background checks run on Checkr's Continuous Check product. Profiles show a "continuously monitored since [date]" indicator, not a static checkmark from months ago.
- **Structured reference checks.** References are sent specific questions; responses are logged and summarized on the profile instead of taken on faith.
- **Incident reporting that's easy to find.** Reporting a concern is a first-class, always-visible action — not buried in a settings menu.
- **A real trust-ops workflow.** An admin dashboard for reviewing flagged accounts, resolving verification edge cases, and responding to incident reports — not just a database table.

## Features

### Family side
- Post a care need (type, schedule, location, requirements)
- Search and filter verified caregivers
- View caregiver profiles: verification tiers, reviews, availability
- In-platform messaging before contact info is exchanged
- Book, schedule, and pay through the platform
- Leave a review after an engagement
- Report an incident

### Caregiver side
- Build a profile: bio, experience, certifications
- Complete verification: identity check, background-check consent, references
- Set availability and rates
- Accept/decline booking requests
- Get paid via platform payouts
- Build a review history

### Trust & Safety / admin
- Trust-ops dashboard for flagged accounts and verification edge cases
- Incident response workflow

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend + backend | Next.js (App Router) + TypeScript | Server-rendered, good for a two-sided marketplace that needs both sides to find it organically |
| Database | Postgres (Neon, via Vercel Marketplace) + Prisma ORM | Relational fits marketplace entities cleanly: users, verifications, bookings, payments |
| Auth | Clerk | Native Vercel Marketplace integration, handles both family and caregiver account types |
| Background checks | Checkr (sandbox) | Continuous Check product for ongoing, not one-time, monitoring |
| Identity verification | Stripe Identity (test mode) | Document + liveness checks |
| Payments | Stripe Connect (test mode) | Built specifically for two-sided marketplace payouts |
| Messaging | In-app messages table + UI | Keeping communication on-platform before contact info is exchanged is itself a safety feature |
| Hosting | Vercel | — |

## Setup

### Prerequisites
- Node.js 20+
- A Vercel account (for the linked Postgres database and env vars)
- Sandbox/test-mode accounts for Clerk, Checkr, Stripe (Identity + Connect) — see below

### Environment variables

Copy `.env.example` to `.env.local` and fill in **sandbox/test-mode keys only**:

```bash
cp .env.example .env.local
```

| Variable | Source |
|---|---|
| `DATABASE_URL` | Auto-provisioned by the Neon Vercel Marketplace integration (`vercel env pull`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | Auto-provisioned by the Clerk Vercel Marketplace integration, test instance |
| `CHECKR_API_KEY` | Checkr **staging** dashboard — Phase 2 |
| `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` | Stripe dashboard, **test mode** — Phase 2/3 |
| `STRIPE_IDENTITY_WEBHOOK_SECRET` | Stripe Identity webhook, test mode — Phase 2 |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | Stripe Connect webhook, test mode — Phase 3 |

### Install and run

```bash
npm install
npx prisma generate
npx prisma db push   # first time only, or after schema changes
npx prisma db seed   # optional: fabricated demo caregivers/families so the app isn't empty
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Roadmap

- **Phase 0 — Scaffolding** ✅ Next.js app, Postgres schema, project docs
- **Phase 1 — Core marketplace** ✅ auth, profiles, search/filter, booking flow, in-app messaging, reviews, incident reporting (verification data is real but seed-populated, not yet vendor-driven)
- **Phase 2 — Trust & Safety integration** — Checkr sandbox, Stripe Identity test mode, tiered badges, continuous-monitoring indicator (blocked on sandbox credentials)
- **Phase 3 — Payments** — Stripe Connect test mode wired into booking flow (blocked on the same Stripe account)
- **Phase 4 — Admin / trust-ops** ✅ built ahead of Phase 2/3 since it needs no vendor credentials — incident queue + resolution workflow, manual verification review with a full audit trail, admin access granted only out-of-band (never self-serve)
- **Phase 5 — Demo polish** — seed data, walkthrough recording, pitch narrative

See [STATUS.md](./STATUS.md) for current phase status and [AUDIT.md](./AUDIT.md) for the build log.

**Before any real launch** (not a coding phase — a human checklist): real legal counsel on FCRA and state-level care-placement rules, a real content-moderation and incident-response runbook, and a deliberate decision about live vendor credentials.

## License

Unlicensed portfolio project. Not for production use.
