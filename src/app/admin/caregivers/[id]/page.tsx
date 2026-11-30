import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { overrideVerification } from "@/app/admin/actions";
import { TrustBadge } from "@/components/trust-badge";

const STATUS_OPTIONS = ["NOT_STARTED", "PENDING", "VERIFIED", "FAILED", "EXPIRED"];

export default async function AdminCaregiverDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser();
  const { id } = await params;

  const caregiver = await prisma.caregiverProfile.findUnique({
    where: { id },
    include: {
      verification: true,
      incidentsAbout: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!caregiver) notFound();

  const actions = caregiver.verification
    ? await prisma.adminAction.findMany({
        where: {
          OR: [
            { targetType: "Verification", targetId: caregiver.verification.id },
            { targetType: "CaregiverProfile", targetId: caregiver.id },
          ],
        },
        include: { admin: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : [];

  const v = caregiver.verification;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/admin/caregivers" className="text-sm text-primary hover:underline">
        ← Caregiver verification
      </Link>

      <div className="mt-3 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">
          {caregiver.displayName}
        </h1>
        <TrustBadge tier={v?.tier ?? "UNVERIFIED"} />
      </div>
      <p className="mt-1 text-sm text-muted">
        <Link href={`/caregivers/${caregiver.id}`} className="text-primary hover:underline">
          View public profile
        </Link>
      </p>

      {v && (
        <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">
            Manual override
          </h2>
          <p className="mt-1 text-sm text-muted">
            Overrides recompute the tier from these three statuses — the tier
            itself isn&apos;t editable directly.
          </p>
          <form
            key={v.updatedAt.toISOString()}
            action={overrideVerification.bind(null, caregiver.id)}
            className="mt-4 space-y-4"
          >
            <StatusField label="Identity check" name="identityStatus" value={v.identityStatus} />
            <StatusField
              label="Background check"
              name="backgroundCheckStatus"
              value={v.backgroundCheckStatus}
            />
            <StatusField
              label="Reference check"
              name="referencesStatus"
              value={v.referencesStatus}
            />
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                name="continuousMonitoringEnabled"
                defaultChecked={v.continuousMonitoringEnabled}
              />
              Continuous monitoring active
            </label>
            <label className="block">
              <span className="text-sm font-medium text-foreground">
                Notes (internal)
              </span>
              <textarea name="notes" rows={2} className="input" />
            </label>
            <button className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
              Save override
            </button>
          </form>
        </section>
      )}

      {caregiver.incidentsAbout.length > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">
            Incidents about this caregiver
          </h2>
          <ul className="mt-3 space-y-2">
            {caregiver.incidentsAbout.map((incident) => (
              <li key={incident.id}>
                <Link
                  href={`/admin/incidents/${incident.id}`}
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-background"
                >
                  <span className="text-foreground">
                    {incident.category.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted">{incident.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {actions.length > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">
            Admin action history
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {actions.map((a) => (
              <li key={a.id}>
                {new Date(a.createdAt).toLocaleString()} — {a.admin.email}{" "}
                {a.action.replaceAll("_", " ")}
                {a.notes && `: "${a.notes}"`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function StatusField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <select name={name} defaultValue={value} className="input">
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
