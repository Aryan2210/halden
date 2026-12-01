"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { requireCaregiverUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appUrl, stripe } from "@/lib/integrations/stripe";
import { createCandidate, createInvitation } from "@/lib/integrations/checkr";
import { updateVerification } from "@/lib/integrations/sync";

async function ensureVerification(caregiverProfileId: string) {
  return prisma.verification.upsert({
    where: { caregiverProfileId },
    update: {},
    create: { caregiverProfileId },
  });
}

/** Stripe Identity: government ID + live selfie, on Stripe's hosted page. */
export async function startIdentityVerification() {
  const { caregiverProfile } = await requireCaregiverUser();
  const verification = await ensureVerification(caregiverProfile.id);
  if (verification.identityStatus === "VERIFIED") redirect("/verification");

  const session = await stripe().identity.verificationSessions.create({
    type: "document",
    options: { document: { require_matching_selfie: true, require_live_capture: true } },
    metadata: { caregiverProfileId: caregiverProfile.id },
    return_url: appUrl("/verification?from=identity"),
  });

  await updateVerification(
    { id: verification.id },
    { identityStatus: "PENDING", identityProvider: "stripe_identity", identityCheckId: session.id },
  );

  if (!session.url) throw new Error("Stripe didn't return a verification link. Try again.");
  redirect(session.url);
}

/** Checkr: create the candidate once, then send them through Checkr's hosted apply flow. */
export async function startBackgroundCheck(formData: FormData) {
  const { user, caregiverProfile } = await requireCaregiverUser();
  if (formData.get("consent") !== "on") {
    throw new Error("Please confirm you agree to a background check before continuing.");
  }
  const verification = await ensureVerification(caregiverProfile.id);
  if (verification.identityStatus !== "VERIFIED") {
    throw new Error("Verify your identity first — background checks run against a verified identity.");
  }
  if (verification.backgroundCheckStatus === "VERIFIED") redirect("/verification");

  // Re-use a still-open invitation instead of creating duplicates.
  if (verification.checkrInvitationUrl && verification.backgroundCheckStatus === "PENDING") {
    redirect(verification.checkrInvitationUrl);
  }

  const clerkUser = await currentUser();
  let candidateId = verification.checkrCandidateId;
  if (!candidateId) {
    const candidate = await createCandidate({
      email: user.email,
      firstName: clerkUser?.firstName ?? caregiverProfile.displayName.split(" ")[0],
      lastName: clerkUser?.lastName ?? caregiverProfile.displayName.split(" ").slice(1).join(" "),
      customId: caregiverProfile.id,
    });
    candidateId = candidate.id;
  }

  const invitation = await createInvitation({
    candidateId,
    state: caregiverProfile.state,
    city: caregiverProfile.city,
  });

  await updateVerification(
    { id: verification.id },
    {
      backgroundCheckStatus: "PENDING",
      backgroundCheckProvider: "checkr",
      checkrCandidateId: candidateId,
      checkrInvitationUrl: invitation.invitation_url,
    },
  );

  redirect(invitation.invitation_url);
}

/** Stripe Connect Express onboarding, so caregivers can be paid for bookings. */
export async function startPayoutOnboarding() {
  const { user, caregiverProfile } = await requireCaregiverUser();
  const s = stripe();

  let accountId = caregiverProfile.stripeAccountId;
  if (!accountId) {
    // Accounts v2: caregivers are "recipients" that receive transfers from
    // destination charges. The platform collects fees and covers losses.
    const account = await s.v2.core.accounts.create({
      contact_email: user.email,
      display_name: caregiverProfile.displayName,
      identity: { country: "US", entity_type: "individual" },
      dashboard: "express",
      defaults: {
        responsibilities: { fees_collector: "application", losses_collector: "application" },
      },
      configuration: {
        recipient: {
          capabilities: { stripe_balance: { stripe_transfers: { requested: true } } },
        },
      },
      metadata: { caregiverProfileId: caregiverProfile.id },
    });
    accountId = account.id;
    await prisma.caregiverProfile.update({
      where: { id: caregiverProfile.id },
      data: { stripeAccountId: accountId },
    });
  }

  const link = await s.v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        refresh_url: appUrl("/verification?from=payouts&retry=1"),
        return_url: appUrl("/verification?from=payouts"),
      },
    },
  });
  redirect(link.url);
}

export async function openPayoutDashboard() {
  const { caregiverProfile } = await requireCaregiverUser();
  if (!caregiverProfile.stripeAccountId) redirect("/verification");
  const link = await stripe().accounts.createLoginLink(caregiverProfile.stripeAccountId);
  redirect(link.url);
}
