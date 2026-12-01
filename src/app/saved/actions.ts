"use server";

import { revalidatePath } from "next/cache";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function toggleSaved(caregiverProfileId: string) {
  const { familyProfile } = await requireFamilyUser();
  const key = {
    familyProfileId_caregiverProfileId: {
      familyProfileId: familyProfile.id,
      caregiverProfileId,
    },
  };
  const existing = await prisma.savedCaregiver.findUnique({ where: key });
  if (existing) {
    await prisma.savedCaregiver.delete({ where: key });
  } else {
    await prisma.savedCaregiver.create({
      data: { familyProfileId: familyProfile.id, caregiverProfileId },
    });
  }
  revalidatePath(`/caregivers/${caregiverProfileId}`);
  revalidatePath("/saved");
}
