import type Stripe from "stripe";
import { stripe } from "@/lib/integrations/stripe";
import { syncCheckoutSession, syncConnectAccount, syncIdentitySession } from "@/lib/integrations/sync";
import { claimEvent, releaseEvent } from "@/lib/integrations/webhook-events";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Stripe webhook: Identity results, Checkout completion, Connect account
 * status and payment cancellations. Signed with STRIPE_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Stripe webhooks are not configured.", { status: 503 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Invalid signature.", { status: 400 });
  }

  if (!(await claimEvent(event.id, "stripe", event.type))) {
    return Response.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "identity.verification_session.verified":
      case "identity.verification_session.requires_input":
      case "identity.verification_session.processing":
      case "identity.verification_session.canceled":
        await syncIdentitySession(event.data.object);
        break;

      case "checkout.session.completed":
      case "checkout.session.expired":
        await syncCheckoutSession(event.data.object);
        break;

      case "account.updated":
        await syncConnectAccount(event.data.object.id);
        break;

      case "payment_intent.canceled": {
        const pi = event.data.object;
        await prisma.payment.updateMany({
          where: { stripePaymentIntentId: pi.id, status: "AUTHORIZED" },
          data: { status: "REFUNDED" },
        });
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object;
        const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (pi) {
          await prisma.payment.updateMany({ where: { stripePaymentIntentId: pi }, data: { status: "REFUNDED" } });
        }
        break;
      }

      default:
        break; // Not an event Halden acts on.
    }
  } catch (err) {
    await releaseEvent(event.id, "stripe");
    console.error("Stripe webhook handler failed", event.type, err);
    return new Response("Handler error.", { status: 500 });
  }

  return Response.json({ received: true });
}
