import Link from "next/link";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function MessagesPage() {
  const user = await requireDbUser();
  const isFamily = Boolean(user.familyProfile);

  const conversations = await prisma.conversation.findMany({
    where: isFamily
      ? { familyProfileId: user.familyProfile!.id }
      : { caregiverProfileId: user.caregiverProfile?.id },
    include: {
      familyProfile: true,
      caregiverProfile: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">Messages</h1>

      {conversations.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          No conversations yet.{" "}
          {isFamily && (
            <Link href="/caregivers" className="font-medium text-primary hover:underline">
              Find a caregiver to message
            </Link>
          )}
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {conversations.map((c) => {
            const counterpart = isFamily ? c.caregiverProfile : c.familyProfile;
            const last = c.messages[0];
            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface px-5 py-4 hover:border-primary/40"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {counterpart.displayName}
                    </p>
                    {last && (
                      <p className="mt-0.5 line-clamp-1 text-sm text-muted">
                        {last.body}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
