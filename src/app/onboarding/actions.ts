"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { CareType } from "@/generated/prisma/client";

const CARE_TYPES: CareType[] = ["CHILDCARE", "ELDERCARE", "FAMILY_CARE"];

export async function completeOnboarding(formData: FormData) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const existing = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (existing) redirect("/dashboard");

  const role = formData.get("role");
  if (role !== "FAMILY" && role !== "CAREGIVER") {
    throw new Error("Choose an account type to continue.");
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) throw new Error("Name is required.");

  const bio = optionalString(formData.get("bio"));
  const city = optionalString(formData.get("city"));
  const state = optionalString(formData.get("state"));
  const zip = optionalString(formData.get("zip"));

  const clerkUser = await currentUser();
  const email = clerkUser?.primaryEmailAddress?.emailAddress;
  if (!email) throw new Error("Your Clerk account has no primary email.");

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { clerkId: userId, email, role },
    });

    if (role === "FAMILY") {
      await tx.familyProfile.create({
        data: { userId: user.id, displayName, bio, city, state, zip },
      });
    } else {
      const experienceYears = numberOrNull(formData.get("experienceYears"));
      const hourlyRate = numberOrNull(formData.get("hourlyRate"));
      const careTypes = CARE_TYPES.filter((type) =>
        formData.getAll("careTypes").includes(type),
      );
      const certifications = optionalString(formData.get("certifications"))
        ?.split(",")
        .map((c) => c.trim())
        .filter(Boolean) ?? [];

      const caregiverProfile = await tx.caregiverProfile.create({
        data: {
          userId: user.id,
          displayName,
          bio,
          city,
          state,
          zip,
          experienceYears,
          hourlyRateCents: hourlyRate ? Math.round(hourlyRate * 100) : null,
          careTypes,
          certifications,
        },
      });

      await tx.verification.create({
        data: { caregiverProfileId: caregiverProfile.id },
      });
    }
  });

  redirect("/dashboard");
}

function optionalString(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  return str.length > 0 ? str : null;
}

function numberOrNull(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  if (!str) return null;
  const n = Number(str);
  return Number.isFinite(n) ? n : null;
}
