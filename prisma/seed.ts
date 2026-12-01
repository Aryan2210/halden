/**
 * Demo data for Halden. Everything here is fabricated — no real people.
 *
 *   npx prisma db seed              # wipe previous seed data and re-seed
 *   npx tsx prisma/seed.ts --if-empty   # only seed a fresh database (used on deploy)
 *
 * Seed-owned users have a clerkId starting with "seed_" or one of the demo
 * emails below, so re-running never touches real sign-ups.
 */
import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: true });

import { PrismaClient } from "../src/generated/prisma/client";
import type {
  CareType,
  VerificationStatus,
  VerificationTier,
} from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { DEMO_ACCOUNTS } from "../src/lib/demo-accounts";

const url = process.env.DATABASE_URL!;
const prisma = new PrismaClient({
  adapter: url.includes("neon.tech")
    ? new PrismaNeon({ connectionString: url })
    : new PrismaPg({ connectionString: url }),
});

const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const daysFromNow = (n: number) => new Date(Date.now() + n * DAY);
const monthsAgo = (n: number) => daysAgo(n * 30);

const QUESTIONS = {
  questions: [
    "How long did this caregiver work with your family?",
    "Would you describe them as punctual and communicative?",
    "Did you ever have any safety concerns?",
    "Would you hire them again?",
  ],
};

type Tier = "full" | "background" | "identity" | "none";

type CaregiverSeed = {
  key: string;
  email?: string;
  name: string;
  bio: string;
  city: string;
  state: string;
  zip: string;
  years: number;
  rate: number;
  careTypes: CareType[];
  certs: string[];
  tier: Tier;
  verifiedMonthsAgo?: number;
  references?: { name: string; relationship: string; summary?: string }[];
  availability?: [day: number, startHour: number, endHour: number][];
};

