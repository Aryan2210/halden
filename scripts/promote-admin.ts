// Dev-only utility to grant ADMIN. There is deliberately no self-serve way
// to become an admin from the UI — this requires shell/DB access.
//
// Usage: npx dotenv -e .env.local -e .env -- npx tsx scripts/promote-admin.ts you@example.com

import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: true });

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const email = process.argv[2];
if (!email) {
  console.error("Usage: tsx scripts/promote-admin.ts <email>");
  process.exit(1);
}

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user found with email ${email}. Sign up and complete onboarding first.`);
    process.exit(1);
  }

  await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
  console.log(`${email} is now an ADMIN. Reload /dashboard — it'll redirect to /admin.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
