import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function getDbUser() {
  const { userId } = await auth();
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { clerkId: userId },
    include: { familyProfile: true, caregiverProfile: true },
  });
}

export type DbUser = NonNullable<Awaited<ReturnType<typeof getDbUser>>>;

/** Redirects to /sign-in if not authenticated, /onboarding if no profile yet. */
export async function requireDbUser(): Promise<DbUser> {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const user = await getDbUser();
  if (!user) redirect("/onboarding");
  return user;
}

export async function requireFamilyUser() {
  const user = await requireDbUser();
  if (!user.familyProfile) redirect("/dashboard");
  return { user, familyProfile: user.familyProfile };
}

export async function requireCaregiverUser() {
  const user = await requireDbUser();
  if (!user.caregiverProfile) redirect("/dashboard");
  return { user, caregiverProfile: user.caregiverProfile };
}

/** Admin accounts are granted out-of-band (see scripts/promote-admin.ts) — never self-serve. */
export async function requireAdminUser(): Promise<DbUser> {
  const user = await requireDbUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}