const CAREGIVERS: CaregiverSeed[] = [
  {
    key: "demo",
    email: DEMO_ACCOUNTS.caregiver.email,
    name: "Maya Thompson",
    bio: "Pediatric nursing student and part-time nanny. Eight years of babysitting experience, bilingual in English and Spanish, and very comfortable with infants and toddlers.",
    city: "Chicago",
    state: "IL",
    zip: "60657",
    years: 5,
    rate: 30,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certs: ["CPR", "First Aid", "Infant Care"],
    tier: "full",
    verifiedMonthsAgo: 7,
    references: [
      { name: "Hannah Weiss", relationship: "Former employer", summary: "Maya looked after our daughter from 4 months to 2 years. Calm, organized and incredibly warm." },
      { name: "Dr. Leon Ortiz", relationship: "Clinical instructor", summary: "Reliable, observant and great under pressure. I'd trust her with my own kids." },
    ],
    availability: [[1, 15, 19], [2, 15, 19], [4, 15, 19], [6, 9, 17]],
  },
  {
    key: "amara",
    name: "Amara Okafor",
    bio: "Early-childhood educator with nine years in home-based childcare. Loves structured play, reading routines and getting kids outside.",
    city: "San Francisco",
    state: "CA",
    zip: "94112",
    years: 9,
    rate: 34,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certs: ["CPR", "First Aid", "Early Childhood Ed. Certificate"],
    tier: "full",
    verifiedMonthsAgo: 11,
    references: [
      { name: "Lena Park", relationship: "Former employer", summary: "Cared for our twins for two years — always on time, great communication, the kids adored her." },
      { name: "Robert Kim", relationship: "Former employer", summary: "Extremely trustworthy and proactive. Would rehire without hesitation." },
    ],
    availability: [[1, 15, 18], [3, 15, 18], [5, 9, 17]],
  },
  {
    key: "sofia",
    name: "Sofia Reyes",
    bio: "Certified nursing assistant focused on compassionate eldercare, mobility support and medication reminders.",
    city: "Austin",
    state: "TX",
    zip: "78704",
    years: 6,
    rate: 29,
    careTypes: ["ELDERCARE"],
    certs: ["CNA", "CPR", "Dementia Care"],
    tier: "full",
    verifiedMonthsAgo: 4,
    references: [
      { name: "Diane Alvarez", relationship: "Client's daughter", summary: "Patient and attentive with my mother, and always kept our family in the loop." },
    ],
    availability: [[2, 13, 17], [4, 13, 17]],
  },
  {
    key: "daniel",
    name: "Daniel Cho",
    bio: "Former camp counselor turned full-time nanny. Big on outdoor play, bike rides and homework help.",
    city: "Chicago",
    state: "IL",
    zip: "60614",
    years: 4,
    rate: 26,
    careTypes: ["CHILDCARE"],
    certs: ["CPR"],
    tier: "background",
    verifiedMonthsAgo: 2,
    references: [{ name: "Maria Santos", relationship: "Former employer" }],
  },
  {
    key: "grace",
    name: "Grace Whitfield",
    bio: "Retired hospice nurse offering gentle companionship, meal prep and appointment escorts for older adults.",
    city: "Evanston",
    state: "IL",
    zip: "60201",
    years: 22,
    rate: 38,
    careTypes: ["ELDERCARE", "FAMILY_CARE"],
    certs: ["RN (inactive)", "CPR", "Hospice & Palliative Care"],
    tier: "full",
    verifiedMonthsAgo: 14,
    references: [
      { name: "Thomas Reid", relationship: "Client's son", summary: "Grace brought real dignity to my father's last year. Unfailingly kind and professional." },
      { name: "Nina Brooks", relationship: "Former colleague", summary: "The nurse every family asks for by name." },
    ],
    availability: [[1, 9, 14], [3, 9, 14], [5, 9, 14]],
  },
  {
    key: "jamal",
    name: "Jamal Harris",
    bio: "Special-education aide with experience supporting kids with autism and ADHD. Patient, structured, and great with routines.",
    city: "Atlanta",
    state: "GA",
    zip: "30307",
    years: 7,
    rate: 31,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certs: ["CPR", "RBT"],
    tier: "full",
    verifiedMonthsAgo: 6,
    references: [
      { name: "Keisha Moore", relationship: "Parent", summary: "Jamal understood our son in a way few people do. Consistent and caring." },
    ],
  },
  {
    key: "elena",
    name: "Elena Petrova",
    bio: "Montessori-trained nanny for infants and toddlers. Fluent in Russian and English; happy to support bilingual households.",
    city: "New York",
    state: "NY",
    zip: "11215",
    years: 8,
    rate: 36,
    careTypes: ["CHILDCARE"],
    certs: ["CPR", "Montessori Infant/Toddler"],
    tier: "full",
    verifiedMonthsAgo: 9,
    references: [
      { name: "Sarah Lindqvist", relationship: "Former employer", summary: "Elena set up the calmest, most thoughtful routines for our baby." },
    ],
  },
  {
    key: "priya",
    name: "Priya Nair",
    bio: "Background in special-education classroom support. Recently relocated and building a local client base.",
    city: "Denver",
    state: "CO",
    zip: "80203",
    years: 2,
    rate: 23,
    careTypes: ["CHILDCARE", "FAMILY_CARE"],
    certs: [],
    tier: "identity",
    verifiedMonthsAgo: 1,
  },
  {
    key: "luis",
    name: "Luis Romero",
    bio: "Home health aide with strength in mobility assistance and post-surgery recovery support.",
    city: "Chicago",
    state: "IL",
    zip: "60608",
    years: 5,
    rate: 27,
    careTypes: ["ELDERCARE"],
    certs: ["HHA", "CPR"],
    tier: "background",
    verifiedMonthsAgo: 3,
    references: [{ name: "Ruth Klein", relationship: "Client" }],
  },
  {
    key: "hana",
    name: "Hana Sato",
    bio: "Weekend and evening babysitter, college senior studying child development. Great with bedtime routines.",
    city: "Seattle",
    state: "WA",
    zip: "98105",
    years: 3,
    rate: 24,
    careTypes: ["CHILDCARE"],
    certs: ["CPR"],
    tier: "background",
    verifiedMonthsAgo: 1,
  },
  {
    key: "marcus",
    name: "Marcus Bell",
    bio: "Just joined — excited to offer respite care and household help in the Portland area.",
    city: "Portland",
    state: "OR",
    zip: "97205",
    years: 1,
    rate: 21,
    careTypes: ["FAMILY_CARE"],
    certs: [],
    tier: "none",
  },
  {
    key: "olivia",
    name: "Olivia Bennett",
    bio: "Live-out family assistant: school pickups, meal prep, light housekeeping and keeping a busy household on schedule.",
    city: "Boston",
    state: "MA",
    zip: "02130",
    years: 6,
    rate: 32,
    careTypes: ["FAMILY_CARE", "CHILDCARE"],
    certs: ["CPR", "Food Handler"],
    tier: "full",
    verifiedMonthsAgo: 5,
    references: [
      { name: "Megan Doyle", relationship: "Former employer", summary: "Olivia ran our house better than we did. Organized, discreet and lovely with the kids." },
    ],
  },
];

