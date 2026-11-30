"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CareType } from "@/generated/prisma/client";

const CARE_TYPES: CareType[] = ["CHILDCARE", "ELDERCARE", "FAMILY_CARE"];

export async function createPosting(formData: FormData) {
  const { familyProfile } = await requireFamilyUser();

  const careType = formData.get("careType");
  if (!CARE_TYPES.includes(careType as CareType)) {
    throw new Error("Choose a care type.");
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title || !description) {
    throw new Error("Title and description are required.");
  }

  const requirements = String(formData.get("requirements") ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  const posting = await prisma.posting.create({
    data: {
      familyProfileId: familyProfile.id,
      careType: careType as CareType,
      title,
      description,
      requirements,
      city: optional(formData.get("city")),
      state: optional(formData.get("state")),
      zip: optional(formData.get("zip")),
      scheduleNotes: optional(formData.get("scheduleNotes")),
    },
  });

  redirect(`/postings/${posting.id}`);
}

export async function closePosting(postingId: string) {
  const { familyProfile } = await requireFamilyUser();
  await prisma.posting.updateMany({
    where: { id: postingId, familyProfileId: familyProfile.id },
    data: { status: "CLOSED" },
  });
  revalidatePath(`/postings/${postingId}`);
}

function optional(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  return str.length > 0 ? str : null;
}
