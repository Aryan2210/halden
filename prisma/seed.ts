import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: true });

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

function monthsAgo(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}

async function main() {
  console.log("Seeding sandbox demo data (fabricated — no real PII)...");

  // ---- Families ----
  const nguyen = await upsertFamily("seed_family_nguyen", "nguyen@example.test", {
    displayName: "The Nguyen Family",
    bio: "Looking for reliable, warm after-school care for our two kids.",
    city: "San Francisco",
    state: "CA",
    zip: "94110",
  });

  const alvarez = await upsertFamily("seed_family_alvarez", "alvarez@example.test", {
    displayName: "The Alvarez Family",
    bio: "Seeking eldercare support for my father a few afternoons a week.",
    city: "Austin",
    state: "TX",
    zip: "78701",
  });

  // ---- Caregivers ----
  const amara = await upsertCaregiver("seed_caregiver_amara", "amara@example.test", {
    displayName: "Amara Okafor",
    bio: "Early-childhood educator with 9 years in home-based childcare. CPR and First Aid certified.",
    city: "San Francisco",
    state: "CA",
    zip: "94112",
    experienceYears: 9,
    hourlyRateCents: 3200,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certifications: ["CPR", "First Aid", "Early Childhood Ed. Certificate"],
  });
  await setVerification(amara.id, {
    tier: "FULLY_VERIFIED",
    identityStatus: "VERIFIED",
    identityProvider: "stripe_identity",
    identityVerifiedAt: monthsAgo(8),
    backgroundCheckStatus: "VERIFIED",
    backgroundCheckProvider: "checkr",
    continuousMonitoringEnabled: true,
    continuousMonitoringSince: monthsAgo(8),
    referencesStatus: "VERIFIED",
    references: [
      {
        name: "Lena Park",
        relationship: "Former employer",
        status: "RESPONDED",
        questions: SAMPLE_QUESTIONS,
        summary:
          "Amara cared for our twins for two years — always on time, great communication, the kids adored her.",
      },
      {
        name: "Robert Kim",
        relationship: "Former employer",
        status: "RESPONDED",
        questions: SAMPLE_QUESTIONS,
        summary:
          "Extremely trustworthy and proactive. Would rehire without hesitation.",
      },
    ],
  });

  const sofia = await upsertCaregiver("seed_caregiver_sofia", "sofia@example.test", {
    displayName: "Sofia Reyes",
    bio: "Certified nursing assistant focused on compassionate eldercare and mobility support.",
    city: "Austin",
    state: "TX",
    zip: "78704",
    experienceYears: 6,
    hourlyRateCents: 2800,
    careTypes: ["ELDERCARE"],
    certifications: ["CNA", "CPR"],
  });
  await setVerification(sofia.id, {
    tier: "FULLY_VERIFIED",
    identityStatus: "VERIFIED",
    identityProvider: "stripe_identity",
    identityVerifiedAt: monthsAgo(3),
    backgroundCheckStatus: "VERIFIED",
    backgroundCheckProvider: "checkr",
    continuousMonitoringEnabled: true,
    continuousMonitoringSince: monthsAgo(3),
    referencesStatus: "VERIFIED",
    references: [
      {
        name: "Diane Alvarez",
        relationship: "Former client's family",
        status: "RESPONDED",
        questions: SAMPLE_QUESTIONS,
        summary:
          "Sofia was patient and attentive with my mother, and always communicated clearly with our family.",
      },
    ],
  });

  const daniel = await upsertCaregiver("seed_caregiver_daniel", "daniel@example.test", {
    displayName: "Daniel Cho",
    bio: "Former camp counselor turned full-time nanny. Loves outdoor activities with kids.",
    city: "Chicago",
    state: "IL",
    zip: "60614",
    experienceYears: 4,
    hourlyRateCents: 2400,
    careTypes: ["CHILDCARE"],
    certifications: ["CPR"],
  });
  await setVerification(daniel.id, {
    tier: "BACKGROUND_CHECKED",
    identityStatus: "VERIFIED",
    identityProvider: "stripe_identity",
    identityVerifiedAt: monthsAgo(2),
    backgroundCheckStatus: "VERIFIED",
    backgroundCheckProvider: "checkr",
    continuousMonitoringEnabled: true,
    continuousMonitoringSince: monthsAgo(2),
    referencesStatus: "PENDING",
    references: [
      {
        name: "Maria Santos",
        relationship: "Former employer",
        status: "SENT",
        questions: SAMPLE_QUESTIONS,
      },
    ],
  });

  const priya = await upsertCaregiver("seed_caregiver_priya", "priya@example.test", {
    displayName: "Priya Nair",
    bio: "New to Wardwell — background in special-education classroom support.",
    city: "Denver",
    state: "CO",
    zip: "80203",
    experienceYears: 2,
    hourlyRateCents: 2200,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certifications: [],
  });
  await setVerification(priya.id, {
    tier: "IDENTITY_VERIFIED",
    identityStatus: "VERIFIED",
    identityProvider: "stripe_identity",
    identityVerifiedAt: monthsAgo(1),
    backgroundCheckStatus: "PENDING",
    backgroundCheckProvider: "checkr",
    referencesStatus: "NOT_STARTED",
    references: [],
  });

  const marcus = await upsertCaregiver("seed_caregiver_marcus", "marcus@example.test", {
    displayName: "Marcus Bell",
    bio: "Just joined Wardwell — excited to start caregiving in the Portland area.",
    city: "Portland",
    state: "OR",
    zip: "97205",
    experienceYears: 1,
    hourlyRateCents: 2000,
    careTypes: ["FAMILY_CARE"],
    certifications: [],
  });
  await setVerification(marcus.id, { tier: "UNVERIFIED", references: [] });

  // Availability for a couple of caregivers
  await addAvailability(amara.id, [
    { dayOfWeek: 1, startMinute: 15 * 60, endMinute: 18 * 60 },
    { dayOfWeek: 3, startMinute: 15 * 60, endMinute: 18 * 60 },
    { dayOfWeek: 5, startMinute: 9 * 60, endMinute: 17 * 60 },
  ]);
  await addAvailability(sofia.id, [
    { dayOfWeek: 2, startMinute: 13 * 60, endMinute: 17 * 60 },
    { dayOfWeek: 4, startMinute: 13 * 60, endMinute: 17 * 60 },
  ]);

  // ---- Postings ----
  const nguyenPosting = await prisma.posting.create({
    data: {
      familyProfileId: nguyen.id,
      careType: "CHILDCARE",
      title: "After-school care for two kids (ages 6 and 8)",
      description:
        "Looking for someone warm and reliable for pickup and after-school care three days a week.",
      requirements: ["Comfortable driving kids", "Non-smoker"],
      city: "San Francisco",
      state: "CA",
      zip: "94110",
      scheduleNotes: "Mon/Wed/Fri, 3–6pm",
      status: "BOOKED",
    },
  });

  const nguyenPosting2 = await prisma.posting.create({
    data: {
      familyProfileId: nguyen.id,
      careType: "CHILDCARE",
      title: "Occasional weekend babysitting",
      description: "Looking for backup weekend coverage roughly twice a month.",
      requirements: [],
      city: "San Francisco",
      state: "CA",
      zip: "94110",
      status: "OPEN",
    },
  });

  const alvarezPosting = await prisma.posting.create({
    data: {
      familyProfileId: alvarez.id,
      careType: "ELDERCARE",
      title: "Afternoon support for my father",
      description:
        "My father needs help with mobility, meals, and companionship a few afternoons a week.",
      requirements: ["CNA preferred"],
      city: "Austin",
      state: "TX",
      zip: "78701",
      scheduleNotes: "Tue/Thu, 1–5pm",
      status: "BOOKED",
    },
  });

  // ---- Bookings ----
  const completedBooking = await prisma.booking.create({
    data: {
      postingId: nguyenPosting.id,
      familyProfileId: nguyen.id,
      caregiverProfileId: amara.id,
      status: "COMPLETED",
      startTime: monthsAgo(2),
      endTime: monthsAgo(2),
      rateCents: amara.hourlyRateCents ?? 3200,
    },
  });
  await prisma.review.create({
    data: {
      bookingId: completedBooking.id,
      authorId: (await prisma.user.findUniqueOrThrow({ where: { id: nguyen.userId } })).id,
      caregiverProfileId: amara.id,
      rating: 5,
      body: "Amara has been wonderful with our kids. Punctual, communicative, and they love her.",
    },
  });

  const alvarezBooking = await prisma.booking.create({
    data: {
      postingId: alvarezPosting.id,
      familyProfileId: alvarez.id,
      caregiverProfileId: sofia.id,
      status: "COMPLETED",
      startTime: monthsAgo(1),
      endTime: monthsAgo(1),
      rateCents: sofia.hourlyRateCents ?? 2800,
    },
  });
  await prisma.review.create({
    data: {
      bookingId: alvarezBooking.id,
      authorId: (await prisma.user.findUniqueOrThrow({ where: { id: alvarez.userId } })).id,
      caregiverProfileId: sofia.id,
      rating: 5,
      body: "So relieved to have found Sofia. She treats my father with real dignity.",
    },
  });

  // A pending request, to demo the accept/decline flow
  await prisma.booking.upsert({
    where: { id: "seed_booking_pending" },
    update: {},
    create: {
      id: "seed_booking_pending",
      postingId: nguyenPosting2.id,
      familyProfileId: nguyen.id,
      caregiverProfileId: daniel.id,
      status: "REQUESTED",
      startTime: new Date(Date.now() + 3 * 86400000),
      endTime: new Date(Date.now() + 3 * 86400000 + 4 * 3600000),
      rateCents: daniel.hourlyRateCents ?? 2400,
    },
  });

  console.log("Done.");
}

