# Status

**Last updated:** 2026-08-05 04:15 UTC
**Current phase:** Phase 4 (Admin / trust-ops) — complete. Phases 2 and 3 intentionally skipped for now (blocked on the user obtaining sandbox vendor credentials). Phase 5 started: walkthrough recording done, and the app is now deployed and live.
**Live URL:** https://wardwell-six.vercel.app (Vercel production deployment, commit `710e635`)

## Phase checklist

- [x] **Phase 0 — Scaffolding**
  - [x] Next.js + TypeScript app (App Router, Tailwind, ESLint)
  - [x] Git repo initialized
  - [x] Postgres provisioned (Neon, via Vercel Marketplace) and linked to the Vercel project
  - [x] Prisma schema covering users, profiles, verifications, postings, bookings, messages, reviews, incidents, payments
  - [x] Schema pushed to the (sandbox) database; connection verified end-to-end
  - [x] README.md, CLAUDE.md, AUDIT.md, STATUS.md written with real content
  - [x] `.env.example` committed
  - [x] `npm run build`, `npm run lint`, and `npm run dev` all verified clean
- [x] **Phase 1 — Core marketplace**
  - [x] Auth wired in (Clerk, test instance via Vercel Marketplace — moved up from Phase 2 since accounts are foundational, not a trust/safety feature)
  - [x] Onboarding: role selection (family/caregiver) + profile creation
  - [x] Family: post a care need, edit/close postings
  - [x] Caregiver directory with search/filter (care type, state, text)
  - [x] Caregiver profile page with trust panel (tier badge, continuous-monitoring indicator, per-check plain-language explanations, reference summaries) — **data is real, but populated by the seed script / admin overrides, not yet by live Checkr/Stripe Identity webhooks; see Phase 2**
  - [x] Booking request flow: family requests → caregiver accepts/declines → family marks complete
  - [x] In-app messaging (per family↔caregiver conversation thread)
  - [x] Reviews (family → caregiver, on completed bookings)
  - [x] Incident reporting (header + footer + booking-detail entry points, always visible)
  - [x] Role-aware dashboard (family and caregiver views)
  - [x] Seed script (`prisma/seed.ts`) with fabricated demo families/caregivers/postings/bookings/reviews at varied verification tiers
  - [x] Full golden path browser-verified (both roles) with a headless Chromium driver — zero console errors; see AUDIT.md 2026-08-05 entries
- [ ] **Phase 2 — Trust & Safety integration** — blocked on the user obtaining Checkr staging + Stripe Identity test-mode credentials (in progress on their end)
  - [ ] Checkr sandbox — Continuous Check, replacing seed/admin-entered verification data with real webhook-driven status
  - [ ] Stripe Identity test mode
  - [ ] Structured reference-check workflow: actually sending/logging responses (UI + data model already exist from Phase 1)
- [ ] **Phase 3 — Payments** — blocked on the same Stripe account (Connect needs test-mode keys too)
  - [ ] Stripe Connect test mode, caregiver onboarding
  - [ ] Booking → payment flow (authorize/capture)
  - [ ] Payouts
- [x] **Phase 4 — Admin / trust-ops** (built ahead of Phase 2/3 since it needs no vendor credentials — everything here operates on data already in the schema)
  - [x] `/admin` overview: open/under-review incident counts, caregiver verification counts
  - [x] `/admin/incidents`: queue filterable by status, detail page with a resolve workflow (status + internal notes), every action logged to `AdminAction`
  - [x] `/admin/caregivers`: list with tier + open-incident count, detail page with a manual override form for identity/background/reference status and continuous-monitoring toggle — tier is always recomputed from the three statuses, never set directly
  - [x] Schema addition: `Incident.subjectCaregiverProfileId`, derived automatically from the booking when a family reports a caregiver, so "flagged accounts" is a real queryable concept
  - [x] Admin access is out-of-band only: `role: ADMIN` is never settable from any UI; `scripts/promote-admin.ts` is the sole (dev-shell-only) path, mirroring how a real ops team would grant it
  - [x] Full flow browser-verified: file an incident as a family → resolve it as admin, downgrade/upgrade a caregiver's verification as admin, with the resulting UI checked field-by-field against the database
