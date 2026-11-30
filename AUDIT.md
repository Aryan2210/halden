# Audit Log

Append-only. Each entry: what was built, why, assumptions made, and any deviation from the original build prompt with reasoning. Newest entries at the bottom.

---

## 2026-08-04 23:40 UTC — Phase 0: Scaffolding

**What was built**

- Scaffolded the Next.js app in place (`create-next-app`, TypeScript, Tailwind v4, ESLint, App Router, `src/` dir, `@/*` import alias). Git repo initialized automatically by the scaffolder.
- Linked the local project to Vercel (`prakriti-sharmas-projects/wardwell`).
- Provisioned a Postgres database via the **Neon** integration on the Vercel Marketplace (not raw Neon CLI) so env vars flow automatically to the linked project. Named resource: `wardwell-db`. Pulled env vars into `.env.local`.
- Installed Prisma 7.9.1 and designed the full data model in `prisma/schema.prisma` covering every entity named in the build prompt: `User`, `FamilyProfile`, `CaregiverProfile`, `AvailabilitySlot`, `Verification`, `References` (structured reference-check workflow), `Incident`, `AdminAction`, `Posting`, `Booking`, `Conversation`, `Message`, `Review`, `Payment`.
- Pushed the schema to the live (sandbox) Neon database with `prisma db push` and generated the client. Verified connectivity end-to-end with a throwaway smoke-test script (deleted after use).
- Wrote `src/lib/prisma.ts` as the single Prisma client entry point, using the Neon driver adapter (`@prisma/adapter-neon`) — required in Prisma 7, which no longer accepts a bare `new PrismaClient()`.
- Wrote README.md, CLAUDE.md, STATUS.md (this pass) with real project content, replacing the `create-next-app` defaults.

**Why**

Followed the Phase 0 scope in the build prompt directly: Next.js app, Postgres schema for the full entity list, and the four living docs.

**Assumptions made**

- **Auth provider: Clerk over NextAuth.** The prompt offered either. Clerk has a native Vercel Marketplace integration (auto-provisioned env vars, dashboard test instance) and less custom account-linking code for a dual-role (family/caregiver) user model. Not yet installed — deferred to the phase that needs it, per CLAUDE.md convention of not building vendor scaffolding early. Revisit if the user prefers NextAuth.
- **Identity verification: Stripe Identity over Persona.** The prompt offered either. Since Stripe Connect is already the payments vendor, using Stripe Identity too keeps the vendor surface smaller (one dashboard, one webhook signing pattern) without losing test-mode fidelity. Also deferred to Phase 2.
- **Package manager: npm**, matching the lockfile `create-next-app` generated and the prompt's own setup instructions (`npm install`, `npm run dev`).
- **Prisma driver adapter: `@prisma/adapter-neon` + `@neondatabase/serverless`** over `@prisma/adapter-pg` + `pg`. Both work with Neon's Postgres; the Neon-native adapter is the better fit for Vercel's serverless/Fluid Compute execution model (HTTP-based connections, no connection-pool exhaustion risk under bursty marketplace traffic).
- **Reviews are one-directional** (family → caregiver, tied to a `Booking`) since the prompt only specifies caregiver review history and family-side "leave a review," not the reverse.
- **`VerificationTier` is a cached/derived enum on `Verification`**, not computed on every read — recomputed whenever a component check (identity/background/references) changes status. Chosen so profile cards can filter/sort by tier without joining three status columns everywhere.

**Deviations from the prompt**

None yet. Vendor integrations (Clerk, Checkr, Stripe) are intentionally not installed in Phase 0 — the prompt's own Phase 1/2/3 split defers them, and CLAUDE.md's convention is to add a vendor wrapper only when the phase that needs it starts.

**Open items for a human before Phase 2+**

- Need sandbox/test-mode credentials for Clerk, Checkr (staging), and Stripe (Identity + Connect, test mode) to proceed past mocked verification. Will ask before that phase begins rather than blocking scaffolding on it now.

