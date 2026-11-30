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
    include: { verification: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Find a caregiver
      </h1>
      <p className="mt-1 text-sm text-muted">
        Every profile shows exactly what &quot;verified&quot; means — no
        unexplained badges.
      </p>

      <form className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-border bg-surface p-4">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name, city, or bio"
          className="input flex-1 sm:!mt-0"
        />
        <select name="careType" defaultValue={careType ?? ""} className="input w-auto !mt-0">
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
          className="input w-24 !mt-0"
        />
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Search
        </button>
      </form>

      {caregivers.length === 0 ? (
        <p className="mt-12 text-center text-sm text-muted">
          No caregivers match yet. Try clearing a filter.
        </p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {caregivers.map((caregiver) => (
            <CaregiverCard key={caregiver.id} caregiver={caregiver} />
          ))}
        </div>
      )}
    </div>
  );
}
