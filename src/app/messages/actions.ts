"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function startConversation(caregiverProfileId: string) {
  const user = await requireDbUser();
  if (!user.familyProfile) {
    throw new Error("Only families can start a conversation with a caregiver.");
  }

  const conversation = await prisma.conversation.upsert({
    where: {
      familyProfileId_caregiverProfileId: {
        familyProfileId: user.familyProfile.id,
        caregiverProfileId,
      },
    },
    update: {},
    create: {
      familyProfileId: user.familyProfile.id,
      caregiverProfileId,
    },
  });

  redirect(`/messages/${conversation.id}`);
}

export async function sendMessage(conversationId: string, formData: FormData) {
  const user = await requireDbUser();
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { familyProfile: true, caregiverProfile: true },
  });
  if (!conversation) throw new Error("Conversation not found.");

  const isParticipant =
    conversation.familyProfile.userId === user.id ||
    conversation.caregiverProfile.userId === user.id;
  if (!isParticipant) throw new Error("You're not part of this conversation.");

  await prisma.message.create({
    data: { conversationId, senderId: user.id, body },
  });

  revalidatePath(`/messages/${conversationId}`);
}
