import { prisma } from "@/lib/prisma";
import { enrollContinuousCheck, verifyCheckrSignature, type CheckrReport } from "@/lib/integrations/checkr";
import { updateVerification } from "@/lib/integrations/sync";
import { claimEvent, releaseEvent } from "@/lib/integrations/webhook-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CheckrEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> & { id: string; candidate_id?: string } };
}

/**
 * Checkr webhook: report and invitation lifecycle. A "clear" report verifies
 * the background check and enrolls the caregiver in continuous monitoring;
 * any later "consider" result (including from continuous monitoring) flips
 * the check to failed, which drops their trust tier immediately.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyCheckrSignature(raw, req.headers.get("x-checkr-signature"))) {
    return new Response("Invalid signature.", { status: 401 });
  }

  const event = JSON.parse(raw) as CheckrEvent;
  if (!(await claimEvent(event.id, "checkr", event.type))) {
    return Response.json({ received: true, duplicate: true });
  }

  const object = event.data.object;
  const candidateId = object.candidate_id;

  try {
    if (candidateId) {
      const verification = await prisma.verification.findUnique({ where: { checkrCandidateId: candidateId } });
      if (verification) await handle(event.type, object, verification.id, candidateId);
    }
  } catch (err) {
    await releaseEvent(event.id, "checkr");
    console.error("Checkr webhook handler failed", event.type, err);
    return new Response("Handler error.", { status: 500 });
  }

  return Response.json({ received: true });
}

async function handle(type: string, object: CheckrEvent["data"]["object"], verificationId: string, candidateId: string) {
  switch (type) {
    case "invitation.expired":
      await updateVerification(
        { id: verificationId },
        { backgroundCheckStatus: "NOT_STARTED", checkrInvitationUrl: null },
      );
      return;

    case "report.created":
    case "report.suspended":
      await updateVerification(
        { id: verificationId },
        { backgroundCheckStatus: "PENDING", backgroundCheckId: object.id, checkrInvitationUrl: null },
      );
      return;

    case "report.canceled":
      await updateVerification({ id: verificationId }, { backgroundCheckStatus: "NOT_STARTED" });
      return;

    case "report.completed":
    case "report.updated": {
      const report = object as unknown as CheckrReport;
      if (report.status !== "complete") return;

      if (report.result === "clear") {
        const current = await prisma.verification.findUniqueOrThrow({ where: { id: verificationId } });
        let continuousCheckId = current.continuousCheckId;
        if (!continuousCheckId) {
          // Enrollment failing shouldn't block the clear result itself.
          continuousCheckId = await enrollContinuousCheck(candidateId)
            .then((c) => c.id)
            .catch(() => null);
        }
        await updateVerification(
          { id: verificationId },
          {
            backgroundCheckStatus: "VERIFIED",
            backgroundCheckId: report.id,
            checkrInvitationUrl: null,
            continuousCheckId,
            continuousMonitoringEnabled: Boolean(continuousCheckId),
            ...(continuousCheckId && !current.continuousMonitoringSince
              ? { continuousMonitoringSince: new Date() }
              : {}),
          },
        );
      } else {
        // "consider" (or an adjudicated non-clear result) needs human review.
        await updateVerification(
          { id: verificationId },
          { backgroundCheckStatus: "FAILED", backgroundCheckId: report.id, checkrInvitationUrl: null },
        );
      }
      return;
    }

    default:
      return;
  }
}
