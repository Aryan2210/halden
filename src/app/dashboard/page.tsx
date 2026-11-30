import Link from "next/link";
import { redirect } from "next/navigation";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TrustBadge } from "@/components/trust-badge";

const POSTING_STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-primary-soft text-primary",
  BOOKED: "bg-warn-soft text-warn",
  CLOSED: "bg-border/60 text-muted",
  CANCELLED: "bg-border/60 text-muted",
};

export default async function DashboardPage() {
  const user = await requireDbUser();
  if (user.role === "ADMIN") redirect("/admin");

  if (user.familyProfile) {
    const familyProfile = user.familyProfile;
    const [postings, bookings] = await Promise.all([
      prisma.posting.findMany({
        where: { familyProfileId: familyProfile.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        where: { familyProfileId: familyProfile.id },
        include: { caregiverProfile: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-2xl font-semibold text-foreground">
          Welcome back, {familyProfile.displayName}
        </h1>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Your care needs
              </h2>
              <Link
                href="/postings/new"
                className="text-sm font-medium text-primary hover:underline"
              >
                + New
              </Link>
            </div>
            {postings.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                You haven&apos;t posted a care need yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {postings.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/postings/${p.id}`}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-background"
                    >
                      <span className="text-foreground">{p.title}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${POSTING_STATUS_STYLE[p.status]}`}
                      >
                        {p.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Recent bookings
              </h2>
              <Link
                href="/bookings"
                className="text-sm font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No bookings yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {bookings.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`/bookings/${b.id}`}
                      className="block rounded-lg px-2 py-1.5 text-sm text-foreground hover:bg-background"
                    >
                      {b.caregiverProfile.displayName} · {b.status}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/caregivers"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Find a caregiver
          </Link>
          <Link
            href="/messages"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
          >
            Messages
          </Link>
        </div>
      </div>
    );
  }

  const caregiverProfile = user.caregiverProfile!;
  const [verification, requests, bookings] = await Promise.all([
    prisma.verification.findUnique({
      where: { caregiverProfileId: caregiverProfile.id },
    }),
    prisma.booking.findMany({
      where: { caregiverProfileId: caregiverProfile.id, status: "REQUESTED" },
      include: { familyProfile: true, posting: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      where: { caregiverProfileId: caregiverProfile.id },
      include: { familyProfile: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">
          Welcome back, {caregiverProfile.displayName}
        </h1>
        <TrustBadge tier={verification?.tier ?? "UNVERIFIED"} />
      </div>
      <p className="mt-1 text-sm text-muted">
        <Link href={`/caregivers/${caregiverProfile.id}`} className="text-primary hover:underline">
          View your public profile
        </Link>
        . Verification (identity, background check, references) is completed
        in Phase 2 of this build — see AUDIT.md.
      </p>

      {requests.length > 0 && (
        <section className="mt-8 rounded-2xl border border-warn/40 bg-warn-soft p-6">
          <h2 className="text-base font-semibold text-foreground">
            Booking requests awaiting your response
          </h2>
          <ul className="mt-3 space-y-2">
            {requests.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/bookings/${b.id}`}
                  className="flex items-center justify-between rounded-lg bg-surface px-4 py-3 text-sm hover:border-primary/40"
                >
                  <span className="text-foreground">
                    {b.familyProfile.displayName} · {b.posting.title}
                  </span>
                  <span className="text-warn">Respond →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Recent bookings
          </h2>
          <Link
            href="/bookings"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        {bookings.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No bookings yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/bookings/${b.id}`}
                  className="block rounded-lg px-2 py-1.5 text-sm text-foreground hover:bg-background"
                >
                  {b.familyProfile.displayName} · {b.status}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6">
        <Link
          href="/messages"
          className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
        >
          Messages
        </Link>
      </div>
    </div>
  );
}
