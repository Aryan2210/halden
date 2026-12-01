import { toggleSaved } from "@/app/saved/actions";

export function SaveButton({ caregiverProfileId, saved }: { caregiverProfileId: string; saved: boolean }) {
  return (
    <form action={toggleSaved.bind(null, caregiverProfileId)}>
      <button
        type="submit"
        aria-pressed={saved}
        className={saved ? "btn border border-accent/40 bg-accent-soft text-accent" : "btn-secondary"}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path
            d="M6 3.5h12v17l-6-4.2-6 4.2z"
            fill={saved ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        {saved ? "Saved" : "Save"}
      </button>
    </form>
  );
}
