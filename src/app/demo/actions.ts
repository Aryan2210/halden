"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { DEMO_ACCOUNTS, type DemoRole } from "@/lib/demo-accounts";

/**
 * One-click demo access. Finds (or creates) the shared Clerk user for the
 * chosen demo account, links it to the seeded profile, and returns a
 * short-lived sign-in URL. Nothing here touches real users.
 */
export async function getDemoSignInUrl(role: DemoRole): Promise<string> {
  const account = DEMO_ACCOUNTS[role];
  if (!account) throw new Error("Unknown demo account.");

  const dbUser = await prisma.user.findUnique({ where: { email: account.email } });
  if (!dbUser) {
    throw new Error("The demo data hasn't been loaded yet. Run the seed script first.");
  }

  const client = await clerkClient();
  const existing = await client.users.getUserList({ emailAddress: [account.email] });
  const clerkUser =
    existing.data[0] ??
    (await client.users.createUser({
      emailAddress: [account.email],
      firstName: account.firstName,
      lastName: account.lastName,
      skipPasswordRequirement: true,
    }));

  if (dbUser.clerkId !== clerkUser.id) {
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { clerkId: clerkUser.id },
    });
  }

  const token = await client.signInTokens.createSignInToken({
    userId: clerkUser.id,
    expiresInSeconds: 120,
  });

  return `/sign-in?__clerk_ticket=${encodeURIComponent(token.token)}`;
}
