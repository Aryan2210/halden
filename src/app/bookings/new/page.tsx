import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requestBooking } from "@/app/bookings/actions";

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ caregiverId?: string }>;
}) {
  const { familyProfile } = await requireFamilyUser();
  const { caregiverId } = await searchParams;
  if (!caregiverId) notFound();

  const caregiver = await prisma.caregiverProfile.findUnique({
    where: { id: caregiverId },
  });
  if (!caregiver) notFound();

  const openPostings = await prisma.posting.findMany({
    where: { familyProfileId: familyProfile.id, status: "OPEN" },
    orderBy: { createdAt: "desc" },
  });

  const defaultRate = caregiver.hourlyRateCents
    ? (caregiver.hourlyRateCents / 100).toFixed(2)
    : "";

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Request a booking with {caregiver.displayName}
      </h1>

      {openPostings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
          You don&apos;t have an open care need posted yet.{" "}
          <Link href="/postings/new" className="font-medium text-primary hover:underline">
            Post one first
          </Link>
          , then come back here to request a booking.
        </div>
      ) : (
        <form action={requestBooking} className="mt-8 space-y-5">
          <input type="hidden" name="caregiverProfileId" value={caregiver.id} />

          <label className="block">
            <span className="text-sm font-medium text-foreground">
              Which care need is this for?
            </span>
            <select name="postingId" required className="input">
              {openPostings.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-foreground">
                Start
              </span>
              <input
                type="datetime-local"
                name="startTime"
                required
                className="input"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-foreground">End</span>
              <input
                type="datetime-local"
                name="endTime"
                required
                className="input"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-foreground">
              Hourly rate ($)
            </span>
            <input
              type="number"
              name="rate"
              min={0}
              step="0.01"
              defaultValue={defaultRate}
              required
              className="input"
            />
          </label>

          <button
            type="submit"
            className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Send booking request
          </button>
        </form>
      )}
    </div>
  );
}