type FamilySeed = {
  key: string;
  email?: string;
  name: string;
  bio: string;
  city: string;
  state: string;
  zip: string;
};

const FAMILIES: FamilySeed[] = [
  {
    key: "demo",
    email: DEMO_ACCOUNTS.family.email,
    name: "The Patel Family",
    bio: "Two working parents in Lakeview with a 3-year-old and a 7-year-old. Grandma visits often and could use some company too.",
    city: "Chicago",
    state: "IL",
    zip: "60657",
  },
  { key: "nguyen", name: "The Nguyen Family", bio: "Looking for warm, reliable after-school care for our two kids.", city: "San Francisco", state: "CA", zip: "94110" },
  { key: "alvarez", name: "The Alvarez Family", bio: "Arranging eldercare support for my father a few afternoons a week.", city: "Austin", state: "TX", zip: "78701" },
  { key: "okeefe", name: "The O'Keefe Family", bio: "New parents looking for part-time infant care.", city: "Chicago", state: "IL", zip: "60618" },
  { key: "goldberg", name: "The Goldberg Family", bio: "Need help for our mom after a hip replacement.", city: "Evanston", state: "IL", zip: "60202" },
  { key: "williams", name: "The Williams Family", bio: "Busy household of five looking for a family assistant.", city: "Boston", state: "MA", zip: "02130" },
];