- [ ] **Phase 5 — Demo polish** (in progress)
  - [ ] Richer seed data
  - [x] ~60s walkthrough recording (`docs/demo.gif`, embedded at the top of README.md) — browse a verified caregiver's trust panel, sign up, onboard, post a need, message a caregiver, and the always-visible incident report entry point
  - [ ] Pitch narrative

## What actually works right now

Run `npm install && npx prisma generate && npm run dev`, sign up as either a family or a caregiver, and the whole golden path works against the real (sandbox) database:

- Sign up / sign in via Clerk, onboard as a family or caregiver.
- Families: post a care need, browse/search caregivers, view a caregiver's full trust panel, message them, request a booking, mark it complete, leave a review, report a concern.
- Caregivers: onboard with bio/rate/care types, see booking requests on their dashboard, accept or decline.
- Admins (granted via `npx tsx scripts/promote-admin.ts <email>` after that person has signed up and onboarded normally): review and resolve incidents, manually override a caregiver's verification statuses with the tier recomputing automatically and every change logged.
- `prisma/seed.ts` populates 5 fabricated caregivers at different verification tiers and 2 fabricated families with postings/bookings/reviews, so the directory and profile pages aren't empty on a fresh clone.

## Known issues / intentional gaps

- **Verification data is seed/admin-entered, not live vendor data.** The `Verification` model, trust-panel UI, and admin override tooling are all real and fully wired, but nothing calls Checkr or Stripe Identity yet — that's Phase 2, currently blocked on the user obtaining sandbox credentials. Every caregiver who onboards today gets a real `UNVERIFIED` row (correct default).
- **No profile editing after onboarding.** Families and caregivers can create a profile once; there's no edit UI yet.
- **Posting-to-caregiver direction is one-way.** Families browse and request caregivers directly; there's no public "browse open postings" view for caregivers to apply to.
- ~~Not every action was individually clicked through in a browser~~ — closed 2026-08-05: caregiver accept, family mark-complete, review submission (and its appearance on the public profile), and booking cancellation are now all browser-verified end-to-end too, including the "accepting a booking moves its posting to `BOOKED`, which is why you need a second open posting to test a second booking request" behavior (confirmed correct, not a bug).
- **Found and fixed during Phase 4 verification:** admin override forms (`<select defaultValue={...}>`) visually showed stale values immediately after saving, even though the database updated correctly — a classic React gotcha where uncontrolled-input `defaultValue` doesn't re-sync on a Server Component re-render without a full remount. Fixed by keying both admin forms on the underlying row's `updatedAt`. Re-verified field-by-field after the fix. No other forms in the app share this pattern (all other `defaultValue` usages either redirect away on success or are plain GET search forms that fully reload).
- Clerk's own `createRouteMatcher` (used in `src/proxy.ts`) is flagged deprecated upstream in favor of per-page checks. Every protected page already has its own `requireDbUser()`/`requireFamilyUser()`/`requireCaregiverUser()`/`requireAdminUser()` check, so the middleware is defense-in-depth, not the only gate — but it hasn't been removed/migrated.
- **Clerk is on development-mode keys** (a real Clerk test instance, not "fake" — see CLAUDE.md invariant), so the live deployment shows Clerk's "Development mode" badge on auth screens and has Clerk's dev-instance usage limits. This is expected for a sandbox/demo build, not a bug — moving to a Clerk production instance is a live-credential decision, same bucket as Checkr/Stripe.
- **`curl`ing a protected route on the live deployment returns 404, not a redirect.** This looks alarming but isn't a bug: Clerk development instances (unlike production instances with a verified custom domain) require a client-side "dev browser" cookie-exchange handshake on first visit to a new domain, which `curl` can't perform (no JS, no cookie jar). A real browser handles this transparently and redirects to `/sign-in` correctly — confirmed with a Playwright check against the live URL. Verify with a browser, not `curl`, when checking this deployment.

## Next up

Waiting on the user for Checkr staging + Stripe (Identity and Connect) test-mode credentials to start Phase 2. Phase 1's full lifecycle is browser-verified end-to-end and the walkthrough recording is done; remaining unblocked work is richer seed data and the pitch narrative.
