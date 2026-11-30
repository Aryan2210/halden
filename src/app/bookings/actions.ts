"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireDbUser, requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requestBooking(formData: FormData) {
  const { familyProfile } = await requireFamilyUser();

  const postingId = String(formData.get("postingId") ?? "");
  const caregiverProfileId = String(formData.get("caregiverProfileId") ?? "");
  const startTime = new Date(String(formData.get("startTime") ?? ""));
  const endTime = new Date(String(formData.get("endTime") ?? ""));
  const rate = Number(formData.get("rate"));

  if (!postingId || !caregiverProfileId) {
    throw new Error("Missing posting or caregiver.");
  }
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    throw new Error("Choose a valid start and end time.");
  }
  if (endTime <= startTime) {
    throw new Error("End time must be after start time.");
  }
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error("Enter a valid hourly rate.");
  }

  const posting = await prisma.posting.findUnique({ where: { id: postingId } });
  if (!posting || posting.familyProfileId !== familyProfile.id) {
    throw new Error("Posting not found.");
  }

  const booking = await prisma.booking.create({
    data: {
      postingId,
      familyProfileId: familyProfile.id,
      caregiverProfileId,
      startTime,
      endTime,
      rateCents: Math.round(rate * 100),
    },
  });

  redirect(`/bookings/${booking.id}`);
}

export async function respondToBooking(
  bookingId: string,
  decision: "ACCEPTED" | "DECLINED",
) {
  const user = await requireDbUser();
  if (!user.caregiverProfile) throw new Error("Only caregivers can respond.");

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.caregiverProfileId !== user.caregiverProfile.id) {
    throw new Error("Booking not found.");
  }
  if (booking.status !== "REQUESTED") {
    throw new Error("This request has already been handled.");
  }

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: decision },
  });

  if (decision === "ACCEPTED") {
    await prisma.posting.update({
      where: { id: booking.postingId },
      data: { status: "BOOKED" },
    });
  }

  revalidatePath(`/bookings/${bookingId}`);
}

export async function cancelBooking(bookingId: string) {
  const user = await requireDbUser();

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("Booking not found.");

  const isParticipant =
    booking.familyProfileId === user.familyProfile?.id ||
    booking.caregiverProfileId === user.caregiverProfile?.id;
  if (!isParticipant) throw new Error("You're not part of this booking.");
  if (booking.status !== "REQUESTED" && booking.status !== "ACCEPTED") {
    throw new Error("This booking can no longer be cancelled.");
  }

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "CANCELLED" },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function completeBooking(bookingId: string) {
  const { familyProfile } = await requireFamilyUser();

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.familyProfileId !== familyProfile.id) {
    throw new Error("Booking not found.");
  }
  if (booking.status !== "ACCEPTED") {
    throw new Error("Only accepted bookings can be marked complete.");
  }

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "COMPLETED" },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function submitReview(bookingId: string, formData: FormData) {
  const { user, familyProfile } = await requireFamilyUser();

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.familyProfileId !== familyProfile.id) {
    throw new Error("Booking not found.");
  }
  if (booking.status !== "COMPLETED") {
    throw new Error("You can only review a completed booking.");
  }

  const rating = Number(formData.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Choose a rating from 1 to 5.");
  }
  const body = String(formData.get("body") ?? "").trim() || null;

  await prisma.review.create({
    data: {
      bookingId,
      authorId: user.id,
      caregiverProfileId: booking.caregiverProfileId,
      rating,
      body,
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath(`/caregivers/${booking.caregiverProfileId}`);
}
