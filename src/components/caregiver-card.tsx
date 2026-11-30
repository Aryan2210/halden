import Link from "next/link";
import type {
  CaregiverProfile,
  Verification,
} from "@/generated/prisma/client";
import { TrustBadge } from "@/components/trust-badge";

const CARE_TYPE_LABEL: Record<string, string> = {
  CHILDCARE: "Childcare",
  ELDERCARE: "Eldercare",
  FAMILY_CARE: "Family care",
};

type CardCaregiver = CaregiverProfile & {
  verification: Verification | null;
  _count?: { reviewsReceived: number };
};

export function CaregiverCard({ caregiver }: { caregiver: CardCaregiver }) {
  const location = [caregiver.city, caregiver.state].filter(Boolean).join(", ");

  return (
    <Link
      href={`/caregivers/${caregiver.id}`}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-foreground">
            {caregiver.displayName}
          </p>
          {location && <p className="text-sm text-muted">{location}</p>}
        </div>
        <TrustBadge tier={caregiver.verification?.tier ?? "UNVERIFIED"} />
      </div>

      {caregiver.bio && (
        <p className="line-clamp-2 text-sm text-foreground/80">
          {caregiver.bio}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {caregiver.careTypes.map((type) => (
          <span
            key={type}
            className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent"
          >
            {CARE_TYPE_LABEL[type] ?? type}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-2 text-sm">
        <span className="text-muted">
          {caregiver.experienceYears
            ? `${caregiver.experienceYears}+ yrs experience`
            : "Experience not listed"}
        </span>
        {caregiver.hourlyRateCents && (
          <span className="font-medium text-foreground">
            ${(caregiver.hourlyRateCents / 100).toFixed(0)}/hr
          </span>
        )}
      </div>
    </Link>
  );
}
