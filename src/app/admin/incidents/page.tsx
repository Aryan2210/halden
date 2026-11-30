import Link from "next/link";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { IncidentStatus } from "@/generated/prisma/client";

const STATUSES: { value: IncidentStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "OPEN", label: "Open" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "ESCALATED", label: "Escalated" },
];

const STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-danger-soft text-danger",
  UNDER_REVIEW: "bg-warn-soft text-warn",
  RESOLVED: "bg-primary-soft text-primary",
  ESCALATED: "bg-danger text-white",
};

export default async function AdminIncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminUser();
  const { status } = await searchParams;
  const filter = STATUSES.some((s) => s.value === status) ? status : "OPEN";

  const incidents = await prisma.incident.findMany({
    where: filter && filter !== "ALL" ? { status: filter as IncidentStatus } : undefined,
    include: {
      reporter: { include: { familyProfile: true, caregiverProfile: true } },
      subjectCaregiverProfile: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">Incident queue</h1>

      <div className="mt-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s.value}
            href={`/admin/incidents?status=${s.value}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              filter === s.value
                ? "bg-primary text-primary-foreground"
                : "border border-border text-foreground/80 hover:border-primary/40"
            }`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {incidents.length === 0 ? (
        <p className="mt-8 text-sm text-muted">Nothing in this queue.</p>
      ) : (
        <ul className="mt-6 space-y-2">
          {incidents.map((incident) => {
            const reporterName =
              incident.reporter.familyProfile?.displayName ??
              incident.reporter.caregiverProfile?.displayName ??
              incident.reporter.email;
            return (
              <li key={incident.id}>
                <Link
                  href={`/admin/incidents/${incident.id}`}
                  className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface px-5 py-4 hover:border-primary/40"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {incident.category.replaceAll("_", " ")}
                      {incident.subjectCaregiverProfile && (
                        <span className="text-muted">
                          {" "}
                          — about {incident.subjectCaregiverProfile.displayName}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 line-clamp-1 text-sm text-muted">
                      {incident.description}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Reported by {reporterName} ·{" "}
                      {new Date(incident.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[incident.status]}`}
                  >
                    {incident.status.replaceAll("_", " ")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
