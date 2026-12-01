import Link from "next/link";
import type { CaregiverProfile, Verification } from "@/generated/prisma/client";
import { TrustBadge } from "@/components/trust-badge";
import { Avatar } from "@/components/avatar";
import { CARE_TYPE_LABEL } from "@/lib/labels";

type CardCaregiver = CaregiverProfile & {
  verification: Verification | null;
  _count?: { reviewsReceived: number };
};

export function CaregiverCard({ caregiver }: { caregiver: CardCaregiver }) {
  const location = [caregiver.city, caregiver.state].filter(Boolean).join(", ");
  const reviews = caregiver._count?.reviewsReceived ?? 0;

  return (
    <Link
      href={`/caregivers/${caregiver.id}`}
      className="card group flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-[0_12px_32px_-16px_rgba(0,0,0,0.18)]"
    >
      <div className="flex items-start gap-4">
        <Avatar name={caregiver.displayName} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-2xl leading-tight text-foreground">
            {caregiver.displayName}
          </p>
          <p className="mt-0.5 text-sm text-muted">
            {location || "Location not listed"}
            {caregiver.experienceYears ? ` · ${caregiver.experienceYears} yrs` : ""}
          </p>
        </div>
      </div>

      {caregiver.bio && (
        <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-foreground/75">
          {caregiver.bio}
        </p>
      )}

      <p className="mb-6 mt-4 text-xs text-muted">
        {caregiver.careTypes.map((t) => CARE_TYPE_LABEL[t] ?? t).join(" · ")}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        <TrustBadge tier={caregiver.verification?.tier ?? "UNVERIFIED"} />
        <span className="text-sm text-foreground">
          {caregiver.hourlyRateCents ? (
            <>
              <span className="font-medium">${(caregiver.hourlyRateCents / 100).toFixed(0)}</span>
              <span className="text-muted">/hr</span>
            </>
          ) : (
            <span className="text-muted">Rate on request</span>
          )}
          {reviews > 0 && <span className="ml-2 text-muted">· {reviews} review{reviews === 1 ? "" : "s"}</span>}
        </span>
      </div>
    </Link>
  );
}