async function main() {
  const ifEmpty = process.argv.includes("--if-empty");
  if (ifEmpty) {
    const count = await prisma.caregiverProfile.count();
    if (count > 0) {
      console.log("Database already has data — skipping seed.");
      return;
    }
  }

  console.log("Seeding Halden demo data (fabricated — no real people)…");
  await wipeSeedData();

  // ---- Caregivers ----
  const cg: Record<string, { id: string; userId: string; rate: number }> = {};
  for (const c of CAREGIVERS) {
    const user = await prisma.user.create({
      data: {
        clerkId: `seed_caregiver_${c.key}`,
        email: c.email ?? `${c.key}@example.test`,
        role: "CAREGIVER",
        createdAt: monthsAgo(c.verifiedMonthsAgo ?? 0),
      },
    });
    const profile = await prisma.caregiverProfile.create({
      data: {
        userId: user.id,
        displayName: c.name,
        bio: c.bio,
        city: c.city,
        state: c.state,
        zip: c.zip,
        experienceYears: c.years,
        hourlyRateCents: c.rate * 100,
        careTypes: c.careTypes,
        certifications: c.certs,
        createdAt: monthsAgo(c.verifiedMonthsAgo ?? 0),
      },
    });
    cg[c.key] = { id: profile.id, userId: user.id, rate: c.rate * 100 };
    await createVerification(profile.id, c);
    if (c.availability) {
      await prisma.availabilitySlot.createMany({
        data: c.availability.map(([dayOfWeek, s, e]) => ({
          caregiverProfileId: profile.id,
          dayOfWeek,
          startMinute: s * 60,
          endMinute: e * 60,
        })),
      });
    }
  }

  // ---- Families ----
  const fam: Record<string, { id: string; userId: string }> = {};
  for (const f of FAMILIES) {
    const user = await prisma.user.create({
      data: {
        clerkId: `seed_family_${f.key}`,
        email: f.email ?? `${f.key}@example.test`,
        role: "FAMILY",
      },
    });
    const profile = await prisma.familyProfile.create({
      data: {
        userId: user.id,
        displayName: f.name,
        bio: f.bio,
        city: f.city,
        state: f.state,
        zip: f.zip,
      },
    });
    fam[f.key] = { id: profile.id, userId: user.id };
  }

  // ---- Postings ----
  const post = async (
    family: string,
    data: {
      careType: CareType;
      title: string;
      description: string;
      requirements?: string[];
      scheduleNotes?: string;
      status?: "OPEN" | "BOOKED" | "CLOSED";
      daysAgo: number;
    },
  ) => {
    const f = FAMILIES.find((x) => x.key === family)!;
    return prisma.posting.create({
      data: {
        familyProfileId: fam[family].id,
        careType: data.careType,
        title: data.title,
        description: data.description,
        requirements: data.requirements ?? [],
        scheduleNotes: data.scheduleNotes,
        status: data.status ?? "OPEN",
        city: f.city,
        state: f.state,
        zip: f.zip,
        createdAt: daysAgo(data.daysAgo),
      },
    });
  };

  const patelAfterSchool = await post("demo", {
    careType: "CHILDCARE",
    title: "After-school care for a 7-year-old",
    description: "School pickup at 3pm, snack, homework help and some park time until a parent is home around 6:30.",
    requirements: ["Comfortable walking pickups", "Non-smoker", "CPR certified"],
    scheduleNotes: "Mon–Thu, 3:00–6:30pm",
    daysAgo: 3,
  });
  const patelGrandma = await post("demo", {
    careType: "ELDERCARE",
    title: "Companionship for grandma, two mornings a week",
    description: "My mother-in-law (78) lives with us part of the year. Looking for someone to share lunch, go on short walks and help with appointments.",
    requirements: ["Patient and conversational", "Eldercare experience"],
    scheduleNotes: "Tue & Fri, 10am–1pm",
    daysAgo: 6,
  });
  const patelDateNight = await post("demo", {
    careType: "CHILDCARE",
    title: "Date-night babysitter",
    description: "Occasional Saturday evenings — dinner, bath and bedtime for two kids.",
    scheduleNotes: "Some Saturdays, 6–11pm",
    status: "BOOKED",
    daysAgo: 40,
  });
  const nguyenAfterSchool = await post("nguyen", {
    careType: "CHILDCARE",
    title: "After-school care for two kids (6 and 8)",
    description: "Pickup and after-school care three days a week.",
    requirements: ["Comfortable driving kids", "Non-smoker"],
    scheduleNotes: "Mon/Wed/Fri, 3–6pm",
    status: "BOOKED",
    daysAgo: 80,
  });
  await post("nguyen", {
    careType: "CHILDCARE",
    title: "Occasional weekend babysitting",
    description: "Backup weekend coverage roughly twice a month.",
    daysAgo: 12,
  });
  const alvarezDad = await post("alvarez", {
    careType: "ELDERCARE",
    title: "Afternoon support for my father",
    description: "Help with mobility, meals and companionship a few afternoons a week.",
    requirements: ["CNA preferred"],
    scheduleNotes: "Tue/Thu, 1–5pm",
    status: "BOOKED",
    daysAgo: 60,
  });
  const okeefeInfant = await post("okeefe", {
    careType: "CHILDCARE",
    title: "Part-time nanny for our 5-month-old",
    description: "Both parents return to work in January. Looking for an experienced infant caregiver in our home in Avondale.",
    requirements: ["Infant experience", "CPR certified", "References"],
    scheduleNotes: "Mon/Wed/Fri, 8am–4pm",
    daysAgo: 2,
  });
  await post("goldberg", {
    careType: "ELDERCARE",
    title: "Post-surgery help for mom (hip replacement)",
    description: "Six weeks of support at home: mobility, light meals, and rides to physical therapy.",
    requirements: ["Mobility assistance experience", "Valid driver's license"],
    scheduleNotes: "Weekdays, 9am–1pm, starting next week",
    daysAgo: 1,
  });
  await post("williams", {
    careType: "FAMILY_CARE",
    title: "Family assistant for a household of five",
    description: "School runs, weeknight dinners, laundry and keeping the family calendar on track.",
    requirements: ["Own car", "Cooking experience"],
    scheduleNotes: "Weekdays, 2–7pm",
    daysAgo: 9,
  });

  // ---- Bookings + reviews ----
  const booking = async (
    family: string,
    caregiver: string,
    postingId: string,
    status: "REQUESTED" | "ACCEPTED" | "COMPLETED",
    start: Date,
    hours: number,
  ) =>
    prisma.booking.create({
      data: {
        postingId,
        familyProfileId: fam[family].id,
        caregiverProfileId: cg[caregiver].id,
        status,
        startTime: start,
        endTime: new Date(start.getTime() + hours * 3_600_000),
        rateCents: cg[caregiver].rate,
      },
    });

  const review = async (
    bookingId: string,
    family: string,
    caregiver: string,
    rating: number,
    body: string,
  ) =>
    prisma.review.create({
      data: {
        bookingId,
        authorId: fam[family].userId,
        caregiverProfileId: cg[caregiver].id,
        rating,
        body,
        createdAt: daysAgo(5),
      },
    });

  const b1 = await booking("nguyen", "amara", nguyenAfterSchool.id, "COMPLETED", daysAgo(60), 3);
  await review(b1.id, "nguyen", "amara", 5, "Amara has been wonderful with our kids. Punctual, communicative, and they love her.");
  const b2 = await booking("alvarez", "sofia", alvarezDad.id, "COMPLETED", daysAgo(30), 4);
  await review(b2.id, "alvarez", "sofia", 5, "So relieved to have found Sofia. She treats my father with real dignity.");
  const b3 = await booking("demo", "demo", patelDateNight.id, "COMPLETED", daysAgo(20), 5);
  await review(b3.id, "demo", "demo", 5, "Maya had both kids asleep by 8:30 and left the kitchen spotless. Booking her again.");
  await booking("demo", "demo", patelDateNight.id, "ACCEPTED", daysFromNow(4), 5);
  await booking("okeefe", "demo", okeefeInfant.id, "REQUESTED", daysFromNow(9), 8);
  await booking("demo", "grace", patelGrandma.id, "REQUESTED", daysFromNow(6), 3);

  // ---- Job board applications ----
  const apply = (postingId: string, caregiver: string, message: string, status: "PENDING" | "SHORTLISTED" = "PENDING") =>
    prisma.application.create({
      data: { postingId, caregiverProfileId: cg[caregiver].id, message, status },
    });
  await apply(patelAfterSchool.id, "daniel", "Hi! I live ten minutes from Lakeview and do school pickups for another family on Fridays. Happy to help with homework too.", "SHORTLISTED");
  await apply(patelAfterSchool.id, "luis", "I'm mostly an eldercare aide but have two nephews this age and flexible afternoons.");
  await apply(patelGrandma.id, "grace", "I'd love to spend time with your mother-in-law — I'm a retired hospice nurse and very comfortable with appointments.", "SHORTLISTED");
  await apply(patelGrandma.id, "luis", "I can do Tuesdays and Fridays and have helped several clients with physical therapy visits.");
  await apply(okeefeInfant.id, "demo", "Infants are my favorite age! I'm CPR and infant-care certified and free Mon/Wed/Fri.");

  // ---- Saved caregivers ----
  await prisma.savedCaregiver.createMany({
    data: [
      { familyProfileId: fam.demo.id, caregiverProfileId: cg.grace.id },
      { familyProfileId: fam.demo.id, caregiverProfileId: cg.daniel.id },
      { familyProfileId: fam.demo.id, caregiverProfileId: cg.amara.id },
    ],
  });

  // ---- Conversations ----
  const convo = async (family: string, caregiver: string, lines: [from: "f" | "c", body: string][]) => {
    const c = await prisma.conversation.create({
      data: { familyProfileId: fam[family].id, caregiverProfileId: cg[caregiver].id, createdAt: daysAgo(lines.length) },
    });
    await prisma.message.createMany({
      data: lines.map(([from, body], i) => ({
        conversationId: c.id,
        senderId: from === "f" ? fam[family].userId : cg[caregiver].userId,
        body,
        createdAt: new Date(Date.now() - (lines.length - i) * 3 * 3_600_000),
      })),
    });
  };
  await convo("demo", "demo", [
    ["f", "Hi Maya! Are you free on the 14th for another date night?"],
    ["c", "Hi! Yes, I'm free from 5:30 onwards. Same routine as last time?"],
    ["f", "Perfect — same routine. I'll send the booking request now."],
    ["c", "Got it, see you then!"],
  ]);
  await convo("demo", "grace", [
    ["f", "Hello Grace, thank you for applying. My mother-in-law is a retired teacher and loves to talk about books."],
    ["c", "That sounds lovely. I'm happy to meet her first over tea so she's comfortable."],
  ]);
  await convo("okeefe", "demo", [
    ["f", "Hi Maya, we loved your profile. Do you have experience with bottle-feeding and naps on a schedule?"],
    ["c", "Yes — my last family's baby was on a 3-nap schedule and combo-fed. Happy to share more on a call!"],
  ]);

  console.log(
    `Done: ${CAREGIVERS.length} caregivers, ${FAMILIES.length} families, demo accounts ${DEMO_ACCOUNTS.family.email} / ${DEMO_ACCOUNTS.caregiver.email}.`,
  );
}

