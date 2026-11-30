// Removes accounts created by Playwright verification runs (email contains
// "+clerk_test@example.com") while leaving prisma/seed.ts's fabricated demo
// data (emails end in .test, clerkIds start with seed_) untouched.
import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: true });

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

async function main() {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
  const prisma = new PrismaClient({ adapter });

  const testUsers = await prisma.user.findMany({
    where: { email: { contains: "+clerk_test@example.com" } },
    include: { familyProfile: true, caregiverProfile: true },
  });

  if (testUsers.length === 0) {
    console.log("No test-verification accounts found.");
    await prisma.$disconnect();
    return;
  }

  const userIds = testUsers.map((u) => u.id);
  const familyProfileIds = testUsers.filter((u) => u.familyProfile).map((u) => u.familyProfile!.id);
  const caregiverProfileIds = testUsers.filter((u) => u.caregiverProfile).map((u) => u.caregiverProfile!.id);

  console.log(
    `Deleting ${testUsers.length} test users (${familyProfileIds.length} family, ${caregiverProfileIds.length} caregiver)...`,
  );

  await prisma.$transaction([
    prisma.message.deleteMany({
      where: {
        OR: [
          { senderId: { in: userIds } },
          {
            conversation: {
              OR: [
                { familyProfileId: { in: familyProfileIds } },
                { caregiverProfileId: { in: caregiverProfileIds } },
              ],
            },
          },
        ],
      },
    }),
    prisma.review.deleteMany({
      where: {
        OR: [{ authorId: { in: userIds } }, { caregiverProfileId: { in: caregiverProfileIds } }],
      },
    }),
    prisma.adminAction.deleteMany({ where: { adminId: { in: userIds } } }),
    prisma.incident.deleteMany({
      where: {
        OR: [
          { reporterId: { in: userIds } },
          { resolvedById: { in: userIds } },
          { subjectCaregiverProfileId: { in: caregiverProfileIds } },
          {
            booking: {
              OR: [
                { familyProfileId: { in: familyProfileIds } },
                { caregiverProfileId: { in: caregiverProfileIds } },
              ],
            },
          },
        ],
      },
    }),
    prisma.booking.deleteMany({
      where: {
        OR: [
          { familyProfileId: { in: familyProfileIds } },
          { caregiverProfileId: { in: caregiverProfileIds } },
        ],
      },
    }),
    prisma.conversation.deleteMany({
      where: {
        OR: [
          { familyProfileId: { in: familyProfileIds } },
          { caregiverProfileId: { in: caregiverProfileIds } },
        ],
      },
    }),
    prisma.posting.deleteMany({ where: { familyProfileId: { in: familyProfileIds } } }),
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
  ]);

  console.log("Done.");
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
