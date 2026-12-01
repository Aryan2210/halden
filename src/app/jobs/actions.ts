"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCaregiverUser, requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function applyToJob(postingId: string, formData: FormData) {
  const { caregiverProfile } = await requireCaregiverUser();
  const message = String(formData.get("message") ?? "").trim();
  if (message.length < 10) {
    throw new Error("Add a short note (at least 10 characters) about why you're a good fit.");
  }

  const posting = await prisma.posting.findUnique({ where: { id: postingId } });
  if (!posting || posting.status !== "OPEN") {
    throw new Error("This job is no longer accepting applications.");
  }

  await prisma.application.upsert({
    where: {
      postingId_caregiverProfileId: {
        postingId,
        caregiverProfileId: caregiverProfile.id,
      },
    },
    update: { message: message.slice(0, 2000), status: "PENDING" },
    create: {
      postingId,
      caregiverProfileId: caregiverProfile.id,
      message: message.slice(0, 2000),
    },
  });

  revalidatePath(`/jobs/${postingId}`);
  redirect(`/jobs/${postingId}?applied=1`);
}

export async function withdrawApplication(postingId: string) {
  const { caregiverProfile } = await requireCaregiverUser();
  await prisma.application.updateMany({
    where: { postingId, caregiverProfileId: caregiverProfile.id },
    data: { status: "WITHDRAWN" },
  });
  revalidatePath(`/jobs/${postingId}`);
}

export async function setApplicationStatus(
  applicationId: string,
  status: "SHORTLISTED" | "DECLINED" | "PENDING",
) {
  const { familyProfile } = await requireFamilyUser();
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { posting: true },
  });
  if (!application || application.posting.familyProfileId !== familyProfile.id) {
    throw new Error("Application not found.");
  }
  await prisma.application.update({
    where: { id: applicationId },
    data: { status },
  });
  revalidatePath(`/postings/${application.postingId}`);
}
