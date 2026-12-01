import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Minimal Checkr API client (https://docs.checkr.com). Uses the staging host
 * unless CHECKR_ENV=production. Background checks stay disabled until
 * CHECKR_API_KEY is set — there is no simulator: no key, no checks.
 */

export function checkrEnabled(): boolean {
  return Boolean(process.env.CHECKR_API_KEY);
}

function baseUrl(): string {
  return process.env.CHECKR_ENV === "production"
    ? "https://api.checkr.com/v1"
    : "https://api.checkr-staging.com/v1";
}

async function call<T>(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<T> {
  const key = process.env.CHECKR_API_KEY;
  if (!key) throw new Error("Background checks aren't configured on this deployment (CHECKR_API_KEY is missing).");
  const res = await fetch(`${baseUrl()}${path}`, {
    method,
    headers: {
      // Checkr uses HTTP basic auth with the API key as the username and no password.
      Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(`Checkr ${method} ${path} failed (${res.status}): ${json.error ?? "unknown error"}`);
  }
  return json;
}

export interface CheckrCandidate {
  id: string;
  email: string;
}

export interface CheckrInvitation {
  id: string;
  status: "pending" | "completed" | "expired";
  invitation_url: string;
  candidate_id: string;
  report_id?: string | null;
}

export interface CheckrReport {
  id: string;
  status: "pending" | "complete" | "suspended" | "dispute" | "canceled";
  result: "clear" | "consider" | null;
  adjudication?: string | null;
  candidate_id: string;
}

export function createCandidate(input: {
  email: string;
  firstName?: string;
  lastName?: string;
  customId: string;
}) {
  return call<CheckrCandidate>("POST", "/candidates", {
    email: input.email,
    first_name: input.firstName,
    last_name: input.lastName,
    custom_id: input.customId,
  });
}

/**
 * Invitation = Checkr's hosted apply flow. The candidate completes the FCRA
 * disclosure, authorization and their personal details on Checkr's site, so
 * Halden never handles SSNs or dates of birth.
 */
export function createInvitation(input: {
  candidateId: string;
  state?: string | null;
  city?: string | null;
}) {
  return call<CheckrInvitation>("POST", "/invitations", {
    candidate_id: input.candidateId,
    package: process.env.CHECKR_PACKAGE ?? "tasker_standard",
    work_locations: [
      {
        country: "US",
        ...(input.state ? { state: input.state } : {}),
        ...(input.city ? { city: input.city } : {}),
      },
    ],
  });
}

export function getReport(reportId: string) {
  return call<CheckrReport>("GET", `/reports/${reportId}`);
}

/** Enrolls a cleared candidate in Checkr's continuous criminal monitoring. */
export function enrollContinuousCheck(candidateId: string) {
  return call<{ id: string }>("POST", `/candidates/${candidateId}/continuous_checks`, {
    type: "criminal",
  });
}

/**
 * Checkr signs each webhook with HMAC-SHA256 of the raw body. The secret is
 * CHECKR_WEBHOOK_SECRET if set, otherwise the API key. The header may be bare
 * hex or prefixed with "sha256=".
 */
export function verifyCheckrSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.CHECKR_WEBHOOK_SECRET ?? process.env.CHECKR_API_KEY;
  if (!secret || !header) return false;
  const received = header.replace(/^sha256=/, "").trim();
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  if (received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}
