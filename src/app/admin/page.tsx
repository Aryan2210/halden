import Link from "next/link";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminOverviewPage() {
  await requireAdminUser();

  const [openIncidents, needsReviewIncidents, totalCaregivers, unverifiedCount] =
    await Promise.all([
      prisma.incident.count({ where: { status: "OPEN" } }),
      prisma.incident.count({ where: { status: "UNDER_REVIEW" } }),
      prisma.caregiverProfile.count(),
      prisma.verification.count({ where: { tier: "UNVERIFIED" } }),
    ]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">Trust &amp; safety</h1>
      <p className="mt-1 text-sm text-muted">
        Internal dashboard — not visible to families or caregivers.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/incidents"
          className="rounded-2xl border border-border bg-surface p-6 hover:border-primary/40"
        >
          <p className="text-sm text-muted">Incident queue</p>
          <p className="mt-1 text-3xl font-semibold text-foreground">
            {openIncidents + needsReviewIncidents}
          </p>
          <p className="mt-1 text-sm text-muted">
            {openIncidents} open &middot; {needsReviewIncidents} under review
          </p>
        </Link>

        <Link
          href="/admin/caregivers"
          className="rounded-2xl border border-border bg-surface p-6 hover:border-primary/40"
        >
          <p className="text-sm text-muted">Caregiver verification</p>
          <p className="mt-1 text-3xl font-semibold text-foreground">
            {totalCaregivers}
          </p>
          <p className="mt-1 text-sm text-muted">
            {unverifiedCount} not yet verified
          </p>
        </Link>
      </div>
    </div>
  );
}
