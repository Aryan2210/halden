import Link from "next/link";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TrustBadge } from "@/components/trust-badge";

export default async function AdminCaregiversPage() {
  await requireAdminUser();

  const caregivers = await prisma.caregiverProfile.findMany({
    include: {
      verification: true,
      _count: {
        select: {
          incidentsAbout: { where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Caregiver verification
      </h1>
      <p className="mt-1 text-sm text-muted">
        Review and manually resolve verification edge cases.
      </p>

      <ul className="mt-6 space-y-2">
        {caregivers.map((c) => (
          <li key={c.id}>
            <Link
              href={`/admin/caregivers/${c.id}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-5 py-4 hover:border-primary/40"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  {c.displayName}
                </p>
                {c._count.incidentsAbout > 0 && (
                  <p className="mt-1 text-xs font-medium text-danger">
                    {c._count.incidentsAbout} open incident
                    {c._count.incidentsAbout === 1 ? "" : "s"}
                  </p>
                )}
              </div>
              <TrustBadge tier={c.verification?.tier ?? "UNVERIFIED"} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
