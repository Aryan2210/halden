import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { getDbUser } from "@/lib/auth";
import { Logo } from "@/components/logo";

export async function SiteHeader() {
  const user = await getDbUser().catch(() => null);
  const isFamily = Boolean(user?.familyProfile);
  const isCaregiver = Boolean(user?.caregiverProfile);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
        <Logo />

        <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex">
          <NavLink href="/caregivers">Find care</NavLink>
          <NavLink href="/jobs">Care jobs</NavLink>
          <Show when="signed-in">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/messages">Messages</NavLink>
            {isFamily && <NavLink href="/saved">Saved</NavLink>}
            {isCaregiver && <NavLink href="/jobs?mine=1">Applications</NavLink>}
            {isCaregiver && <NavLink href="/verification">Verification</NavLink>}
          </Show>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/incidents/new"
            className="hidden text-[13px] text-danger hover:underline lg:inline"
          >
            Report a concern
          </Link>
          <Show when="signed-out">
            <Link href="/sign-in" className="btn-ghost px-3 text-[13px]">
              Sign in
            </Link>
            <Link href="/sign-up" className="btn-primary px-4 py-2 text-[13px]">
              Get started
            </Link>
          </Show>
          <Show when="signed-in">
            <Link href="/settings" className="btn-ghost px-3 text-[13px]">
              Profile
            </Link>
            <UserButton />
          </Show>
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="transition hover:text-foreground">
      {children}
    </Link>
  );
}
