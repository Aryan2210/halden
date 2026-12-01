"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireDbUser, requireFamilyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appUrl, bookingAmountCents, stripe, stripeEnabled } from "@/lib/integrations/stripe";

/**
 * Family pays for an accepted booking via Stripe Checkout. The card is only
 * authorized (manual capture); funds are captured — and routed to the
 * caregiver's Connect account minus the platform fee — when the booking is
 * marked complete.
 */
export async function payForBooking(bookingId: string) {
  const { user, familyProfile } = await requireFamilyUser();
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { caregiverProfile: true, posting: true, payment: true },
  });
  if (!booking || booking.familyProfileId !== familyProfile.id) throw new Error("Booking not found.");
  if (booking.status !== "ACCEPTED") throw new Error("You can pay once the caregiver has accepted.");
  if (booking.payment && booking.payment.status === "AUTHORIZED") redirect(`/bookings/${bookingId}`);
  const destination = booking.caregiverProfile.stripeAccountId;
  if (!booking.caregiverProfile.stripePayoutsEnabled || !destination) {
    throw new Error("This caregiver hasn't finished setting up payouts yet.");
  }

  const { amount, fee, hours } = bookingAmountCents(booking);
  if (amount < 50) throw new Error("This booking is too short to charge.");

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amount,
          product_data: {
            name: `${booking.posting.title} — ${booking.caregiverProfile.displayName}`,
            description: `${hours.toFixed(1)} hours at $${(booking.rateCents / 100).toFixed(2)}/hr`,
          },
        },
      },
    ],
    payment_intent_data: {
      capture_method: "manual",
      application_fee_amount: fee,
      transfer_data: { destination },
      metadata: { bookingId },
    },
    metadata: { bookingId },
    success_url: appUrl(`/bookings/${bookingId}?checkout={CHECKOUT_SESSION_ID}`),
    cancel_url: appUrl(`/bookings/${bookingId}`),
  });

  await prisma.payment.upsert({
    where: { bookingId },
    update: { stripeCheckoutSessionId: session.id, amountCents: amount, platformFeeCents: fee, status: "PENDING" },
    create: {
      bookingId,
      stripeCheckoutSessionId: session.id,
      amountCents: amount,
      platformFeeCents: fee,
      status: "PENDING",
    },
  });

  if (!session.url) throw new Error("Stripe didn't return a checkout link. Try again.");
  redirect(session.url);
}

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

  const payment = await prisma.payment.findUnique({ where: { bookingId } });
  if (payment?.status === "AUTHORIZED" && payment.stripePaymentIntentId) {
    await stripe().paymentIntents.cancel(payment.stripePaymentIntentId);
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } });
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

  const [payment, caregiver] = await Promise.all([
    prisma.payment.findUnique({ where: { bookingId } }),
    prisma.caregiverProfile.findUnique({ where: { id: booking.caregiverProfileId } }),
  ]);
  if (payment?.status === "AUTHORIZED" && payment.stripePaymentIntentId) {
    // Capturing a destination charge moves the funds (minus the fee) to the caregiver.
    await stripe().paymentIntents.capture(payment.stripePaymentIntentId);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "CAPTURED", payoutStatus: "PAID" },
    });
  } else if (stripeEnabled() && caregiver?.stripePayoutsEnabled) {
    throw new Error("Pay for this booking before marking it complete.");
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
