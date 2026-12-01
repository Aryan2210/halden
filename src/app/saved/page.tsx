import Link from "next/link";
import type { Metadata } from "next";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CaregiverCard } from "@/components/caregiver-card";

export const metadata: Metadata = { title: "Saved caregivers" };

export default async function SavedPage() {
  const { familyProfile } = await requireFamilyUser();
  const saved = await prisma.savedCaregiver.findMany({
    where: { familyProfileId: familyProfile.id },
    orderBy: { createdAt: "desc" },
    include: {
      caregiverProfile: {
        include: { verification: true, _count: { select: { reviewsReceived: true } } },
      },
    },
  });

  return (
    <div className="page">
      <p className="eyebrow">Your shortlist</p>
      <h1 className="page-title mt-3">Saved caregivers</h1>
      <p className="mt-3 max-w-xl text-muted">
        Caregivers you&apos;ve saved while browsing. Compare their trust
        profiles side by side, then message or book when you&apos;re ready.
      </p>

      {saved.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-2xl">No saved caregivers yet.</p>
          <p className="mt-2 text-sm text-muted">Tap “Save” on any caregiver profile to add them here.</p>
          <Link href="/caregivers" className="btn-primary mt-6">Browse caregivers</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((s) => (
            <CaregiverCard key={s.id} caregiver={s.caregiverProfile} />
          ))}
        </div>
      )}
    </div>
  );
}
