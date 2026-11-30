"use client";

import { useState } from "react";
import { completeOnboarding } from "@/app/onboarding/actions";

const CARE_TYPES = [
  { value: "CHILDCARE", label: "Childcare" },
  { value: "ELDERCARE", label: "Eldercare" },
  { value: "FAMILY_CARE", label: "Family care" },
];

export function OnboardingForm() {
  const [role, setRole] = useState<"FAMILY" | "CAREGIVER" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setPending(true);
    try {
      await completeOnboarding(formData);
    } catch (err) {
      if (err instanceof Error && err.message !== "NEXT_REDIRECT") {
        setError(err.message);
      } else if (
        typeof err === "object" &&
        err !== null &&
        "digest" in err &&
        typeof (err as { digest?: unknown }).digest === "string" &&
        (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
      ) {
        throw err;
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setPending(false);
    }
  }

  if (!role) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <RoleCard
          title="I need care"
          body="Post what you need, browse verified caregivers, message and book."
          onClick={() => setRole("FAMILY")}
        />
        <RoleCard
          title="I'm a caregiver"
          body="Build a profile, complete verification, and accept bookings."
          onClick={() => setRole("CAREGIVER")}
        />
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="role" value={role} />

      <button
        type="button"
        onClick={() => setRole(null)}
        className="text-sm text-muted hover:text-foreground"
      >
        ← Choose a different account type
      </button>

      <Field label="Your name" required>
        <input
          name="displayName"
          required
          className="input"
          placeholder={role === "FAMILY" ? "e.g. The Nguyen Family" : "e.g. Jordan Rivera"}
        />
      </Field>

      <Field label="Short bio">
        <textarea name="bio" rows={3} className="input" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City">
          <input name="city" className="input" />
        </Field>
        <Field label="State">
          <input name="state" className="input" maxLength={2} placeholder="CA" />
        </Field>
        <Field label="ZIP">
          <input name="zip" className="input" />
        </Field>
      </div>

      {role === "CAREGIVER" && (
        <>
          <Field label="Care types you offer">
            <div className="flex flex-wrap gap-3">
              {CARE_TYPES.map((ct) => (
                <label
                  key={ct.value}
                  className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary"
                >
                  <input
                    type="checkbox"
                    name="careTypes"
                    value={ct.value}
                    className="sr-only"
                  />
                  {ct.label}
                </label>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Years of experience">
              <input
                name="experienceYears"
                type="number"
                min={0}
                className="input"
              />
            </Field>
            <Field label="Hourly rate ($)">
              <input
                name="hourlyRate"
                type="number"
                min={0}
                step="0.01"
                className="input"
              />
            </Field>
          </div>

          <Field label="Certifications" hint="Comma-separated, e.g. CPR, First Aid">
            <input name="certifications" className="input" />
          </Field>
        </>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Finish setup"}
      </button>
    </form>
  );
}

function RoleCard({
  title,
  body,
  onClick,
}: {
  title: string;
  body: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border border-border bg-surface p-6 text-left transition hover:border-primary/40 hover:shadow-sm"
    >
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </button>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
