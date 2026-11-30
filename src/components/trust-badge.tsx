import type { VerificationTier } from "@/generated/prisma/client";
import { TIER_INFO } from "@/lib/verification";

const TIER_STYLES: Record<VerificationTier, string> = {
  UNVERIFIED: "bg-border/60 text-muted",
  IDENTITY_VERIFIED: "bg-warn-soft text-warn",
  BACKGROUND_CHECKED: "bg-primary-soft text-primary",
  FULLY_VERIFIED: "bg-primary text-primary-foreground",
};

export function TrustBadge({
  tier,
  className = "",
}: {
  tier: VerificationTier;
  className?: string;
}) {
  const info = TIER_INFO[tier];
  return (
    <span
      title={info.description}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${TIER_STYLES[tier]} ${className}`}
    >
      <TierIcon tier={tier} />
      {info.label}
    </span>
  );
}

function TierIcon({ tier }: { tier: VerificationTier }) {
  if (tier === "UNVERIFIED") {
    return (
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
      <path
        d="M3.5 8.5l3 3 6-6.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
