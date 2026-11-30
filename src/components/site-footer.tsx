import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-muted">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p>
            Wardwell is a portfolio/demo build running on sandbox vendor
            credentials — not a live service handling real verifications.
          </p>
          <div className="flex gap-6">
            <Link href="/caregivers" className="hover:text-foreground">
              Find care
            </Link>
            <Link href="/incidents/new" className="text-danger hover:underline">
              Report a concern
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
