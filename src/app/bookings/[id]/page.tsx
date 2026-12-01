import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  cancelBooking,
  completeBooking,
  respondToBooking,
  submitReview,
} from "@/app/bookings/actions";
import { startConversation } from "@/app/messages/actions";

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-warn-soft text-warn",
  ACCEPTED: "bg-primary-soft text-primary",
  DECLINED: "bg-border/60 text-muted",
  CANCELLED: "bg-border/60 text-muted",
  COMPLETED: "bg-primary text-primary-foreground",
};

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireDbUser();

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      posting: true,
      familyProfile: true,
      caregiverProfile: true,
      review: true,
    },
  });
  if (!booking) notFound();

  const isFamily = user.familyProfile?.id === booking.familyProfileId;
  const isCaregiver = user.caregiverProfile?.id === booking.caregiverProfileId;
  if (!isFamily && !isCaregiver) redirect("/bookings");

  const counterpart = isFamily ? booking.caregiverProfile : booking.familyProfile;
  const counterpartCaregiverId = isFamily ? booking.caregiverProfile.id : null;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">
            {booking.posting.title}
          </h1>
          <p className="mt-1 text-sm text-muted">with {counterpart.displayName}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[booking.status]}`}
        >
          {booking.status}
        </span>
      </div>

      <section className="mt-6 card p-6 text-sm">
        <dl className="space-y-2">
          <Row label="Start" value={new Date(booking.startTime).toLocaleString()} />
          <Row label="End" value={new Date(booking.endTime).toLocaleString()} />
          <Row label="Rate" value={`$${(booking.rateCents / 100).toFixed(2)}/hr`} />
        </dl>
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        {isCaregiver && booking.status === "REQUESTED" && (
          <>
            <form action={respondToBooking.bind(null, booking.id, "ACCEPTED")}>
              <button className="btn-primary">
                Accept
              </button>
            </form>
            <form action={respondToBooking.bind(null, booking.id, "DECLINED")}>
              <button className="btn border border-border bg-surface text-foreground hover:border-danger/40 hover:text-danger">
                Decline
              </button>
            </form>
          </>
        )}

        {isFamily && booking.status === "ACCEPTED" && (
          <form action={completeBooking.bind(null, booking.id)}>
            <button className="btn-primary">
              Mark as completed
            </button>
          </form>
        )}

        {(booking.status === "REQUESTED" || booking.status === "ACCEPTED") && (
          <form action={cancelBooking.bind(null, booking.id)}>
            <button className="btn border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger">
              Cancel
            </button>
          </form>
        )}

        {isFamily && counterpartCaregiverId && (
          <form action={startConversation.bind(null, counterpartCaregiverId)}>
            <button className="btn-secondary">
              Message
            </button>
          </form>
        )}

        <Link
          href={`/incidents/new?bookingId=${booking.id}`}
          className="btn border border-border bg-surface text-danger hover:border-danger/40 hover:text-danger"
        >
          Report a concern
        </Link>
      </div>

      {isFamily && booking.status === "COMPLETED" && (
        <section className="mt-8 card p-6">
          <h2 className="font-display text-2xl text-foreground">
            {booking.review ? "Your review" : "Leave a review"}
          </h2>
          {booking.review ? (
            <p className="mt-2 text-sm text-foreground/80">
              ★ {booking.review.rating} — {booking.review.body}
            </p>
          ) : (
            <form
              action={submitReview.bind(null, booking.id)}
              className="mt-3 space-y-3"
            >
              <label className="block">
                <span className="text-sm font-medium text-foreground">
                  Rating
                </span>
                <select name="rating" required className="input w-32">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} star{n === 1 ? "" : "s"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-foreground">
                  Review
                </span>
                <textarea name="body" rows={3} className="input" />
              </label>
              <button className="btn-primary">
                Submit review
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="text-foreground">{value}</dd>
    </div>
  );
}
