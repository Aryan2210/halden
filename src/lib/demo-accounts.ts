/**
 * Shared demo accounts. The seed script creates their profiles; the
 * "Explore the demo" buttons sign visitors into them with one click.
 * "+clerk_test" addresses are Clerk test emails (no real inbox needed).
 */
export const DEMO_ACCOUNTS = {
  family: {
    email: "halden.family+clerk_test@example.com",
    firstName: "Demo",
    lastName: "Family",
  },
  caregiver: {
    email: "halden.caregiver+clerk_test@example.com",
    firstName: "Demo",
    lastName: "Caregiver",
  },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;
