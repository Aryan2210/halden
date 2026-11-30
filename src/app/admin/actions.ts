"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeTier } from "@/lib/verification";
import type {
  IncidentStatus,
  VerificationStatus,
} from "@/generated/prisma/client";

const INCIDENT_STATUSES: IncidentStatus[] = [
  "OPEN",
  "UNDER_REVIEW",
  "RESOLVED",
  "ESCALATED",
];

export async function resolveIncident(incidentId: string, formData: FormData) {
  const admin = await requireAdminUser();

  const status = formData.get("status");
  if (!INCIDENT_STATUSES.includes(status as IncidentStatus)) {
    throw new Error("Choose a valid status.");
  }
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const isTerminal = status === "RESOLVED" || status === "ESCALATED";

  await prisma.$transaction([
    prisma.incident.update({
      where: { id: incidentId },
      data: {
        status: status as IncidentStatus,
        resolutionNotes: notes,
        resolvedById: isTerminal ? admin.id : null,
        resolvedAt: isTerminal ? new Date() : null,
      },
    }),
    prisma.adminAction.create({
      data: {
        adminId: admin.id,
        targetType: "Incident",
        targetId: incidentId,
        action: `set_status_${(status as string).toLowerCase()}`,
        notes,
      },
    }),
  ]);

  revalidatePath(`/admin/incidents/${incidentId}`);
  revalidatePath("/admin/incidents");
}

const STATUS_VALUES: VerificationStatus[] = [
  "NOT_STARTED",
  "PENDING",
  "VERIFIED",
  "FAILED",
  "EXPIRED",
];

export async function overrideVerification(
  caregiverProfileId: string,
  formData: FormData,
) {
  const admin = await requireAdminUser();

  const identityStatus = formData.get("identityStatus");
  const backgroundCheckStatus = formData.get("backgroundCheckStatus");
  const referencesStatus = formData.get("referencesStatus");
  const continuousMonitoringEnabled = formData.get("continuousMonitoringEnabled") === "on";
  const notes = String(formData.get("notes") ?? "").trim() || null;

  for (const value of [identityStatus, backgroundCheckStatus, referencesStatus]) {
    if (!STATUS_VALUES.includes(value as VerificationStatus)) {
      throw new Error("Invalid status value.");
    }
  }

  const tier = computeTier({
    identityStatus: identityStatus as VerificationStatus,
    backgroundCheckStatus: backgroundCheckStatus as VerificationStatus,
    referencesStatus: referencesStatus as VerificationStatus,
  });

  const existing = await prisma.verification.findUnique({
    where: { caregiverProfileId },
  });
  if (!existing) throw new Error("No verification record for this caregiver.");

  await prisma.$transaction([
    prisma.verification.update({
      where: { caregiverProfileId },
      data: {
        identityStatus: identityStatus as VerificationStatus,
        backgroundCheckStatus: backgroundCheckStatus as VerificationStatus,
        referencesStatus: referencesStatus as VerificationStatus,
        continuousMonitoringEnabled,
        continuousMonitoringSince: continuousMonitoringEnabled
          ? (existing.continuousMonitoringSince ?? new Date())
          : null,
        tier,
      },
    }),
    prisma.adminAction.create({
      data: {
        adminId: admin.id,
        targetType: "Verification",
        targetId: existing.id,
        action: "manual_verification_override",
        notes,
      },
    }),
  ]);

  revalidatePath(`/admin/caregivers/${caregiverProfileId}`);
  revalidatePath("/admin/caregivers");
  revalidatePath(`/caregivers/${caregiverProfileId}`);
}
