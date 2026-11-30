import { requireDbUser } from "@/lib/auth";
import { fileIncident } from "@/app/incidents/actions";

export default async function ReportIncidentPage({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string }>;
}) {
  await requireDbUser();
  const { bookingId } = await searchParams;

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Report a concern
      </h1>
      <p className="mt-2 text-sm text-muted">
        This goes directly to Wardwell&apos;s trust &amp; safety team, not to
        the other person. Tell us what happened — we&apos;ll follow up.
      </p>

      <form action={fileIncident} className="mt-8 space-y-5">
        {bookingId && <input type="hidden" name="bookingId" value={bookingId} />}

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Category <span className="text-danger">*</span>
          </span>
          <select name="category" required className="input" defaultValue="">
            <option value="" disabled>
              Choose one
            </option>
            <option value="SAFETY_CONCERN">Safety concern</option>
            <option value="POLICY_VIOLATION">Policy violation</option>
            <option value="FRAUD">Fraud</option>
            <option value="PAYMENT_DISPUTE">Payment dispute</option>
            <option value="OTHER">Other</option>
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            What happened? <span className="text-danger">*</span>
          </span>
          <textarea name="description" required rows={6} className="input" />
        </label>

        <button
          type="submit"
          className="rounded-full bg-danger px-6 py-3 text-sm font-medium text-white hover:opacity-90"
        >
          Submit report
        </button>
      </form>
    </div>
  );
}
