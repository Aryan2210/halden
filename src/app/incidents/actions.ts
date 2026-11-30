"use server";

import { redirect } from "next/navigation";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { IncidentCategory } from "@/generated/prisma/client";

const CATEGORIES: IncidentCategory[] = [
  "SAFETY_CONCERN",
  "POLICY_VIOLATION",
  "FRAUD",
  "PAYMENT_DISPUTE",
  "OTHER",
];

export async function fileIncident(formData: FormData) {
  const user = await requireDbUser();

  const category = formData.get("category");
  if (!CATEGORIES.includes(category as IncidentCategory)) {
    throw new Error("Choose a category.");
  }

  const description = String(formData.get("description") ?? "").trim();
  if (!description) throw new Error("Please describe what happened.");

  const bookingId = String(formData.get("bookingId") ?? "").trim() || null;
  let subjectCaregiverProfileId: string | null = null;

  if (bookingId) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    const isFamily = booking?.familyProfileId === user.familyProfile?.id;
    const isCaregiver = booking?.caregiverProfileId === user.caregiverProfile?.id;
    if (!booking || (!isFamily && !isCaregiver)) {
      throw new Error("That booking isn't linked to your account.");
    }
    // Only families currently report caregivers by name; a caregiver
    // reporting a family has no "subject" field to attach to yet.
    if (isFamily) subjectCaregiverProfileId = booking.caregiverProfileId;
  }

  await prisma.incident.create({
    data: {
      reporterId: user.id,
      category: category as IncidentCategory,
      description,
      bookingId,
      subjectCaregiverProfileId,
    },
  });

  redirect("/incidents/thanks");
}
