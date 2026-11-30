import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getDbUser } from "@/lib/auth";
import { OnboardingForm } from "@/components/onboarding-form";

export default async function OnboardingPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const existing = await getDbUser();
  if (existing) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-2xl font-semibold text-foreground">
        Set up your Wardwell account
      </h1>
      <p className="mt-2 text-sm text-muted">
        Tell us who you are. You can add more detail — including
        verification, for caregivers — any time from your dashboard.
      </p>
      <div className="mt-8">
        <OnboardingForm />
      </div>
    </div>
  );
}
