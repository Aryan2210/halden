import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { closePosting } from "@/app/postings/actions";
import { setApplicationStatus } from "@/app/jobs/actions";
import { startConversation } from "@/app/messages/actions";
import { CARE_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { TrustBadge } from "@/components/trust-badge";
import { Avatar } from "@/components/avatar";
import { ApplicationStatus } from "@/components/application-status";

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Open — visible on the job board",
  BOOKED: "Booked",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

export default async function PostingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { familyProfile } = await requireFamilyUser();

  const posting = await prisma.posting.findUnique({
    where: { id },
    include: {
      bookings: {
        include: { caregiverProfile: true },
        orderBy: { createdAt: "desc" },
      },
      applications: {
        where: { status: { not: "WITHDRAWN" } },
        include: { caregiverProfile: { include: { verification: true } } },
        orderBy: [{ status: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!posting) notFound();
  if (posting.familyProfileId !== familyProfile.id) redirect(`/jobs/${posting.id}`);

  return (
    <div className="page-narrow">
      <Link href="/dashboard" className="text-sm text-muted hover:text-foreground">← Dashboard</Link>
      <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{CARE_TYPE_LABEL[posting.careType] ?? posting.careType}</p>
          <h1 className="page-title mt-3">{posting.title}</h1>
          <p className="mt-3 text-sm text-muted">
            {STATUS_LABEL[posting.status]}
            {posting.city ? ` · ${[posting.city, posting.state].filter(Boolean).join(", ")}` : ""}
          </p>
        </div>
        {posting.status === "OPEN" && (
          <form action={closePosting.bind(null, posting.id)}>
            <button
              type="submit"
              className="btn border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
            >
              Close posting
            </button>
          </form>
        )}
      </div>

      <section className="mt-8 card p-7">
        <p className="whitespace-pre-wrap leading-relaxed text-foreground/85">{posting.description}</p>
        {posting.scheduleNotes && (
          <p className="mt-4 text-sm text-muted">
            <span className="text-foreground">Schedule:</span> {posting.scheduleNotes}
          </p>
        )}
        {posting.requirements.length > 0 && (
          <p className="mt-2 text-sm text-muted">
            <span className="text-foreground">Looking for:</span> {posting.requirements.join(" · ")}
          </p>
        )}
      </section>

      <section className="mt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl text-foreground">
            Applicants <span className="text-muted">({posting.applications.length})</span>
          </h2>
        </div>
        {posting.applications.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No applications yet. Open postings appear on the{" "}
            <Link href="/jobs" className="underline underline-offset-4">job board</Link>, or you can{" "}
            <Link href="/caregivers" className="underline underline-offset-4">reach out to caregivers directly</Link>.
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {posting.applications.map((app) => (
              <li key={app.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <Link href={`/caregivers/${app.caregiverProfile.id}`} className="flex items-center gap-3">
                    <Avatar name={app.caregiverProfile.displayName} />
                    <div>
                      <p className="font-display text-xl leading-tight hover:underline">{app.caregiverProfile.displayName}</p>
                      <p className="text-xs text-muted">
                        {app.caregiverProfile.experienceYears ?? 0} yrs ·{" "}
                        {app.caregiverProfile.hourlyRateCents ? `$${app.caregiverProfile.hourlyRateCents / 100}/hr` : "rate on request"} · applied {timeAgo(app.createdAt)}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2">
                    <TrustBadge tier={app.caregiverProfile.verification?.tier ?? "UNVERIFIED"} />
                    <ApplicationStatus status={app.status} />
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">{app.message}</p>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <form action={startConversation.bind(null, app.caregiverProfile.id)}>
                    <button className="btn-secondary py-2">Message</button>
                  </form>
                  {posting.status === "OPEN" && (
                    <Link href={`/bookings/new?caregiverId=${app.caregiverProfile.id}&postingId=${posting.id}`} className="btn-primary py-2">
                      Request booking
                    </Link>
                  )}
                  {app.status !== "SHORTLISTED" && (
                    <form action={setApplicationStatus.bind(null, app.id, "SHORTLISTED")}>
                      <button className="btn-ghost py-2">Shortlist</button>
                    </form>
                  )}
                  {app.status !== "DECLINED" && (
                    <form action={setApplicationStatus.bind(null, app.id, "DECLINED")}>
                      <button className="btn-ghost py-2 text-muted hover:text-danger">Decline</button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-14">
        <h2 className="font-display text-3xl text-foreground">Booking requests</h2>
        {posting.bookings.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No booking requests for this posting yet.</p>
        ) : (
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {posting.bookings.map((booking) => (
              <li key={booking.id}>
                <Link href={`/bookings/${booking.id}`} className="flex items-center justify-between py-4 text-sm hover:text-foreground">
                  <span className="text-foreground">{booking.caregiverProfile.displayName}</span>
                  <span className="text-muted">{booking.status.toLowerCase()} →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
