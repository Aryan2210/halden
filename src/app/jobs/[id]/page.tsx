import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDbUser } from "@/lib/auth";
import { CARE_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { applyToJob, withdrawApplication } from "@/app/jobs/actions";
import { ApplicationStatus } from "@/components/application-status";
import { Avatar } from "@/components/avatar";

export default async function JobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ applied?: string }>;
}) {
  const { id } = await params;
  const { applied } = await searchParams;
  const user = await getDbUser();

  const job = await prisma.posting.findUnique({
    where: { id },
    include: {
      familyProfile: true,
      _count: { select: { applications: true } },
    },
  });
  if (!job) notFound();
  if (user?.familyProfile?.id === job.familyProfileId) redirect(`/postings/${job.id}`);

  const caregiver = user?.caregiverProfile ?? null;
  const application = caregiver
    ? await prisma.application.findUnique({
        where: { postingId_caregiverProfileId: { postingId: job.id, caregiverProfileId: caregiver.id } },
      })
    : null;
  const canApply = job.status === "OPEN" && (!application || application.status === "WITHDRAWN");

  return (
    <div className="page-narrow">
      <Link href="/jobs" className="text-sm text-muted hover:text-foreground">← All jobs</Link>
      <p className="eyebrow mt-8">
        {CARE_TYPE_LABEL[job.careType]} · {[job.city, job.state].filter(Boolean).join(", ")}
      </p>
      <h1 className="page-title mt-3">{job.title}</h1>

      <div className="mt-6 flex items-center gap-3 text-sm text-muted">
        <Avatar name={job.familyProfile.displayName} size="sm" />
        <span>
          Posted by <span className="text-foreground">{job.familyProfile.displayName}</span> ·{" "}
          {timeAgo(job.createdAt)} · {job._count.applications} applicant{job._count.applications === 1 ? "" : "s"}
        </span>
      </div>

      <section className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-[2fr_1fr]">
        <div>
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/85">{job.description}</p>
          {job.familyProfile.bio && (
            <p className="mt-6 border-l-2 border-accent/40 pl-4 text-sm italic text-muted">
              {job.familyProfile.bio}
            </p>
          )}
        </div>
        <dl className="space-y-5 text-sm">
          <div>
            <dt className="eyebrow">Schedule</dt>
            <dd className="mt-1.5 text-foreground">{job.scheduleNotes ?? "Flexible"}</dd>
          </div>
          {job.requirements.length > 0 && (
            <div>
              <dt className="eyebrow">Looking for</dt>
              <dd className="mt-1.5">
                <ul className="space-y-1 text-foreground">
                  {job.requirements.map((r) => <li key={r}>— {r}</li>)}
                </ul>
              </dd>
            </div>
          )}
          <div>
            <dt className="eyebrow">Status</dt>
            <dd className="mt-1.5 text-foreground">{job.status === "OPEN" ? "Accepting applications" : "Closed"}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-12 card p-7">
        {!user ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">Sign up as a caregiver to apply to this job.</p>
            <Link href="/sign-up" className="btn-primary">Create a caregiver profile</Link>
          </div>
        ) : !caregiver ? (
          <p className="text-sm text-muted">Only caregiver accounts can apply to jobs.</p>
        ) : application && application.status !== "WITHDRAWN" ? (
          <div>
            {applied && <p className="mb-4 text-sm text-primary">Application sent. The family will see it with your trust profile.</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <p className="font-display text-xl">Your application</p>
                <ApplicationStatus status={application.status} />
              </div>
              <form action={withdrawApplication.bind(null, job.id)}>
                <button className="btn border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger">Withdraw</button>
              </form>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm text-muted">{application.message}</p>
          </div>
        ) : canApply ? (
          <form action={applyToJob.bind(null, job.id)} className="space-y-4">
            <p className="font-display text-xl">Apply for this job</p>
            <label className="block">
              <span className="text-sm text-muted">A short note to the family — availability, relevant experience, anything that makes you a fit.</span>
              <textarea name="message" required minLength={10} rows={5} className="input" />
            </label>
            <button type="submit" className="btn-primary">Send application</button>
          </form>
        ) : (
          <p className="text-sm text-muted">This job is no longer accepting applications.</p>
        )}
      </section>
    </div>
  );
}
