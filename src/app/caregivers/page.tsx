import { prisma } from "@/lib/prisma";
import { CaregiverCard } from "@/components/caregiver-card";
import type { CareType, Prisma } from "@/generated/prisma/client";

const CARE_TYPES: { value: CareType; label: string }[] = [
  { value: "CHILDCARE", label: "Childcare" },
  { value: "ELDERCARE", label: "Eldercare" },
  { value: "FAMILY_CARE", label: "Family care" },
];

type SearchParams = Promise<{ careType?: string; state?: string; q?: string }>;

export default async function CaregiversPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const careType = CARE_TYPES.some((c) => c.value === params.careType)
    ? (params.careType as CareType)
    : undefined;
  const state = params.state?.trim();
  const q = params.q?.trim();

  const where: Prisma.CaregiverProfileWhereInput = {
    ...(careType ? { careTypes: { has: careType } } : {}),
    ...(state ? { state: { equals: state, mode: "insensitive" } } : {}),
    ...(q
      ? {
          OR: [
            { displayName: { contains: q, mode: "insensitive" } },
            { bio: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const caregivers = await prisma.caregiverProfile.findMany({
    where,
    include: { verification: true, _count: { select: { reviewsReceived: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="page">
      <p className="eyebrow">Directory</p>
      <h1 className="page-title mt-3">Find a caregiver</h1>
      <p className="mt-3 max-w-xl text-muted">
        Every profile shows exactly what &ldquo;verified&rdquo; means — no
        unexplained badges. {caregivers.length} caregiver{caregivers.length === 1 ? "" : "s"} match.
      </p>

      <form className="mt-10 grid gap-3 border-y border-border py-5 sm:grid-cols-[1fr_auto_auto_auto]">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name, city, or bio"
          className="input !mt-0"
        />
        <select name="careType" defaultValue={careType ?? ""} className="input !mt-0 sm:w-44">
          <option value="">All care types</option>
          {CARE_TYPES.map((ct) => (
            <option key={ct.value} value={ct.value}>
              {ct.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          name="state"
          defaultValue={state}
          placeholder="State"
          maxLength={2}
          className="input !mt-0 uppercase sm:w-24"
        />
        <button
          type="submit"
          className="btn-primary"
        >
          Search
        </button>
      </form>

      {caregivers.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-2xl">No caregivers match.</p>
          <p className="mt-2 text-sm text-muted">Try clearing a filter.</p>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {caregivers.map((caregiver) => (
            <CaregiverCard key={caregiver.id} caregiver={caregiver} />
          ))}
        </div>
      )}
    </div>
  );
}
