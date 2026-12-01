import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 text-sm md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-muted">
            Care you can see into. Every check explained, monitoring that
            never stops, and a concern is always one click away.
          </p>
          <p className="mt-6 text-xs text-muted/80">
            Portfolio project running on sandbox and test-mode services. No
            real background checks, payments, or personal data.
          </p>
        </div>
        <div>
          <p className="eyebrow">Families</p>
          <ul className="mt-4 space-y-2.5 text-foreground/80">
            <li><Link href="/caregivers" className="hover:text-foreground">Find a caregiver</Link></li>
            <li><Link href="/postings/new" className="hover:text-foreground">Post a care need</Link></li>
            <li><Link href="/saved" className="hover:text-foreground">Saved caregivers</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Caregivers</p>
          <ul className="mt-4 space-y-2.5 text-foreground/80">
            <li><Link href="/jobs" className="hover:text-foreground">Browse care jobs</Link></li>
            <li><Link href="/sign-up" className="hover:text-foreground">Create a profile</Link></li>
            <li><Link href="/incidents/new" className="text-danger hover:underline">Report a concern</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted">
          © {new Date().getFullYear()} Halden
        </p>
      </div>
    </footer>
  );
}
