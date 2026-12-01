import Link from "next/link";
import type { Metadata } from "next";
import type { VerificationStatus } from "@/generated/prisma/client";
import { requireCaregiverUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CHECK_EXPLANATIONS, statusLabel, statusTone } from "@/lib/verification";
import { stripeEnabled, PLATFORM_FEE_BPS } from "@/lib/integrations/stripe";
import { checkrEnabled } from "@/lib/integrations/checkr";
import { refreshFromStripe } from "@/lib/integrations/sync";
import { TrustBadge } from "@/components/trust-badge";
import {
  openPayoutDashboard,
  startBackgroundCheck,
  startIdentityVerification,
  startPayoutOnboarding,
} from "@/app/verification/actions";

export const metadata: Metadata = { title: "Verification & payouts" };

const TONE: Record<string, string> = {
  positive: "border-primary/20 bg-primary-soft text-primary",
  pending: "border-warn/30 bg-warn-soft text-warn",
  negative: "border-danger/20 bg-danger-soft text-danger",
  neutral: "border-border text-muted",
};

export default async function VerificationPage() {
  const { caregiverProfile: profile } = await requireCaregiverUser();
  const stripeOn = stripeEnabled();
  const checkrOn = checkrEnabled();

  let verification = await prisma.verification.findUnique({ where: { caregiverProfileId: profile.id } });

  // Coming back from Stripe: pull the latest state directly instead of waiting on webhooks.
  if (stripeOn) {
    await refreshFromStripe({
      identitySessionId: verification?.identityStatus === "PENDING" ? verification.identityCheckId : null,
      accountId: profile.stripeAccountId,
    }).catch(() => {});
    verification = await prisma.verification.findUnique({ where: { caregiverProfileId: profile.id } });
  }
  const caregiver = await prisma.caregiverProfile.findUniqueOrThrow({ where: { id: profile.id } });

  const identity = verification?.identityStatus ?? "NOT_STARTED";
  const background = verification?.backgroundCheckStatus ?? "NOT_STARTED";
  const references = verification?.referencesStatus ?? "NOT_STARTED";

  return (
    <div className="page-narrow">
      <Link href="/dashboard" className="text-sm text-muted hover:text-foreground">
        ← Dashboard
      </Link>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Caregiver account</p>
          <h1 className="page-title mt-3">Verification &amp; payouts</h1>
        </div>
        <TrustBadge tier={verification?.tier ?? "UNVERIFIED"} />
      </div>
      <p className="mt-3 text-muted">
        Families see exactly which checks you&apos;ve passed. Each one runs with an independent provider — Halden
        never stores your ID documents or Social Security number.
      </p>

      <div className="mt-10 space-y-5">
        <Step
          n={1}
          title={CHECK_EXPLANATIONS.identity.label}
          provider="Stripe Identity"
          status={identity}
          body="Photograph a government-issued ID and take a live selfie on Stripe's secure page. Usually takes about two minutes."
        >
          {!stripeOn ? (
            <Unavailable>Identity verification isn&apos;t configured on this deployment yet.</Unavailable>
          ) : identity === "VERIFIED" ? (
            <Done>
              Verified
              {verification?.identityVerifiedAt
                ? ` on ${verification.identityVerifiedAt.toLocaleDateString("en-US", { dateStyle: "medium" })}`
                : ""}
              .
            </Done>
          ) : (
            <form action={startIdentityVerification}>
              <button className="btn-primary">
                {identity === "PENDING" ? "Continue verification" : identity === "FAILED" ? "Try again" : "Verify my identity"}
              </button>
            </form>
          )}
        </Step>

        <Step
          n={2}
          title={CHECK_EXPLANATIONS.background.label}
          provider="Checkr"
          status={background}
          body="A criminal background check run by Checkr, a consumer reporting agency. You'll review the FCRA disclosure and authorize the check on Checkr's site. Once clear, you're enrolled in continuous monitoring."
        >
          {!checkrOn ? (
            <Unavailable>
              Background checks aren&apos;t switched on for this deployment yet — Halden is waiting on Checkr API
              access.
            </Unavailable>
          ) : background === "VERIFIED" ? (
            <Done>
              Clear
              {verification?.continuousMonitoringSince
                ? ` · continuously monitored since ${verification.continuousMonitoringSince.toLocaleDateString("en-US", { month: "long", year: "numeric" })}`
                : ""}
              .
            </Done>
          ) : identity !== "VERIFIED" ? (
            <Unavailable>Complete identity verification first.</Unavailable>
          ) : background === "PENDING" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                In progress. Most checks finish within 1–3 business days; this page updates automatically when Checkr
                reports back.
              </p>
              {verification?.checkrInvitationUrl && (
                <a href={verification.checkrInvitationUrl} className="btn-secondary">
                  Open my Checkr application
                </a>
              )}
            </div>
          ) : (
            <form action={startBackgroundCheck} className="space-y-4">
              <label className="flex items-start gap-3 text-sm text-foreground/80">
                <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-[var(--primary)]" />
                <span>
                  I agree to Halden requesting a background check through Checkr. I&apos;ll review the full disclosure
                  and give my authorization on Checkr&apos;s site before anything is run.
                </span>
              </label>
              <button className="btn-primary">{background === "FAILED" ? "Start a new check" : "Start background check"}</button>
            </form>
          )}
        </Step>

        <Step
          n={3}
          title={CHECK_EXPLANATIONS.references.label}
          provider="Halden trust team"
          status={references}
          body="Your listed references get a short, structured questionnaire. The trust team reviews the answers and a summary appears on your profile."
        >
          <p className="text-sm text-muted">Reviewed by the trust team — nothing to do here.</p>
        </Step>
      </div>

      <section className="mt-14 border-t border-border pt-10">
        <p className="eyebrow">Getting paid</p>
        <h2 className="mt-3 font-display text-3xl">Payouts</h2>
        <p className="mt-3 text-muted">
          Families pay through Halden when a booking is confirmed; the payment is held and released to you when the
          booking is marked complete, minus a {PLATFORM_FEE_BPS / 100}% platform fee. Payouts are handled by Stripe
          Connect.
        </p>
        <div className="mt-6 card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="font-medium">
              {caregiver.stripePayoutsEnabled
                ? "Payouts active"
                : caregiver.stripeAccountId
                  ? "Payout setup incomplete"
                  : "Payouts not set up"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {caregiver.stripePayoutsEnabled
                ? "Families can now pay you for bookings."
                : "Families can't pay for bookings with you until this is done."}
            </p>
          </div>
          {!stripeOn ? (
            <Unavailable>Payments aren&apos;t configured on this deployment yet.</Unavailable>
          ) : caregiver.stripePayoutsEnabled ? (
            <form action={openPayoutDashboard}>
              <button className="btn-secondary">Open Stripe dashboard</button>
            </form>
          ) : (
            <form action={startPayoutOnboarding}>
              <button className="btn-primary">{caregiver.stripeAccountId ? "Finish setup" : "Set up payouts"}</button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function Step({
  n,
  title,
  provider,
  status,
  body,
  children,
}: {
  n: number;
  title: string;
  provider: string;
  status: VerificationStatus;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-accent">0{n}</span>
          <div>
            <h2 className="font-display text-2xl">{title}</h2>
            <p className="text-xs text-muted">via {provider}</p>
          </div>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TONE[statusTone(status)]}`}>
          {statusLabel(status)}
        </span>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted">{body}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Unavailable({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function Done({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-primary">✓ {children}</p>;
}
