import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CaregiverCard } from "@/components/caregiver-card";

export default async function Home() {
  const featured = await prisma.caregiverProfile.findMany({
    take: 3,
    orderBy: { createdAt: "desc" },
    include: { verification: true },
  });

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <p className="text-sm font-medium text-accent">
              A caregiver marketplace built on trust, not just verification
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
              Trust, explained — not just verified.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              Every family hiring a caregiver is trusting a stranger with the
              most vulnerable person in their life. Wardwell shows exactly
              what &quot;verified&quot; means, keeps checking after day one, and
              makes reporting a concern as easy as finding a caregiver.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/sign-up"
                className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                I need care
              </Link>
              <Link
                href="/sign-up"
                className="rounded-full border border-border bg-background px-6 py-3 text-sm font-medium text-foreground hover:border-primary/40"
              >
                I&apos;m a caregiver
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background p-6">
            <p className="text-sm font-semibold text-foreground">
              What &quot;verified&quot; means here
            </p>
            <ul className="mt-4 space-y-4">
              <TrustPoint
                title="Tiered, explained badges"
                body="Identity, background check, and references are shown separately — each with a one-line, plain-language explanation of exactly what it covers."
              />
              <TrustPoint
                title="Continuous, not one-time"
                body="Background checks keep running after day one. Profiles show 'continuously monitored since [date]' — not a checkmark from six months ago."
              />
              <TrustPoint
                title="References that actually happen"
                body="Structured questions go out to listed references; responses are logged and summarized on the profile, not just collected and filed away."
              />
            </ul>
          </div>
        </div>
      </section>

      {/* Featured caregivers */}
      {featured.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">
              Recently joined caregivers
            </h2>
            <Link
              href="/caregivers"
              className="text-sm font-medium text-primary hover:underline"
            >
              Browse all
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((caregiver) => (
              <CaregiverCard key={caregiver.id} caregiver={caregiver} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-xl font-semibold text-foreground">
            How Wardwell works
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <Step
              n={1}
              title="Post a need or build a profile"
              body="Families describe the care they need. Caregivers build a profile and start verification — identity, background check, and references."
            />
            <Step
              n={2}
              title="Message and book on-platform"
              body="Talk before contact info is exchanged. Book, schedule, and pay through Wardwell — no side deals, no lost history."
            />
            <Step
              n={3}
              title="Trust keeps being checked"
              body="Background monitoring continues after the first booking. Report a concern any time — it's never buried in a settings menu."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function TrustPoint({ title, body }: { title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted">{body}</p>
      </div>
    </li>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {n}
      </span>
      <p className="mt-3 font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </div>
  );
}
