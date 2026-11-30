import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { closePosting } from "@/app/postings/actions";

const CARE_TYPE_LABEL: Record<string, string> = {
  CHILDCARE: "Childcare",
  ELDERCARE: "Eldercare",
  FAMILY_CARE: "Family care",
};

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Open",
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
    },
  });

  if (!posting) notFound();
  if (posting.familyProfileId !== familyProfile.id) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-accent">
            {CARE_TYPE_LABEL[posting.careType] ?? posting.careType}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">
            {posting.title}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {STATUS_LABEL[posting.status]}
            {posting.city ? ` · ${[posting.city, posting.state].filter(Boolean).join(", ")}` : ""}
          </p>
        </div>
        {posting.status === "OPEN" && (
          <form action={closePosting.bind(null, posting.id)}>
            <button
              type="submit"
              className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted hover:border-danger/40 hover:text-danger"
            >
              Close posting
            </button>
          </form>
        )}
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <p className="whitespace-pre-wrap text-sm text-foreground/80">
          {posting.description}
        </p>
        {posting.scheduleNotes && (
          <p className="mt-3 text-sm text-muted">
            <span className="font-medium text-foreground">Schedule:</span>{" "}
            {posting.scheduleNotes}
          </p>
        )}
        {posting.requirements.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {posting.requirements.map((r) => (
              <span
                key={r}
                className="rounded-full bg-background px-2.5 py-1 text-xs text-foreground/80"
              >
                {r}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Booking requests
          </h2>
          <Link
            href="/caregivers"
            className="text-sm font-medium text-primary hover:underline"
          >
            Find a caregiver →
          </Link>
        </div>

        {posting.bookings.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No booking requests yet. Browse caregivers and request a booking
            against this posting.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {posting.bookings.map((booking) => (
              <li key={booking.id}>
                <Link
                  href={`/bookings/${booking.id}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm hover:border-primary/40"
                >
                  <span className="font-medium text-foreground">
                    {booking.caregiverProfile.displayName}
                  </span>
                  <span className="text-muted">{booking.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
