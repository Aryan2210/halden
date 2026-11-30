import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDbUser } from "@/lib/auth";
import { TrustPanel } from "@/components/trust-panel";
import { startConversation } from "@/app/messages/actions";

const CARE_TYPE_LABEL: Record<string, string> = {
  CHILDCARE: "Childcare",
  ELDERCARE: "Eldercare",
  FAMILY_CARE: "Family care",
};

const DAY_LABEL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function CaregiverProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const caregiver = await prisma.caregiverProfile.findUnique({
    where: { id },
    include: {
      verification: { include: { references: true } },
      availability: true,
      reviewsReceived: {
        include: { author: { include: { familyProfile: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!caregiver) notFound();

  const avgRating =
    caregiver.reviewsReceived.length > 0
      ? caregiver.reviewsReceived.reduce((sum, r) => sum + r.rating, 0) /
        caregiver.reviewsReceived.length
      : null;

  const dbUser = await getDbUser();
  const isFamily = Boolean(dbUser?.familyProfile);
  const location = [caregiver.city, caregiver.state].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {caregiver.displayName}
          </h1>
          {location && <p className="mt-1 text-sm text-muted">{location}</p>}
          {avgRating !== null && (
            <p className="mt-1 text-sm text-foreground/80">
              ★ {avgRating.toFixed(1)} ({caregiver.reviewsReceived.length}{" "}
              review{caregiver.reviewsReceived.length === 1 ? "" : "s"})
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {isFamily ? (
            <>
              <form action={startConversation.bind(null, caregiver.id)}>
                <button
                  type="submit"
                  className="rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
                >
                  Message
                </button>
              </form>
              <Link
                href={`/bookings/new?caregiverId=${caregiver.id}`}
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Request booking
              </Link>
            </>
          ) : (
            <Link
              href="/sign-up"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Sign up to message or book
            </Link>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          {caregiver.bio && (
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-foreground">About</h2>
              <p className="mt-2 text-sm text-foreground/80">{caregiver.bio}</p>
            </section>
          )}

          <TrustPanel verification={caregiver.verification} />

          {caregiver.reviewsReceived.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-foreground">
                Reviews
              </h2>
              <ul className="mt-3 space-y-4">
                {caregiver.reviewsReceived.map((review) => (
                  <li key={review.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                    <p className="text-sm font-medium text-foreground">
                      ★ {review.rating} ·{" "}
                      {review.author.familyProfile?.displayName ?? "A family"}
                    </p>
                    {review.body && (
                      <p className="mt-1 text-sm text-muted">{review.body}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-foreground">Details</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Care types</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {caregiver.careTypes.length > 0
                    ? caregiver.careTypes.map((type) => (
                        <span
                          key={type}
                          className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent"
                        >
                          {CARE_TYPE_LABEL[type] ?? type}
                        </span>
                      ))
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Experience</dt>
                <dd className="text-foreground">
                  {caregiver.experienceYears
                    ? `${caregiver.experienceYears}+ years`
                    : "Not listed"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Rate</dt>
                <dd className="text-foreground">
                  {caregiver.hourlyRateCents
                    ? `$${(caregiver.hourlyRateCents / 100).toFixed(0)}/hr`
                    : "Not listed"}
                </dd>
              </div>
              {caregiver.certifications.length > 0 && (
                <div>
                  <dt className="text-muted">Certifications</dt>
                  <dd className="text-foreground">
                    {caregiver.certifications.join(", ")}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {caregiver.availability.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-foreground">
                Availability
              </h2>
              <ul className="mt-3 space-y-1 text-sm text-foreground/80">
                {caregiver.availability
                  .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
                  .map((slot) => (
                    <li key={slot.id}>
                      {DAY_LABEL[slot.dayOfWeek]} {formatMinutes(slot.startMinute)}
                      –{formatMinutes(slot.endMinute)}
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? ":" + String(m).padStart(2, "0") : ""}${period}`;
}
