import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-lg font-semibold tracking-tight text-foreground">
            Wardwell
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-foreground/80 md:flex">
          <Link href="/caregivers" className="hover:text-foreground">
            Find care
          </Link>
          <Show when="signed-in">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/messages" className="hover:text-foreground">
              Messages
            </Link>
          </Show>
          <Link
            href="/incidents/new"
            className="font-medium text-danger hover:underline"
          >
            Report a concern
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Show when="signed-out">
            <Link
              href="/sign-in"
              className="rounded-full px-4 py-2 text-sm font-medium text-foreground/80 hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Get started
            </Link>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>
      </div>
    </header>
  );
}
