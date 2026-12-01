import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TrustBadge } from "@/components/trust-badge";
import { ApplicationStatus } from "@/components/application-status";
import { Avatar } from "@/components/avatar";
import { CARE_TYPE_LABEL, timeAgo } from "@/lib/labels";

export const metadata: Metadata = { title: "Dashboard" };

const STATUS_TEXT: Record<string, string> = {
  OPEN: "Open",
  BOOKED: "Booked",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
  REQUESTED: "Requested",
  ACCEPTED: "Confirmed",
  DECLINED: "Declined",
  COMPLETED: "Completed",
};

export default async function DashboardPage() {
  const user = await requireDbUser();
  if (user.role === "ADMIN") redirect("/admin");

  if (user.familyProfile) {
    const familyProfile = user.familyProfile;
    const [postings, bookings, saved, unread] = await Promise.all([
      prisma.posting.findMany({
        where: { familyProfileId: familyProfile.id },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { applications: { where: { status: { not: "WITHDRAWN" } } } } },
        },
      }),
      prisma.booking.findMany({
        where: { familyProfileId: familyProfile.id },
        include: { caregiverProfile: true },
        orderBy: { startTime: "desc" },
        take: 6,
      }),
      prisma.savedCaregiver.findMany({
        where: { familyProfileId: familyProfile.id },
        include: { caregiverProfile: { include: { verification: true } } },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      countConversations({ familyProfileId: familyProfile.id }),
    ]);
    const openPostings = postings.filter((p) => p.status === "OPEN");
    const applicants = openPostings.reduce((n, p) => n + p._count.applications, 0);

    return (
      <div className="page">
        <Header
          eyebrow="Family dashboard"
          title={`Welcome back, ${familyProfile.displayName}`}
          actions={
            <>
              <Link href="/postings/new" className="btn-primary">Post a care need</Link>
              <Link href="/caregivers" className="btn-secondary">Find caregivers</Link>
            </>
          }
        />

        <Stats
          items={[
            { label: "Open care needs", value: openPostings.length },
            { label: "Applicants waiting", value: applicants },
            { label: "Saved caregivers", value: saved.length },
            { label: "Conversations", value: unread },
          ]}
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-[3fr_2fr]">
          <Panel title="Your care needs" href="/postings/new" linkLabel="+ New">
            {postings.length === 0 ? (
              <Empty>You haven&apos;t posted a care need yet. Post one and it appears on the job board for caregivers.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {postings.map((p) => (
                  <li key={p.id}>
                    <Link href={`/postings/${p.id}`} className="flex items-center justify-between gap-4 py-4 hover:text-foreground">
                      <div className="min-w-0">
                        <p className="truncate text-foreground">{p.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {CARE_TYPE_LABEL[p.careType]} · {STATUS_TEXT[p.status]} · posted {timeAgo(p.createdAt)}
                        </p>
                      </div>
                      {p.status === "OPEN" && (
                        <span className="shrink-0 text-sm text-muted">
                          <span className="font-medium text-foreground">{p._count.applications}</span> applicant{p._count.applications === 1 ? "" : "s"} →
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="space-y-10">
            <Panel title="Bookings" href="/bookings" linkLabel="View all">
              {bookings.length === 0 ? (
                <Empty>No bookings yet.</Empty>
              ) : (
                <ul className="divide-y divide-border">
                  {bookings.map((b) => (
                    <li key={b.id}>
                      <Link href={`/bookings/${b.id}`} className="flex items-center justify-between py-3.5 text-sm">
                        <span className="text-foreground">{b.caregiverProfile.displayName}</span>
                        <span className="text-muted">
                          {formatDate(b.startTime)} · {STATUS_TEXT[b.status]}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Saved" href="/saved" linkLabel="View all">
              {saved.length === 0 ? (
                <Empty>Save caregivers while browsing to build a shortlist.</Empty>
              ) : (
                <ul className="divide-y divide-border">
                  {saved.map((s) => (
                    <li key={s.id}>
                      <Link href={`/caregivers/${s.caregiverProfile.id}`} className="flex items-center justify-between gap-3 py-3">
                        <span className="flex items-center gap-3 text-sm text-foreground">
                          <Avatar name={s.caregiverProfile.displayName} size="sm" />
                          {s.caregiverProfile.displayName}
                        </span>
                        <TrustBadge tier={s.caregiverProfile.verification?.tier ?? "UNVERIFIED"} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    );
  }

  const caregiverProfile = user.caregiverProfile!;
  const [verification, requests, bookings, applications, recommended, conversations] = await Promise.all([
    prisma.verification.findUnique({ where: { caregiverProfileId: caregiverProfile.id } }),
    prisma.booking.findMany({
      where: { caregiverProfileId: caregiverProfile.id, status: "REQUESTED" },
      include: { familyProfile: true, posting: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      where: { caregiverProfileId: caregiverProfile.id, status: { not: "REQUESTED" } },
      include: { familyProfile: true },
      orderBy: { startTime: "desc" },
      take: 5,
    }),
    prisma.application.findMany({
      where: { caregiverProfileId: caregiverProfile.id, status: { not: "WITHDRAWN" } },
      include: { posting: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.posting.findMany({
      where: {
        status: "OPEN",
        careType: { in: caregiverProfile.careTypes.length ? caregiverProfile.careTypes : undefined },
        applications: { none: { caregiverProfileId: caregiverProfile.id } },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    countConversations({ caregiverProfileId: caregiverProfile.id }),
  ]);

  return (
    <div className="page">
      <Header
        eyebrow="Caregiver dashboard"
        title={`Welcome back, ${caregiverProfile.displayName}`}
        actions={
          <>
            <Link href="/jobs" className="btn-primary">Browse jobs</Link>
            <Link href="/verification" className="btn-secondary">Verification &amp; payouts</Link>
            <Link href={`/caregivers/${caregiverProfile.id}`} className="btn-secondary">Public profile</Link>
          </>
        }
      />
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
        <TrustBadge tier={verification?.tier ?? "UNVERIFIED"} />
        <span>
          <Link href="/verification" className="text-foreground underline underline-offset-4">Complete verification</Link>{" "}
          to rank higher with families, and keep your{" "}
          <Link href="/settings" className="text-foreground underline underline-offset-4">profile and availability</Link> up to date.
        </span>
      </div>

      <Stats
        items={[
          { label: "Requests to answer", value: requests.length },
          { label: "Active applications", value: applications.length },
          { label: "Matching open jobs", value: recommended.length },
          { label: "Conversations", value: conversations },
        ]}
      />

      {requests.length > 0 && (
        <section className="mt-12 rounded-lg border border-warn/30 bg-warn-soft p-7">
          <h2 className="font-display text-2xl text-foreground">Booking requests awaiting your response</h2>
          <ul className="mt-4 space-y-2">
            {requests.map((b) => (
              <li key={b.id}>
                <Link href={`/bookings/${b.id}`} className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3 text-sm transition hover:border-foreground/30">
                  <span className="text-foreground">
                    {b.familyProfile.displayName} · {b.posting.title}
                    <span className="ml-2 text-muted">{formatDate(b.startTime)}</span>
                  </span>
                  <span className="text-warn">Respond →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <Panel title="Your applications" href="/jobs?mine=1" linkLabel="View all">
          {applications.length === 0 ? (
            <Empty>You haven&apos;t applied to any jobs yet.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {applications.map((a) => (
                <li key={a.id}>
                  <Link href={`/jobs/${a.postingId}`} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                    <span className="truncate text-foreground">{a.posting.title}</span>
                    <ApplicationStatus status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Jobs that match you" href="/jobs" linkLabel="Job board">
          {recommended.length === 0 ? (
            <Empty>No new matching jobs right now. Check back soon.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {recommended.map((p) => (
                <li key={p.id}>
                  <Link href={`/jobs/${p.id}`} className="block py-3.5">
                    <p className="text-sm text-foreground">{p.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {CARE_TYPE_LABEL[p.careType]} · {[p.city, p.state].filter(Boolean).join(", ")} · {timeAgo(p.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent bookings" href="/bookings" linkLabel="View all">
          {bookings.length === 0 ? (
            <Empty>No bookings yet.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {bookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/bookings/${b.id}`} className="flex items-center justify-between py-3.5 text-sm">
                    <span className="text-foreground">{b.familyProfile.displayName}</span>
                    <span className="text-muted">{formatDate(b.startTime)} · {STATUS_TEXT[b.status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

async function countConversations(
  where: { familyProfileId?: string; caregiverProfileId?: string },
) {
  return prisma.conversation.count({ where });
}

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(d);
}

function Header({ eyebrow, title, actions }: { eyebrow: string; title: string; actions: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="page-title mt-3">{title}</h1>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

function Stats({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-surface px-6 py-5">
          <dd className="font-display text-4xl text-foreground">{item.value}</dd>
          <dt className="mt-1 text-xs text-muted">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function Panel({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-end justify-between border-b border-foreground/80 pb-3">
        <h2 className="font-display text-2xl text-foreground">{title}</h2>
        <Link href={href} className="text-sm text-muted hover:text-foreground">{linkLabel}</Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-sm text-muted">{children}</p>;
}
