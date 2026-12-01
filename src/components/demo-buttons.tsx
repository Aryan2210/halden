"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { getDemoSignInUrl } from "@/app/demo/actions";
import type { DemoRole } from "@/lib/demo-accounts";

export function DemoButtons({ compact = false }: { compact?: boolean }) {
  const clerk = useClerk();
  const [pending, setPending] = useState<DemoRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(role: DemoRole) {
    setError(null);
    setPending(role);
    try {
      const url = await getDemoSignInUrl(role);
      // Signing out redirects on its own, so hand it the demo sign-in URL
      // as the destination instead of navigating afterwards.
      if (clerk.isSignedIn) {
        await clerk.signOut({ redirectUrl: url });
      } else {
        window.location.assign(url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start the demo.");
      setPending(null);
    }
  }

  return (
    <div>
      <div className={`flex flex-wrap gap-2 ${compact ? "" : "mt-1"}`}>
        <button
          type="button"
          onClick={() => start("family")}
          disabled={pending !== null}
          className="btn-secondary"
        >
          {pending === "family" ? "Opening…" : "Explore as a family"}
        </button>
        <button
          type="button"
          onClick={() => start("caregiver")}
          disabled={pending !== null}
          className="btn-secondary"
        >
          {pending === "caregiver" ? "Opening…" : "Explore as a caregiver"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
