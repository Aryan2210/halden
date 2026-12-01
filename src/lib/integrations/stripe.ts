import Stripe from "stripe";

/**
 * Stripe client (test mode). Identity verification, booking payments and
 * Connect payouts all go through here. Every Stripe feature is switched off
 * cleanly when STRIPE_SECRET_KEY isn't set, so local dev and forks still run.
 */
let client: Stripe | null = null;

export function stripeEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payments aren't configured on this deployment (STRIPE_SECRET_KEY is missing).");
  if (key.startsWith("sk_live_") && process.env.ALLOW_LIVE_STRIPE !== "true") {
    // Portfolio build: refuse live keys unless someone deliberately opts in.
    throw new Error("Refusing to use a live Stripe key. Use test-mode keys (sk_test_…).");
  }
  client ??= new Stripe(key, { appInfo: { name: "Halden" } });
  return client;
}

/** Platform fee taken from each booking, in basis points (10%). */
export const PLATFORM_FEE_BPS = 1000;

export function bookingAmountCents(booking: { startTime: Date; endTime: Date; rateCents: number }) {
  const hours = (booking.endTime.getTime() - booking.startTime.getTime()) / 3_600_000;
  const amount = Math.round(Math.max(hours, 0) * booking.rateCents);
  const fee = Math.round((amount * PLATFORM_FEE_BPS) / 10_000);
  return { amount, fee, hours };
}

/** Absolute base URL for Stripe redirects (works on Vercel and locally). */
export function appUrl(path = ""): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
  return `${base.replace(/\/$/, "")}${path}`;
}