---

## 2026-08-05 01:15 UTC — Phase 1: Core marketplace

**What was built**

- **Auth (Clerk)**, moved up from its original Phase 2 slot: provisioned a Clerk test instance via the Vercel Marketplace (asked the user first — flagged as a new external resource — got explicit "yes, provision it" before installing), installed `@clerk/nextjs`, wired `src/proxy.ts` (Clerk middleware — see deviation note below on the file name), `ClerkProvider` in the root layout, and `/sign-in`, `/sign-up` pages using Clerk's hosted UI components.
- **Onboarding**: `/onboarding` — role selection (family/caregiver) then a role-conditional profile form; a server action creates the `User` row (linked by `clerkId`) plus a `FamilyProfile` or `CaregiverProfile`, and for caregivers a `Verification` row at its schema default (`UNVERIFIED`, all component checks `NOT_STARTED`) — i.e., real mocked-by-default verification data, not fake "already verified" data.
- **Trust panel UI** (`TrustBadge`, `TrustPanel` components): tiered badge with plain-language tier description, a "continuously monitored since [date]" indicator (rendered only when `continuousMonitoringEnabled` is true), and a three-row breakdown (identity / background / references) each with its own one-line explanation of what it actually covers — the differentiator called out in the README, built with real design attention (warm palette, generous spacing) rather than as an afterthought.
- **Family flows**: post/close a care need (`/postings/new`, `/postings/[id]`), browse/search caregivers (`/caregivers`, filters on care type / state / text), view a caregiver profile and trust panel, message a caregiver, request a booking against one of their own open postings (`/bookings/new`), mark a booking complete, leave a review.
- **Caregiver flows**: booking requests surfaced prominently on `/dashboard`, accept/decline (`respondToBooking`), messaging.
- **Incident reporting**: `/incidents/new`, reachable from the header nav, the footer, and every booking detail page — per the brief's "make this easy to find, not buried." No admin view of filed incidents yet (that's Phase 4).
- **Seed script** (`prisma/seed.ts`, registered via `prisma.config.ts`'s `migrations.seed`): 5 fabricated caregivers spanning all four verification tiers (including two `FULLY_VERIFIED` with fabricated reference-check summaries and a `continuousMonitoringSince` date), 2 fabricated families, postings, completed bookings with reviews, and one pending booking request — so the app isn't an empty shell on a fresh clone. All data is explicitly fabricated (fake names, `.test` emails, placeholder `clerkId`s like `seed_caregiver_amara`) per the CLAUDE.md invariant against real PII.
- **Full golden-path browser verification**, not just `tsc`/build: installed Playwright + Chromium (flagged to the user first as a ~150–300MB dev-dependency download) and `@clerk/testing` (Clerk's own official test-mode helper, used because Clerk's real Cloudflare Turnstile bot-protection correctly blocked a naive automated sign-up — the right call was to use Clerk's sanctioned test-token bypass for our own dev instance, not to try to defeat the bot check). Verified, with screenshots and zero browser console errors: landing page renders with the intended warm design (not default Next.js styling); full sign-up → onboarding → dashboard for both a family and a caregiver account; caregiver directory and a caregiver profile's trust panel rendering real seeded verification data; starting a conversation and sending a message; creating a posting; requesting a booking end-to-end (booking lands as `REQUESTED` with correct start/end/rate). Unauthenticated access to a protected page (`/bookings/[id]`) correctly redirects to sign-in. Temporary verification scripts were deleted after use; Playwright/`@clerk/testing` were kept as devDependencies for future-phase UI verification.

**Why**

Followed Phase 1's scope ("profiles, search/filter, booking flow, in-app messaging, reviews — verification mocked for now") directly, plus the incident-reporting and trust-panel UI called out as first-class in the brief's UI/UX direction, since those are cheap to build once the data model exists and the brief is explicit that trust UI shouldn't be an afterthought.

**Assumptions made**

- **Auth (Clerk) pulled into Phase 1 instead of staying in Phase 2.** The phase breakdown didn't explicitly place account authentication anywhere; Phase 2 is titled "Trust & Safety integration" (Checkr/identity-verification/badges), which is a different concern from "can a user log in at all." Booking/messaging/postings are meaningless without a logged-in user, so Clerk had to land in Phase 1. Asked the user before provisioning (AskUserQuestion) since it creates an external resource; they approved.
- **Booking direction is family-initiated, not a two-way postings marketplace.** Caregivers don't browse and apply to open postings; families browse caregivers directly and request a booking against one of their own postings, and caregivers accept/decline. This matches the brief's caregiver-side language ("Accept/decline booking requests") more directly than building a second browse-and-apply surface would have, and kept Phase 1 scoped.
- **Family marks a booking "completed," not the caregiver.** Neither role is specified in the brief. Chose the family (the paying party) as the canonical "confirm the service happened" actor, similar to common marketplace patterns (e.g., a client confirming delivered work), since Phase 3 payments will eventually key off this transition.
- **No profile-editing UI yet.** The brief says "build a profile" (onboarding) but doesn't require edit-after-creation for Phase 1; deferred.

**Deviations from the prompt**

- **`src/middleware.ts` → `src/proxy.ts`.** Not a scope deviation — Next.js 16 deprecated the `middleware.ts` file convention in favor of `proxy.ts` (confirmed via the build's own deprecation warning and codemod), so the file was renamed to avoid building on a convention Next.js itself is already moving off of.
- **Clerk's `createRouteMatcher`-based middleware gating is itself flagged deprecated** by Clerk (in favor of per-page resource-based auth checks) as of the installed SDK version. Every protected page already has its own `requireDbUser()`/`requireFamilyUser()`/`requireCaregiverUser()` check (added independent of middleware), so the middleware is redundant defense-in-depth rather than the sole gate — but it hasn't been removed or migrated to Clerk's newer recommended pattern. Logged here rather than silently left as a mismatch between "what the SDK recommends" and "what's in the repo."

**Open items for a human**

- None blocking. Phase 2 will need real sandbox credentials (Checkr staging, Stripe Identity test mode) — will ask before using them, per the CLAUDE.md invariant.

---

## 2026-08-05 02:30 UTC — Phase 4: Admin / trust-ops (built ahead of Phase 2/3)

**What was built**

- **Schema addition**: `Incident.subjectCaregiverProfileId` (nullable FK to `CaregiverProfile`), plus the reverse relation `CaregiverProfile.incidentsAbout`. Phase 1's `Incident` model only recorded who *filed* a report, not who it was about — fine for a family filing one, useless for an admin trying to see "which caregivers have open reports against them." `fileIncident` (in `src/app/incidents/actions.ts`) now derives it automatically from the linked booking's caregiver when the reporter is the family side; a caregiver reporting a family leaves it `null` (there's no "subject family" field — see deviation below).
- **`computeTier()`** added to `src/lib/verification.ts`: the single place tier is derived from the three component statuses (identity/background/references all `VERIFIED` → `FULLY_VERIFIED`; identity+background → `BACKGROUND_CHECKED`; identity only → `IDENTITY_VERIFIED`; else `UNVERIFIED`). Used by the new admin override action now; Phase 2's Checkr/Stripe webhook handlers will call the same function later so the badge logic never lives in two places.
- **`requireAdminUser()`** added to `src/lib/auth.ts` — same resource-based-check pattern as the other `require*User()` helpers, redirects non-admins to `/dashboard`.
- **`/admin`** overview (open/under-review incident counts, caregiver verification counts), **`/admin/incidents`** (status-filterable queue) → **`/admin/incidents/[id]`** (detail + resolve form: status change, internal notes), **`/admin/caregivers`** (list with tier badge + open-incident count) → **`/admin/caregivers/[id]`** (manual override form for the three verification statuses + continuous-monitoring toggle, incidents about that caregiver, and a visible admin-action history). Every resolve/override writes an `AdminAction` row (`src/app/admin/actions.ts`) — who, what, when, why — so there's a real audit trail behind "manually resolve edge cases," not just a mutation.
- **`scripts/promote-admin.ts`**: the only way to grant `ADMIN` — takes an email, requires shell/DB access, no UI path exists to self-promote. Kept as a permanent dev tool (not a throwaway script), documented in CLAUDE.md.
- **Bug found and fixed during browser verification**: both admin forms used React's uncontrolled `<select defaultValue={...}>` pattern. After a Server Action + `revalidatePath`, the page re-renders with fresh data, but React only applies `defaultValue` on a component's *initial* mount — since the form wasn't remounted (same route, same position in the tree), the visible dropdown values stayed stale even though the underlying database row (and everything else on the page, like the tier badge) was correct. Caught this specifically because the verification pass compared the rendered badge against the rendered dropdowns and they contradicted each other (badge said "Fully verified," dropdowns still said "Pending"/"Not started"). Fixed by adding `key={row.updatedAt.toISOString()}` to both forms, forcing React to treat a post-save render as a new instance. Re-verified field-by-field against the database after the fix (see verification notes below). Audited every other `defaultValue`/`defaultChecked` usage in the app for the same pattern — none of the others are susceptible, because they either `redirect()` away on success (form unmounts) or are plain `<form>` GET searches with no `action` prop (full page navigation, not a soft re-render).
- **Verification**: reused the Playwright + `@clerk/testing` setup from Phase 1. Created a family account, filed a real incident through the actual `/incidents/new` UI (not seeded), promoted a second test account to admin via `promote-admin.ts`, then in a real browser: confirmed `/admin` redirect-on-role works, resolved the filed incident (status → `RESOLVED`, notes saved, dropdown reflects the new value after save), and both upgraded and downgraded a seeded caregiver's (Priya Nair) verification statuses, confirming the tier badge and the dropdowns agreed with each other and with a direct database read after each change. Zero console errors throughout. Temporary scripts deleted after use.

**Why**

The user asked to hold off on Phase 2 (needs Checkr/Stripe sandbox credentials they're still setting up) but keep working. Phase 4 was the obvious next phase: everything it needs — incidents, verification records, an admin role — already exists in the Phase 0/1 schema, so it's fully buildable and testable without any vendor dependency, and it directly implements two of the three bullet points under "Trust & Safety layer" in the brief's admin dashboard ask ("review flagged accounts," "manually resolve edge cases from the verification pipeline," "respond to incident reports").

**Assumptions made**

- **"Flagged accounts" = caregivers with open/under-review incidents against them**, surfaced via the new `subjectCaregiverProfileId` field and the open-incident count on `/admin/caregivers`, rather than adding a separate boolean "flagged" field. Incidents already are the flagging mechanism in this data model; a second parallel flag would be redundant state to keep in sync.
- **Admin accounts are granted exclusively out-of-band** (via `promote-admin.ts`, direct DB/shell access), never through any UI, including the onboarding flow. Not stated explicitly in the brief, but self-serve admin grants would be an obvious security hole in a trust-and-safety product; treated this as implied by the brief's own emphasis on trust as the product.

**Deviations from the prompt**

- None from the brief itself. One acknowledged schema gap: a caregiver reporting a family has no "subject family" field to attach to (only `subjectCaregiverProfileId` exists), so that direction of reporting shows up in the admin queue without a linked subject. Left as-is rather than adding a symmetric `subjectFamilyProfileId` speculatively — will add it if/when a real workflow needs to query "families with reports against them."

**Open items for a human**

- Still waiting on Checkr staging + Stripe (Identity, Connect) test-mode credentials for Phase 2/3.
- STATUS.md flags a handful of booking-lifecycle actions (accept/decline/complete/cancel/review) that are code-reviewed but not yet individually browser-clicked — candidate for a follow-up verification pass whenever convenient, not blocking.

---

## 2026-08-05 03:00 UTC — Verification pass: full booking lifecycle

**What was done**

No code changes intended going in — closed the "not individually browser-clicked" gap flagged in the Phase 4 entry. Using the same Playwright + `@clerk/testing` setup, created a real family account and a real caregiver account (two isolated browser contexts, two real Clerk sessions) and drove the entire lifecycle end-to-end: family posts a need → requests a booking → caregiver sees it on their dashboard and accepts → family sees `ACCEPTED` and marks it complete → family submits a review → the review appears correctly on the caregiver's public profile (rating average, review text, reviewer name). Separately verified booking cancellation. Zero console errors across all of it; screenshots checked at each step, not just navigation success.

One non-bug worth recording: after a caregiver accepts a booking, its `Posting` flips to `BOOKED` (correct, matches the Phase 0 schema design), so requesting a *second* booking against the same posting isn't possible — the test script needed a second `OPEN` posting to exercise the cancel path. This is intended behavior, not a defect.

**Outcome**

No bugs found this pass. STATUS.md's "not every action was browser-clicked" gap is closed — every user-facing action described in the Phase 1 feature list has now been exercised in a real browser against the real (sandbox) database, not just code-reviewed.

---

## 2026-08-05 03:45 UTC — Phase 5 (started): walkthrough recording

**What was built**

- **`docs/demo.gif`** (~3.4MB, 760px wide, ~49s, 9fps) embedded at the top of README.md, right under the tagline. Recorded with the same Playwright setup used for verification (`recordVideo` on the browser context), driving through: caregiver directory → a fully-verified caregiver's full trust panel (badge, continuous-monitoring indicator, per-check explanations, scrolled to show reviews) → real Clerk sign-up → onboarding as a family → posting a care need → messaging a caregiver → the always-visible "report a concern" entry point. Converted `.webm` → `.gif` with `ffmpeg` (palette-optimized, `dither=bayer`) to keep the file size README-reasonable without a third-party GIF service.
- **`scripts/record-demo.mjs`**: kept as a permanent, reusable tool (not deleted after use, unlike the various one-off verification scripts in earlier entries) so the recording can be regenerated once Phase 2/3 land and the trust panel shows live vendor data instead of seed data.
- **`scripts/clean-test-data.ts`**: also kept permanently. Needed here because months of Playwright verification runs (Phases 1 and 4) had left ~12 real-but-fake accounts (`*+clerk_test@example.com`) sitting in the shared sandbox database, and they were visibly cluttering the live caregiver directory — "Lifecycle Test Caregiver" cards sorting above the real seed data by recency. Deletes anything matching that email pattern, in FK-safe order (messages → reviews/admin actions → incidents → bookings → conversations → postings → users, profiles cascade off the user delete), leaving `prisma/seed.ts`'s fabricated demo data untouched. Ran it before recording, then re-ran `prisma db seed` to restore verification statuses on caregivers I'd manually overridden during Phase 4 testing (confirmed field-by-field against the DB), and ran the cleanup once more after recording to remove the one test account the sign-up step itself necessarily created.

**Why**

The user asked for a recording in the README. A GIF (not an uploaded video) was the only reliable way to get an inline-playing demo into a README via `git push` — GitHub's README renderer only reliably autoplays video for files uploaded through its own web UI (drag-and-drop), which isn't reachable from a CLI/API push.

**Assumptions made**

- **GIF over a linked `.mp4`.** A committed video file could be linked (`[Watch the demo](./docs/demo.mp4)`) but wouldn't play inline in the README the way a GIF does; a GIF was worth the tradeoff (larger file, lower fidelity) for the "see it working" effect a portfolio README wants at first glance.
- **Cleaning the sandbox database before recording** wasn't explicitly asked for, but recording a "recently joined caregivers" section full of `Test Caregiver Jamie`/`Lifecycle Test Caregiver` entries would have undercut the exact thing this README is trying to demonstrate (a real, working product) — treated as in-scope for "make a good recording," not scope creep.

**Open items for a human**

- Still waiting on Checkr staging + Stripe (Identity, Connect) test-mode credentials for Phase 2/3.
- Phase 5 pitch narrative and richer seed data are still open.

---

## 2026-08-05 04:15 UTC — Deployed to Vercel production

**What was done**

- Discovered the four Clerk routing env vars (`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, and their two `_FALLBACK_REDIRECT_URL` counterparts) existed only in the local, gitignored `.env` — meaning a Vercel build would never see them, since Vercel builds don't use the local filesystem's `.env`. Added all four to the Vercel project across Production, Preview, and Development via `vercel env add`. Hit a CLI bug on `vercel env add <name> preview --value <val> --yes` (the installed v54.2.0 demanded a git-branch argument even though the CLI's own error message said omitting it should mean "all preview branches"); upgraded to v58.5.1 (`npm i -g vercel@latest`, already flagged as recommended by this session's environment) and the same command worked immediately after.
- Ran `vercel --prod` after explicit user confirmation (asked because this is a real production deploy affecting the live URL, per the deploy skill's own guardrail). Build succeeded, deployment READY: **https://wardwell-six.vercel.app**.
- The build log warned `Detected .env file, it is strongly recommended to use Vercel's env handling instead` — the committed `.env` has a fake placeholder `DATABASE_URL`. Verified directly (not just assumed) that the *real* Vercel-configured `DATABASE_URL` was what actually got used at runtime: hit `/caregivers` on the live URL and confirmed the real seeded caregivers (Amara Okafor, Priya Nair, Sofia Reyes) rendered, which only happens with a working Neon connection.
- Hit a scare during verification: `curl`ing protected routes (`/dashboard`, `/admin`, etc.) on the live URL returned `404` instead of a redirect. Response headers showed `x-clerk-auth-reason: protect-rewrite, dev-browser-missing` — traced this to Clerk **development-mode** instances requiring a client-side cookie-exchange handshake ("dev browser" linking) on first visit to a non-localhost domain, which `curl` (no JS, no cookies) can't perform. Confirmed with a real headless-browser check (Playwright) that a real visitor gets redirected correctly to `/sign-in?redirect_url=...` with a fully-rendered Clerk form and zero console errors. Not a bug — a `curl`-vs-browser artifact, now documented in STATUS.md so it doesn't get "fixed" by someone confused by the same curl output later.
- Ran a full sign-up → onboarding → dashboard smoke test against the *live* production URL (not just localhost) using the same Playwright + `@clerk/testing` setup as every other verification pass in this project. Zero console errors. Cleaned up the one test account it created with `scripts/clean-test-data.ts` afterward, same as every prior verification pass.

**Why**

The user asked to deploy. Given the amount of trouble a subtly-broken auth redirect or a silently-wrong `DATABASE_URL` would cause on a "production" URL meant to represent this project publicly, verified rather than assumed both — especially since the `curl` 404s looked exactly like the kind of bug that's easy to miss (a real regression would look identical to a `curl` client limitation without the browser cross-check).

**Assumptions made**

- **Deploying to Vercel's production target**, not just preview, per explicit user confirmation when asked (mirrors the "push on github" request going straight to `main`, not a branch).
- **Left the Clerk "Development mode" badge and usage limits as-is** rather than treating it as a launch blocker. Moving to a real Clerk production instance would need a verified custom domain and is the same category of decision as live Checkr/Stripe credentials — out of scope until a human decides to go further than "sandbox portfolio demo," which is exactly what this project is.

**Open items for a human**

- Still waiting on Checkr staging + Stripe (Identity, Connect) test-mode credentials for Phase 2/3.
- If a custom domain or a Clerk production instance is ever wanted, that's a live-credential-adjacent decision to make deliberately, not by default — per CLAUDE.md's core invariant.