async function createVerification(caregiverProfileId: string, c: CaregiverSeed) {
  const since = monthsAgo(c.verifiedMonthsAgo ?? 0);
  const v = (ok: boolean, pending = false): VerificationStatus =>
    ok ? "VERIFIED" : pending ? "PENDING" : "NOT_STARTED";
  const tierMap: Record<Tier, VerificationTier> = {
    full: "FULLY_VERIFIED",
    background: "BACKGROUND_CHECKED",
    identity: "IDENTITY_VERIFIED",
    none: "UNVERIFIED",
  };
  const identity = c.tier !== "none";
  const background = c.tier === "full" || c.tier === "background";
  const refs = c.tier === "full";

  const verification = await prisma.verification.create({
    data: {
      caregiverProfileId,
      tier: tierMap[c.tier],
      identityStatus: v(identity),
      identityProvider: identity ? "stripe_identity" : null,
      identityVerifiedAt: identity ? since : null,
      backgroundCheckStatus: v(background, c.tier === "identity"),
      backgroundCheckProvider: background || c.tier === "identity" ? "checkr" : null,
      continuousMonitoringEnabled: background,
      continuousMonitoringSince: background ? since : null,
      referencesStatus: v(refs, c.tier === "background"),
    },
  });

  for (const r of c.references ?? []) {
    await prisma.references.create({
      data: {
        verificationId: verification.id,
        name: r.name,
        relationship: r.relationship,
        status: r.summary ? "RESPONDED" : "SENT",
        questions: QUESTIONS,
        summary: r.summary,
        sentAt: since,
        respondedAt: r.summary ? since : null,
      },
    });
  }
}

