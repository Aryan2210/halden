import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveIncident } from "@/app/admin/actions";

export default async function AdminIncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser();
  const { id } = await params;

  const incident = await prisma.incident.findUnique({
    where: { id },
    include: {
      reporter: { include: { familyProfile: true, caregiverProfile: true } },
      resolver: true,
      subjectCaregiverProfile: true,
      booking: { include: { posting: true } },
    },
  });
  if (!incident) notFound();

  const reporterName =
    incident.reporter.familyProfile?.displayName ??
    incident.reporter.caregiverProfile?.displayName ??
    incident.reporter.email;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/admin/incidents" className="text-sm text-primary hover:underline">
        ← Incident queue
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-foreground">
        {incident.category.replaceAll("_", " ")}
      </h1>
      <p className="mt-1 text-sm text-muted">
        Reported by {reporterName} ({incident.reporter.email}) on{" "}
        {new Date(incident.createdAt).toLocaleString()}
      </p>

      {incident.subjectCaregiverProfile && (
        <p className="mt-1 text-sm text-muted">
          About:{" "}
          <Link
            href={`/admin/caregivers/${incident.subjectCaregiverProfile.id}`}
            className="text-primary hover:underline"
          >
            {incident.subjectCaregiverProfile.displayName}
          </Link>
        </p>
      )}
      {incident.booking && (
        <p className="mt-1 text-sm text-muted">
          Linked booking: {incident.booking.posting.title}
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <p className="whitespace-pre-wrap text-sm text-foreground/80">
          {incident.description}
        </p>
      </section>

      {incident.resolvedAt && (
        <p className="mt-4 text-sm text-muted">
          Last resolved by {incident.resolver?.email ?? "unknown"} on{" "}
          {new Date(incident.resolvedAt).toLocaleString()}
          {incident.resolutionNotes && `: "${incident.resolutionNotes}"`}
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-base font-semibold text-foreground">Respond</h2>
        <form
          key={incident.updatedAt.toISOString()}
          action={resolveIncident.bind(null, incident.id)}
          className="mt-3 space-y-3"
        >
          <label className="block">
            <span className="text-sm font-medium text-foreground">Status</span>
            <select
              name="status"
              defaultValue={incident.status}
              className="input"
            >
              <option value="OPEN">Open</option>
              <option value="UNDER_REVIEW">Under review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="ESCALATED">Escalated</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-foreground">
              Resolution notes
            </span>
            <textarea
              name="notes"
              rows={3}
              defaultValue={incident.resolutionNotes ?? ""}
              className="input"
            />
          </label>
          <button className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            Save
          </button>
        </form>
      </section>
    </div>
  );
}
