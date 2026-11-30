import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMessage } from "@/app/messages/actions";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const user = await requireDbUser();

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      familyProfile: true,
      caregiverProfile: true,
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!conversation) notFound();

  const isFamily = conversation.familyProfile.userId === user.id;
  const isCaregiver = conversation.caregiverProfile.userId === user.id;
  if (!isFamily && !isCaregiver) redirect("/messages");

  const counterpart = isFamily
    ? conversation.caregiverProfile
    : conversation.familyProfile;

  return (
    <div className="mx-auto flex max-w-2xl flex-col px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-foreground">
          {counterpart.displayName}
        </h1>
        {isFamily && (
          <Link
            href={`/bookings/new?caregiverId=${conversation.caregiverProfile.id}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Request booking →
          </Link>
        )}
      </div>

      <div className="mt-6 flex-1 space-y-3 rounded-2xl border border-border bg-surface p-5">
        {conversation.messages.length === 0 ? (
          <p className="text-sm text-muted">
            No messages yet — say hello before booking.
          </p>
        ) : (
          conversation.messages.map((m) => {
            const fromMe = m.senderId === user.id;
            return (
              <div
                key={m.id}
                className={`flex ${fromMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                    fromMe
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-foreground"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form
        action={sendMessage.bind(null, conversation.id)}
        className="mt-4 flex gap-2"
      >
        <input
          name="body"
          required
          placeholder="Write a message…"
          className="input mt-0 flex-1"
        />
        <button className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
          Send
        </button>
      </form>
    </div>
  );
}