/** Removes everything owned by seed/demo users so the seed can be re-run. */
async function wipeSeedData() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { clerkId: { startsWith: "seed_" } },
        { email: { in: [DEMO_ACCOUNTS.family.email, DEMO_ACCOUNTS.caregiver.email] } },
      ],
    },
    include: { familyProfile: true, caregiverProfile: true },
  });
  if (users.length === 0) return;

  const userIds = users.map((u) => u.id);
  const familyIds = users.flatMap((u) => (u.familyProfile ? [u.familyProfile.id] : []));
  const caregiverIds = users.flatMap((u) => (u.caregiverProfile ? [u.caregiverProfile.id] : []));
  const bookingWhere = {
    OR: [
      { familyProfileId: { in: familyIds } },
      { caregiverProfileId: { in: caregiverIds } },
    ],
  };
  const bookingIds = (await prisma.booking.findMany({ where: bookingWhere, select: { id: true } })).map((b) => b.id);
  const convoWhere = {
    OR: [
      { familyProfileId: { in: familyIds } },
      { caregiverProfileId: { in: caregiverIds } },
    ],
  };

  await prisma.review.deleteMany({
    where: { OR: [{ bookingId: { in: bookingIds } }, { authorId: { in: userIds } }] },
  });
  await prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } });
  await prisma.incident.deleteMany({
    where: {
      OR: [
        { reporterId: { in: userIds } },
        { bookingId: { in: bookingIds } },
        { subjectCaregiverProfileId: { in: caregiverIds } },
      ],
    },
  });
  await prisma.message.deleteMany({
    where: { OR: [{ senderId: { in: userIds } }, { conversation: convoWhere }] },
  });
  await prisma.conversation.deleteMany({ where: convoWhere });
  await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
  await prisma.adminAction.deleteMany({ where: { adminId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
