import Link from "next/link";
import type { Metadata } from "next";
import type { CareType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getDbUser } from "@/lib/auth";
import { CARE_TYPES, CARE_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { ApplicationStatus } from "@/components/application-status";

export const metadata: Metadata = { title: "Care jobs" };

type SearchParams = Promise<{ careType?: string; state?: string; q?: string; mine?: string }>;

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const user = await getDbUser();
  const caregiver = user?.caregiverProfile ?? null;
  const mine = Boolean(params.mine) && caregiver !== null;

  const careType = CARE_TYPES.some((c) => c.value === params.careType)
    ? (params.careType as CareType)
    : undefined;
  const state = params.state?.trim();
  const q = params.q?.trim();

  const where: Prisma.PostingWhereInput = mine
    ? { applications: { some: { caregiverProfileId: caregiver!.id } } }
    : {
        status: "OPEN",
        ...(careType ? { careType } : {}),
        ...(state ? { state: { equals: state, mode: "insensitive" } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { city: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      };

  const jobs = await prisma.posting.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      familyProfile: { select: { displayName: true } },
      _count: { select: { applications: true } },
      applications: caregiver
        ? { where: { caregiverProfileId: caregiver.id }, select: { status: true } }
        : false,
    },
  });

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">{mine ? "Your applications" : "Job board"}</p>
          <h1 className="page-title mt-3">
            {mine ? "Jobs you've applied to" : "Families looking for care"}
          </h1>
          <p className="mt-3 max-w-xl text-muted">
            {mine
              ? "Track where each application stands. Families can shortlist you or message you directly."
              : "Open care needs posted by families. Caregivers can apply with a short note — families see your full trust profile alongside it."}
          </p>
        </div>
        {caregiver && (
          <div className="flex gap-2 text-sm">
            <Link href="/jobs" className={mine ? "btn-secondary" : "btn-primary"}>All jobs</Link>
            <Link href="/jobs?mine=1" className={mine ? "btn-primary" : "btn-secondary"}>My applications</Link>
          </div>
        )}
      </div>

      {!mine && (
        <form className="mt-10 grid gap-3 border-y border-border py-5 sm:grid-cols-[1fr_auto_auto_auto]">
          <input type="text" name="q" defaultValue={q} placeholder="Search title, description or city" className="input !mt-0" />
          <select name="careType" defaultValue={careType ?? ""} className="input !mt-0 sm:w-44">
            <option value="">All care types</option>
            {CARE_TYPES.map((ct) => (
              <option key={ct.value} value={ct.value}>{ct.label}</option>
            ))}
          </select>
          <input type="text" name="state" defaultValue={state} placeholder="State" maxLength={2} className="input !mt-0 uppercase sm:w-24" />
          <button type="submit" className="btn-primary">Search</button>
        </form>
      )}

      {jobs.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-2xl">Nothing here yet.</p>
          <p className="mt-2 text-sm text-muted">
            {mine ? "Browse open jobs and apply to the ones that fit." : "Try clearing a filter."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border">
          {jobs.map((job) => {
            const myStatus = Array.isArray(job.applications) ? job.applications[0]?.status : undefined;
            return (
              <li key={job.id}>
                <Link href={`/jobs/${job.id}`} className="group grid gap-3 py-7 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="text-xs text-accent">
                      {CARE_TYPE_LABEL[job.careType]} · {[job.city, job.state].filter(Boolean).join(", ") || "Remote / flexible"}
                    </p>
                    <p className="mt-2 font-display text-2xl leading-snug text-foreground group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                      {job.title}
                    </p>
                    <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-muted">{job.description}</p>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted md:flex-col md:items-end md:gap-2">
                    {myStatus ? <ApplicationStatus status={myStatus} /> : job.status !== "OPEN" ? <span>{job.status.toLowerCase()}</span> : null}
                    <span>{job.scheduleNotes ?? "Schedule flexible"}</span>
                    <span className="text-xs">
                      {job.familyProfile.displayName} · {timeAgo(job.createdAt)} · {job._count.applications} applicant{job._count.applications === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
