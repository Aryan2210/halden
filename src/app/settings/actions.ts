"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CareType } from "@/generated/prisma/client";

const CARE_TYPES: CareType[] = ["CHILDCARE", "ELDERCARE", "FAMILY_CARE"];

export async function updateProfile(formData: FormData) {
  const user = await requireDbUser();

  const displayName = text(formData.get("displayName"));
  if (!displayName) throw new Error("Name is required.");
  const base = {
    displayName: displayName.slice(0, 80),
    bio: text(formData.get("bio"))?.slice(0, 1500) ?? null,
    city: text(formData.get("city")),
    state: text(formData.get("state"))?.toUpperCase().slice(0, 2) ?? null,
    zip: text(formData.get("zip")),
  };

  if (user.familyProfile) {
    await prisma.familyProfile.update({
      where: { id: user.familyProfile.id },
      data: base,
    });
  } else if (user.caregiverProfile) {
    const profileId = user.caregiverProfile.id;
    const rate = num(formData.get("hourlyRate"));
    const careTypes = CARE_TYPES.filter((t) => formData.getAll("careTypes").includes(t));
    const certifications =
      text(formData.get("certifications"))
        ?.split(",")
        .map((c) => c.trim())
        .filter(Boolean) ?? [];

    const slots: { dayOfWeek: number; startMinute: number; endMinute: number }[] = [];
    for (let day = 0; day < 7; day++) {
      if (formData.get(`day_${day}`) !== "on") continue;
      const start = toMinutes(formData.get(`start_${day}`));
      const end = toMinutes(formData.get(`end_${day}`));
      if (start === null || end === null || end <= start) {
        throw new Error("Each available day needs an end time after its start time.");
      }
      slots.push({ dayOfWeek: day, startMinute: start, endMinute: end });
    }

    await prisma.$transaction([
      prisma.caregiverProfile.update({
        where: { id: profileId },
        data: {
          ...base,
          careTypes,
          certifications,
          experienceYears: num(formData.get("experienceYears")),
          hourlyRateCents: rate !== null ? Math.round(rate * 100) : null,
        },
      }),
      prisma.availabilitySlot.deleteMany({ where: { caregiverProfileId: profileId } }),
      prisma.availabilitySlot.createMany({
        data: slots.map((s) => ({ ...s, caregiverProfileId: profileId })),
      }),
    ]);
    revalidatePath(`/caregivers/${profileId}`);
  }

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

function text(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  return s.length ? s : null;
}

function num(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function toMinutes(v: FormDataEntryValue | null) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(v ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
