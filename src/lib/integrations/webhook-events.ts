import { prisma } from "@/lib/prisma";

/** Records an event id; returns false if it was already processed (provider retry). */
export async function claimEvent(id: string, provider: "stripe" | "checkr", type: string): Promise<boolean> {
  try {
    await prisma.webhookEvent.create({ data: { id: `${provider}:${id}`, provider, type } });
    return true;
  } catch {
    return false;
  }
}

/** Lets a failed handler be retried by the provider. */
export async function releaseEvent(id: string, provider: "stripe" | "checkr") {
  await prisma.webhookEvent.delete({ where: { id: `${provider}:${id}` } }).catch(() => {});
}