const SAMPLE_QUESTIONS = {
  questions: [
    "How long did this caregiver work with your family?",
    "Would you describe them as punctual and communicative?",
    "Did you ever have any safety concerns?",
    "Would you hire them again?",
  ],
};

async function upsertFamily(
  clerkId: string,
  email: string,
  profile: {
    displayName: string;
    bio?: string;
    city?: string;
    state?: string;
    zip?: string;
  },
) {
  const user = await prisma.user.upsert({
    where: { clerkId },
    update: {},
    create: { clerkId, email, role: "FAMILY" },
  });
  return prisma.familyProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, ...profile },
  });
}

async function upsertCaregiver(
  clerkId: string,
  email: string,
  profile: {
    displayName: string;
    bio?: string;
    city?: string;
    state?: string;
    zip?: string;
    experienceYears?: number;
    hourlyRateCents?: number;
    careTypes: ("CHILDCARE" | "ELDERCARE" | "FAMILY_CARE")[];
    certifications: string[];
  },
) {
  const user = await prisma.user.upsert({
    where: { clerkId },
    update: {},
    create: { clerkId, email, role: "CAREGIVER" },
  });
  return prisma.caregiverProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, ...profile },
  });
}

async function setVerification(
  caregiverProfileId: string,
  data: {
    tier: "UNVERIFIED" | "IDENTITY_VERIFIED" | "BACKGROUND_CHECKED" | "FULLY_VERIFIED";
    identityStatus?: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | "EXPIRED";
    identityProvider?: string;
    identityVerifiedAt?: Date;
    backgroundCheckStatus?: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | "EXPIRED";
    backgroundCheckProvider?: string;
    continuousMonitoringEnabled?: boolean;
    continuousMonitoringSince?: Date;
    referencesStatus?: "NOT_STARTED" | "PENDING" | "VERIFIED" | "FAILED" | "EXPIRED";
    references: {
      name: string;
      relationship: string;
      status: "PENDING" | "SENT" | "RESPONDED" | "DECLINED";
      questions: unknown;
      summary?: string;
    }[];
  },
) {
  const verification = await prisma.verification.upsert({
    where: { caregiverProfileId },
    update: {
      tier: data.tier,
      identityStatus: data.identityStatus ?? "NOT_STARTED",
      identityProvider: data.identityProvider,
      identityVerifiedAt: data.identityVerifiedAt,
      backgroundCheckStatus: data.backgroundCheckStatus ?? "NOT_STARTED",
      backgroundCheckProvider: data.backgroundCheckProvider,
      continuousMonitoringEnabled: data.continuousMonitoringEnabled ?? false,
      continuousMonitoringSince: data.continuousMonitoringSince,
      referencesStatus: data.referencesStatus ?? "NOT_STARTED",
    },
    create: {
      caregiverProfileId,
      tier: data.tier,
      identityStatus: data.identityStatus ?? "NOT_STARTED",
      identityProvider: data.identityProvider,
      identityVerifiedAt: data.identityVerifiedAt,
      backgroundCheckStatus: data.backgroundCheckStatus ?? "NOT_STARTED",
      backgroundCheckProvider: data.backgroundCheckProvider,
      continuousMonitoringEnabled: data.continuousMonitoringEnabled ?? false,
      continuousMonitoringSince: data.continuousMonitoringSince,
      referencesStatus: data.referencesStatus ?? "NOT_STARTED",
    },
  });

  await prisma.references.deleteMany({ where: { verificationId: verification.id } });
  for (const ref of data.references) {
    await prisma.references.create({
      data: {
        verificationId: verification.id,
        name: ref.name,
        relationship: ref.relationship,
        status: ref.status,
        questions: ref.questions as never,
        summary: ref.summary,
        sentAt: ref.status !== "PENDING" ? new Date() : null,
        respondedAt: ref.status === "RESPONDED" ? new Date() : null,
      },
    });
  }
}

async function addAvailability(
  caregiverProfileId: string,
  slots: { dayOfWeek: number; startMinute: number; endMinute: number }[],
) {
  await prisma.availabilitySlot.deleteMany({ where: { caregiverProfileId } });
  await prisma.availabilitySlot.createMany({
    data: slots.map((s) => ({ caregiverProfileId, ...s })),
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
