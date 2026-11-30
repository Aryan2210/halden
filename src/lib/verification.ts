import type {
  VerificationTier,
  VerificationStatus,
} from "@/generated/prisma/client";

export const TIER_INFO: Record<
  VerificationTier,
  { label: string; description: string }
> = {
  UNVERIFIED: {
    label: "Not yet verified",
    description:
      "This caregiver hasn't completed Wardwell's verification process yet.",
  },
  IDENTITY_VERIFIED: {
    label: "Identity verified",
    description:
      "Government ID and a live selfie were cross-checked. Background check and references are still pending.",
  },
  BACKGROUND_CHECKED: {
    label: "Background checked",
    description:
      "Identity confirmed and a background check has been completed.",
  },
  FULLY_VERIFIED: {
    label: "Fully verified",
    description:
      "Identity confirmed, background checked with continuous monitoring active, and references checked.",
  },
};

export const CHECK_EXPLANATIONS = {
  identity: {
    label: "Identity check",
    description:
      "Confirms this person is who they say they are, using a government ID and a live selfie — not just a name and email.",
  },
  background: {
    label: "Background check",
    description:
      "A criminal background check run through Checkr, re-run continuously rather than once at signup, so new records surface automatically.",
  },
  references: {
    label: "Reference check",
    description:
      "Wardwell contacts the references this caregiver listed with a structured set of questions and logs what they say — summarized here, not just collected and filed away.",
  },
} as const satisfies Record<string, { label: string; description: string }>;

export function statusLabel(status: VerificationStatus): string {
  switch (status) {
    case "NOT_STARTED":
      return "Not started";
    case "PENDING":
      return "In progress";
    case "VERIFIED":
      return "Complete";
    case "FAILED":
      return "Did not pass";
    case "EXPIRED":
      return "Expired — re-check needed";
  }
}

export function statusTone(
  status: VerificationStatus,
): "positive" | "pending" | "negative" | "neutral" {
  switch (status) {
    case "VERIFIED":
      return "positive";
    case "PENDING":
      return "pending";
    case "FAILED":
    case "EXPIRED":
      return "negative";
    case "NOT_STARTED":
      return "neutral";
  }
}

/**
 * The tier shown on badges is always derived from the three component
 * statuses — never set directly — so it can't drift out of sync with what
 * actually passed. Same rule Phase 2's webhook handlers will call after
 * updating a component status.
 */
export function computeTier(statuses: {
  identityStatus: VerificationStatus;
  backgroundCheckStatus: VerificationStatus;
  referencesStatus: VerificationStatus;
}): VerificationTier {
  const { identityStatus, backgroundCheckStatus, referencesStatus } = statuses;
  if (
    identityStatus === "VERIFIED" &&
    backgroundCheckStatus === "VERIFIED" &&
    referencesStatus === "VERIFIED"
  ) {
    return "FULLY_VERIFIED";
  }
  if (identityStatus === "VERIFIED" && backgroundCheckStatus === "VERIFIED") {
    return "BACKGROUND_CHECKED";
  }
  if (identityStatus === "VERIFIED") {
    return "IDENTITY_VERIFIED";
  }
  return "UNVERIFIED";
}
