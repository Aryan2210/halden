import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-primary" aria-hidden>
        <path
          d="M4 20V9.5L12 4l8 5.5V20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 20v-6h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <span className="font-display text-2xl leading-none tracking-tight text-foreground">
        Halden
      </span>
    </Link>
  );
}
