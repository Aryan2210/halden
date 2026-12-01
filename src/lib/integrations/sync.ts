import type Stripe from "stripe";
import type { Prisma, VerificationStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { computeTier } from "@/lib/verification";
import { stripe } from "@/lib/integrations/stripe";

/**
 * The single place verification statuses change in response to vendors.
 * The tier is always recomputed from the component statuses, never set directly.
 */
export async function updateVerification(
  where: Prisma.VerificationWhereUniqueInput,
  data: Prisma.VerificationUpdateInput,
) {
  const existing = await prisma.verification.findUnique({ where });
  if (!existing) return null;

  const updated = await prisma.verification.update({ where: { id: existing.id }, data });
  const tier = computeTier(updated);
  if (tier !== updated.tier) {
    return prisma.verification.update({ where: { id: updated.id }, data: { tier } });
  }
  return updated;
}

/* ---------- Stripe Identity ---------- */

export function identityStatusFor(session: Stripe.Identity.VerificationSession): VerificationStatus {
  switch (session.status) {
    case "verified":
      return "VERIFIED";
    case "processing":
      return "PENDING";
    case "canceled":
      return "NOT_STARTED";
    case "requires_input":
      // requires_input with an error means the attempt failed; without one the
      // caregiver simply hasn't finished the flow yet.
      return session.last_error ? "FAILED" : "PENDING";
    default:
      return "PENDING";
  }
}

export async function syncIdentitySession(session: Stripe.Identity.VerificationSession) {
  const status = identityStatusFor(session);
  return updateVerification(
    { identityCheckId: session.id },
    {
      identityStatus: status,
      identityProvider: "stripe_identity",
      ...(status === "VERIFIED" ? { identityVerifiedAt: new Date() } : {}),
    },
  );
}

/* ---------- Stripe Connect ---------- */

export async function syncConnectAccount(account: Stripe.Account) {
  await prisma.caregiverProfile.updateMany({
    where: { stripeAccountId: account.id },
    data: {
      stripeOnboardingComplete: Boolean(account.details_submitted),
      stripePayoutsEnabled: account.capabilities?.transfers === "active",
    },
  });
}

/* ---------- Booking payments ---------- */

export async function syncCheckoutSession(session: Stripe.Checkout.Session) {
  const payment = await prisma.payment.findUnique({ where: { stripeCheckoutSessionId: session.id } });
  if (!payment || payment.status !== "PENDING") return payment;

  if (session.status === "complete") {
    const paymentIntentId =
      typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    return prisma.payment.update({
      where: { id: payment.id },
      data: { status: "AUTHORIZED", stripePaymentIntentId: paymentIntentId ?? null },
    });
  }
  if (session.status === "expired") {
    return prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
  }
  return payment;
}

/** Pulls the latest state straight from Stripe (used on redirect back, so we don't depend only on webhooks). */
export async function refreshFromStripe(opts: {
  identitySessionId?: string | null;
  accountId?: string | null;
  checkoutSessionId?: string | null;
}) {
  const s = stripe();
  await Promise.all([
    opts.identitySessionId
      ? s.identity.verificationSessions.retrieve(opts.identitySessionId).then(syncIdentitySession)
      : null,
    opts.accountId ? s.accounts.retrieve(opts.accountId).then(syncConnectAccount) : null,
    opts.checkoutSessionId ? s.checkout.sessions.retrieve(opts.checkoutSessionId).then(syncCheckoutSession) : null,
  ]);
}
