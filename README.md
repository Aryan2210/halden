# Halden

**Care you can see into.**

**Live demo: [halden-iota-rust.vercel.app](https://halden-iota-rust.vercel.app)** — click *Explore as a family* or *Explore as a caregiver* to look around without signing up.

![Halden home page](./docs/screenshots/home-page.png)

Halden is a two-sided marketplace that connects families with caregivers for childcare, eldercare, and family care. Trust is built into the product as an ongoing, plain-language layer, not a badge you earn once.

> **Portfolio project.** Halden runs only on sandbox and test-mode services. It processes no real background checks, payments, or personal data. All demo profiles are made up.

## Try it

Open the [live demo](https://halden-iota-rust.vercel.app). The home page and the sign-in page each have **Explore as a family** and **Explore as a caregiver** buttons. They sign you into a shared demo account that already has postings, applicants, bookings, messages, and saved caregivers, so you don't need to sign up. You can also create your own account. Clerk shows a small "Development mode" badge on its sign-in screen because the demo runs on Clerk's free development instance.

## Screenshots

| Caregiver directory | Caregiver trust profile |
|---|---|
| ![Caregiver directory with search and filters](./docs/screenshots/caregivers.png) | ![Caregiver profile with the trust and safety panel](./docs/screenshots/caregiver-profile.png) |
| **Job board** | **Family dashboard** |
| ![Job board of open family postings](./docs/screenshots/job-board.png) | ![Family dashboard with care needs, bookings and saved caregivers](./docs/screenshots/family-dashboard.png) |
| **Reviewing applicants** | **Caregiver dashboard** |
| ![A family's posting with applicants and their verification tiers](./docs/screenshots/applicants.png) | ![Caregiver dashboard with booking requests, applications and matching jobs](./docs/screenshots/caregiver-dashboard.png) |

## Why

A family hiring a caregiver is trusting a stranger with the most vulnerable person in their life. Most platforms reduce that trust to a single "verified" checkmark. Halden spells out what each check covers, keeps monitoring after the first booking, and keeps reporting a concern one click away on every page.

## Features

### Trust & safety
- **Tiered verification, explained.** Identity, background check, and references are shown separately. Each comes with a one-line description of what it covers.
- **Continuous monitoring.** Profiles say "continuously monitored since…" instead of showing a checkmark that was earned once.
- **Structured reference checks.** Each reference answers the same questions, and the answers are summarized on the profile.
- **Always-visible incident reporting.** Reports go to an admin trust queue with a resolution workflow and a full audit log.
- **Identity verification with Stripe Identity.** Caregivers photograph a government ID and take a live selfie on Stripe's hosted page. A webhook marks the check verified or failed.
- **Background checks with Checkr.** Halden creates a Checkr candidate and sends the caregiver through Checkr's hosted apply flow, so it never handles SSNs and the caregiver gives FCRA consent on Checkr's site. A `clear` report verifies the check and enrolls the caregiver in Checkr continuous criminal monitoring. A later `consider` result, including one from monitoring, flips the check to failed and drops the caregiver's tier straight away.
- **Admin tooling.** Admins can override verification. The tier is always recalculated from the individual checks and can never be set directly. Admin access is only granted out-of-band.

### Families
- Post care needs. Open needs appear on the public job board.
- Review applicants next to their trust profiles, then shortlist, decline, message, or book them.
- Search and filter caregivers, and save favorites to a shortlist.
- Book on the platform, message before sharing contact details, and review caregivers after a completed booking.
- **Pay through Stripe Checkout.** The card is authorized when the family pays and captured only when they mark the booking complete. Cancelling releases the hold.

### Caregivers
- **Job board.** Browse open family postings, apply with a short note, and track or withdraw applications.
- A dashboard with booking requests, application status, and matching open jobs.
- Edit your profile, rates, certifications, and weekly availability at any time.
- **Get paid through Stripe Connect.** Caregivers onboard to an Express account. Booking payments are destination charges, so captured funds go to the caregiver minus a 10% platform fee.

### How the integrations fit together
- Every provider call lives in `src/lib/integrations/`. Webhooks are handled in `src/app/api/webhooks/{stripe,checkr}`, with signature verification and idempotent event handling.
- Verification statuses only change in one function, which recalculates the trust tier every time.
- After a redirect back from Stripe, Halden reads the latest state straight from Stripe, so the UI is correct even before the webhook arrives.
- Each integration switches on when its keys are present. Stripe refuses live keys. Checkr uses its staging API unless `CHECKR_ENV=production`.

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router, Server Actions) + TypeScript |
| Styling | Tailwind CSS v4, Instrument Serif + Geist |
| Database | Postgres (Neon) + Prisma 7 |
| Auth | Clerk (incl. one-click demo sign-in via sign-in tokens) |
| Hosting | Vercel |
| Identity | Stripe Identity (test mode) |
| Payments | Stripe Checkout + Stripe Connect Express, manual capture + destination charges (test mode) |
| Background checks | Checkr API: candidates, hosted invitations, reports, continuous checks (staging) |

## Running locally

```bash
cp .env.example .env.local   # add DATABASE_URL + Clerk test keys
npm install
npx prisma db push
npm run db:seed              # fabricated demo data + demo accounts
npm run dev
```

Any Postgres works locally. The app uses Neon's serverless driver when `DATABASE_URL` points at Neon and `node-postgres` for any other host.

To give an account admin access, have that person sign up first, then run `npx tsx scripts/promote-admin.ts <email>`.

## Deploying (free tier)

1. Import the repo into Vercel on the Hobby plan.
2. Under **Storage**, add a free Neon Postgres database. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you.
3. Create a free Clerk application. Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, plus the sign-in and sign-up URL variables from `.env.example`.
4. Deploy. The `vercel-build` script pushes the schema and seeds an empty database automatically.
5. Optional: add Stripe test keys (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) and Checkr staging keys (`CHECKR_API_KEY`). `.env.example` lists which webhook events to subscribe to.

The seeded demo caregivers come with pre-set verification statuses so the directory isn't empty. Verifications done through the app go through Stripe and Checkr.

## Roadmap

- Reference checks sent by email, with the answers summarized automatically
- Adverse-action workflow for `consider` background check results
- Email notifications for new applications and booking requests

## License

Unlicensed portfolio project. Not for production use.
