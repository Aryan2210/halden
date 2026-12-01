const STYLE: Record<string, string> = {
  PENDING: "border-border text-muted",
  SHORTLISTED: "border-primary/20 bg-primary-soft text-primary",
  DECLINED: "border-danger/20 bg-danger-soft text-danger",
  WITHDRAWN: "border-border text-muted line-through",
};
const LABEL: Record<string, string> = {
  PENDING: "Under review",
  SHORTLISTED: "Shortlisted",
  DECLINED: "Not selected",
  WITHDRAWN: "Withdrawn",
};

export function ApplicationStatus({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STYLE[status] ?? STYLE.PENDING}`}>
      {LABEL[status] ?? status}
    </span>
  );
}
