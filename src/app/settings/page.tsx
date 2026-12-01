import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateProfile } from "@/app/settings/actions";
import { CARE_TYPES } from "@/lib/labels";

export const metadata: Metadata = { title: "Your profile" };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const user = await requireDbUser();
  if (user.role === "ADMIN" && !user.familyProfile && !user.caregiverProfile) redirect("/admin");

  const family = user.familyProfile;
  const caregiver = user.caregiverProfile;
  const profile = family ?? caregiver!;
  const availability = caregiver
    ? await prisma.availabilitySlot.findMany({ where: { caregiverProfileId: caregiver.id } })
    : [];
  const slotFor = (day: number) => availability.find((s) => s.dayOfWeek === day);

  return (
    <div className="page-narrow">
      <p className="eyebrow">{family ? "Family account" : "Caregiver account"}</p>
      <h1 className="page-title mt-3">Your profile</h1>
      <p className="mt-3 text-muted">
        {caregiver ? (
          <>
            This is what families see on{" "}
            <Link href={`/caregivers/${caregiver.id}`} className="text-foreground underline underline-offset-4">
              your public profile
            </Link>
            . Verification status is managed by the trust team and can&apos;t be edited here.
          </>
        ) : (
          "Caregivers see your family name, city and bio when you post a job or send a message."
        )}
      </p>

      {saved && (
        <p className="mt-6 rounded-md border border-primary/20 bg-primary-soft px-4 py-3 text-sm text-primary">
          Profile saved.
        </p>
      )}

      <form action={updateProfile} key={profile.updatedAt.toISOString()} className="mt-10 space-y-10">
        <Fieldset title="Basics">
          <Field label="Display name">
            <input name="displayName" required defaultValue={profile.displayName} className="input" />
          </Field>
          <Field label="Bio">
            <textarea name="bio" rows={4} defaultValue={profile.bio ?? ""} className="input" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City"><input name="city" defaultValue={profile.city ?? ""} className="input" /></Field>
            <Field label="State"><input name="state" maxLength={2} defaultValue={profile.state ?? ""} className="input uppercase" /></Field>
            <Field label="ZIP"><input name="zip" defaultValue={profile.zip ?? ""} className="input" /></Field>
          </div>
        </Fieldset>

        {caregiver && (
          <>
            <Fieldset title="Experience & rates">
              <Field label="Care types you offer">
                <div className="mt-2 flex flex-wrap gap-2">
                  {CARE_TYPES.map((ct) => (
                    <label
                      key={ct.value}
                      className="cursor-pointer rounded-full border border-border px-3.5 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
                    >
                      <input
                        type="checkbox"
                        name="careTypes"
                        value={ct.value}
                        defaultChecked={caregiver.careTypes.includes(ct.value)}
                        className="sr-only"
                      />
                      {ct.label}
                    </label>
                  ))}
                </div>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Years of experience">
                  <input name="experienceYears" type="number" min={0} defaultValue={caregiver.experienceYears ?? ""} className="input" />
                </Field>
                <Field label="Hourly rate ($)">
                  <input
                    name="hourlyRate"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={caregiver.hourlyRateCents ? (caregiver.hourlyRateCents / 100).toFixed(2) : ""}
                    className="input"
                  />
                </Field>
              </div>
              <Field label="Certifications" hint="Comma-separated, e.g. CPR, First Aid">
                <input name="certifications" defaultValue={caregiver.certifications.join(", ")} className="input" />
              </Field>
            </Fieldset>

            <Fieldset title="Weekly availability">
              <ul className="divide-y divide-border border-y border-border">
                {DAYS.map((day, i) => {
                  const slot = slotFor(i);
                  return (
                    <li key={day} className="flex flex-wrap items-center gap-4 py-3">
                      <label className="flex w-36 cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" name={`day_${i}`} defaultChecked={Boolean(slot)} className="h-4 w-4 accent-[var(--primary)]" />
                        {day}
                      </label>
                      <input type="time" name={`start_${i}`} defaultValue={toTime(slot?.startMinute ?? 9 * 60)} className="input !mt-0 w-32" />
                      <span className="text-sm text-muted">to</span>
                      <input type="time" name={`end_${i}`} defaultValue={toTime(slot?.endMinute ?? 17 * 60)} className="input !mt-0 w-32" />
                    </li>
                  );
                })}
              </ul>
            </Fieldset>
          </>
        )}

        <div className="flex items-center gap-3 border-t border-border pt-6">
          <button type="submit" className="btn-primary px-6">Save changes</button>
          <Link href="/dashboard" className="btn-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-5">
      <legend className="mb-5 font-display text-2xl">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
