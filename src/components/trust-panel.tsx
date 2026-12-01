import type {
  References as ReferenceRow,
  Verification,
} from "@/generated/prisma/client";
import {
  CHECK_EXPLANATIONS,
  TIER_INFO,
  statusLabel,
  statusTone,
} from "@/lib/verification";
import { TrustBadge } from "@/components/trust-badge";

const TONE_DOT: Record<string, string> = {
  positive: "bg-primary",
  pending: "bg-warn",
  negative: "bg-danger",
  neutral: "bg-muted/50",
};

type VerificationWithReferences = Verification & {
  references: ReferenceRow[];
};

export function TrustPanel({
  verification,
}: {
  verification: VerificationWithReferences | null;
}) {
  const tier = verification?.tier ?? "UNVERIFIED";
  const tierInfo = TIER_INFO[tier];

  const rows = [
    {
      key: "identity",
      status: verification?.identityStatus ?? "NOT_STARTED",
    },
    {
      key: "background",
      status: verification?.backgroundCheckStatus ?? "NOT_STARTED",
    },
    {
      key: "references",
      status: verification?.referencesStatus ?? "NOT_STARTED",
    },
  ] as const;

  return (
    <section className="card p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Trust &amp; safety</p>
          <h2 className="mt-2 font-display text-2xl text-foreground">
            What &ldquo;verified&rdquo; means here
          </h2>
          <p className="mt-1 text-sm text-muted">{tierInfo.description}</p>
        </div>
        <TrustBadge tier={tier} />
      </div>

      {verification?.continuousMonitoringEnabled &&
        verification.continuousMonitoringSince && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-primary/15 bg-primary-soft px-4 py-2.5 text-sm text-primary">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Continuously monitored since{" "}
            {formatDate(verification.continuousMonitoringSince)}
          </div>
        )}

      <ul className="mt-6 divide-y divide-border border-y border-border">
        {rows.map(({ key, status }) => {
          const info = CHECK_EXPLANATIONS[key];
          const tone = statusTone(status);
          return (
            <li key={key} className="flex items-start gap-3 py-4">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT[tone]}`}
                aria-hidden
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {info.label}{" "}
                  <span className="font-normal text-muted">
                    · {statusLabel(status)}
                  </span>
                </p>
                <p className="text-sm text-muted">{info.description}</p>
              </div>
            </li>
          );
        })}
      </ul>

      {verification && verification.references.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">
            What references said
          </p>
          <ul className="mt-2 space-y-2">
            {verification.references
              .filter((r) => r.summary)
              .map((r) => (
                <li key={r.id} className="text-sm text-muted">
                  <span className="font-medium text-foreground/80">
                    {r.relationship}:
                  </span>{" "}
                  {r.summary}
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}
