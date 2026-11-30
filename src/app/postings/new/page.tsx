import { requireFamilyUser } from "@/lib/auth";
import { createPosting } from "@/app/postings/actions";

export default async function NewPostingPage() {
  await requireFamilyUser();

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-foreground">
        Post a care need
      </h1>
      <p className="mt-2 text-sm text-muted">
        Describe what you&apos;re looking for. You&apos;ll use this posting
        when you request a booking with a caregiver.
      </p>

      <form action={createPosting} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Care type <span className="text-danger">*</span>
          </span>
          <select name="careType" required className="input" defaultValue="">
            <option value="" disabled>
              Choose one
            </option>
            <option value="CHILDCARE">Childcare</option>
            <option value="ELDERCARE">Eldercare</option>
            <option value="FAMILY_CARE">Family care</option>
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Title <span className="text-danger">*</span>
          </span>
          <input
            name="title"
            required
            className="input"
            placeholder="e.g. After-school care for two kids"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Description <span className="text-danger">*</span>
          </span>
          <textarea name="description" required rows={4} className="input" />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Schedule notes
          </span>
          <input
            name="scheduleNotes"
            className="input"
            placeholder="e.g. Weekdays 3–6pm, starting in September"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm font-medium text-foreground">City</span>
            <input name="city" className="input" />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-foreground">State</span>
            <input name="state" maxLength={2} className="input" />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-foreground">ZIP</span>
            <input name="zip" className="input" />
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-foreground">
            Requirements
          </span>
          <input
            name="requirements"
            className="input"
            placeholder="Comma-separated, e.g. Non-smoker, Comfortable with dogs"
          />
        </label>

        <button
          type="submit"
          className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Post need
        </button>
      </form>
    </div>
  );
}
