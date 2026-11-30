import Link from "next/link";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-warn-soft text-warn",
  ACCEPTED: "bg-primary-soft text-primary",
  DECLINED: "bg-border/60 text-muted",
  CANCELLED: "bg-border/60 text-muted",
  COMPLETED: "bg-primary text-primary-foreground",
};

export default async function BookingsPage() {
  const user = await requireDbUser();

  const bookings = await prisma.booking.findMany({
    where: user.familyProfile
      ? { familyProfileId: user.familyProfile.id }
      : { caregiverProfileId: user.caregiverProfile?.id },
    include: { caregiverProfile: true, familyProfile: true, posting: true },
    orderBy: { createdAt: "desc" },
  });
  const isFamily = Boolean(user.familyProfile);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">Bookings</h1>

      {bookings.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No bookings yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <Link
                href={`/bookings/${booking.id}`}
                className="flex items-center justify-between rounded-xl border border-border bg-surface px-5 py-4 hover:border-primary/40"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {booking.posting.title}
                  </p>
                  <p className="text-sm text-muted">
                    with{" "}
                    {isFamily
                      ? booking.caregiverProfile.displayName
                      : booking.familyProfile.displayName}{" "}
                    · {new Date(booking.startTime).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[booking.status]}`}
                >
                  {booking.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
