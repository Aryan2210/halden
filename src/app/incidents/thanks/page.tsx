import Link from "next/link";

export default function IncidentThanksPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold text-foreground">
        Report received
      </h1>
      <p className="mt-3 text-sm text-muted">
        Thank you for flagging this. Wardwell&apos;s trust &amp; safety team
        reviews every report — in a live product this would include a
        committed response time, which this demo build doesn&apos;t simulate.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
