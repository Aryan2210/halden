import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CaregiverCard } from "@/components/caregiver-card";
import { DemoButtons } from "@/components/demo-buttons";

export default async function Home() {
  const [featured, caregiverCount, openJobs, monitored] = await Promise.all([
    prisma.caregiverProfile.findMany({
      take: 3,
      where: { verification: { tier: "FULLY_VERIFIED" } },
      orderBy: { createdAt: "desc" },
      include: { verification: true, _count: { select: { reviewsReceived: true } } },
    }),
    prisma.caregiverProfile.count(),
    prisma.posting.count({ where: { status: "OPEN" } }),
    prisma.verification.count({ where: { continuousMonitoringEnabled: true } }),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 md:pt-28">
        <p className="eyebrow">Childcare · Eldercare · Family care</p>
        <h1 className="mt-6 max-w-4xl font-display text-5xl leading-[1.02] text-foreground md:text-7xl">
          Care you can <em className="text-primary">see into</em>.
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
          Halden shows exactly what &ldquo;verified&rdquo; means for every
          caregiver, keeps checking long after day one, and makes raising a
          concern as easy as finding help.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href="/caregivers" className="btn-primary px-6 py-3">
            Find a caregiver
          </Link>
          <Link href="/jobs" className="btn-secondary px-6 py-3">
            Browse care jobs
          </Link>
        </div>
        <div className="mt-10 border-t border-border pt-6">
          <p className="mb-3 text-sm text-muted">
            Just looking? Step into a ready-made account — no sign-up needed.
          </p>
          <DemoButtons />
        </div>
      </section>

      {/* Stats band */}
      <section className="border-y border-border bg-surface">
        <dl className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-border px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Stat value={caregiverCount} label="Caregivers on Halden" />
          <Stat value={monitored} label="Under continuous monitoring" />
          <Stat value={openJobs} label="Open care jobs right now" />
        </dl>
      </section>

      {/* Principles */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-12 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="eyebrow">Our standard</p>
            <h2 className="mt-4 font-display text-4xl leading-tight">
              Trust, explained — not just a badge.
            </h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            <Principle
              n="01"
              title="Every check, in plain language"
              body="Identity, background and references are shown separately, each with a sentence on exactly what it covers."
            />
            <Principle
              n="02"
              title="Monitoring that never stops"
              body="Background checks keep running after the first booking. Profiles say “monitored since”, not “checked once”."
            />
            <Principle
              n="03"
              title="References that actually happen"
              body="Structured questions go to real references, and their answers are summarised on the profile."
            />
            <Principle
              n="04"
              title="Concerns are never buried"
              body="Reporting is one click from every page and goes straight to a human-reviewed trust queue."
            />
          </div>
        </div>
      </section>

      {/* Featured caregivers */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Fully verified</p>
              <h2 className="mt-3 font-display text-4xl">Meet a few caregivers</h2>
            </div>
            <Link href="/caregivers" className="text-sm text-foreground underline-offset-4 hover:underline">
              View all →
            </Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((caregiver) => (
              <CaregiverCard key={caregiver.id} caregiver={caregiver} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="rounded-xl bg-primary px-8 py-16 text-primary-foreground md:px-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] opacity-70">
            How it works
          </p>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            <Step n={1} title="Post or apply" body="Families post a care need. Caregivers browse the job board and apply with a short note." />
            <Step n={2} title="Talk, then book" body="Message on-platform before sharing contact details, then request and confirm a booking." />
            <Step n={3} title="Trust keeps being checked" body="Monitoring continues after the first visit, and reviews come only from completed bookings." />
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/sign-up" className="btn bg-primary-foreground text-primary hover:opacity-90">
              Create your account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="py-8 sm:px-8 first:sm:pl-0">
      <dd className="font-display text-5xl text-foreground">{value}</dd>
      <dt className="mt-1 text-sm text-muted">{label}</dt>
    </div>
  );
}

function Principle({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="bg-surface p-7">
      <p className="font-mono text-xs text-accent">{n}</p>
      <p className="mt-4 font-medium text-foreground">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div>
      <p className="font-display text-5xl opacity-60">{n}</p>
      <p className="mt-4 font-medium">{title}</p>
      <p className="mt-2 text-sm leading-relaxed opacity-75">{body}</p>
    </div>
  );
}
