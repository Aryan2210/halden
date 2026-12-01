import { SignUp } from "@clerk/nextjs";
import { DemoButtons } from "@/components/demo-buttons";

export default function Page() {
  return (
    <div className="mx-auto grid min-h-[75vh] max-w-6xl items-center gap-14 px-6 py-16 md:grid-cols-2">
      <div className="hidden md:block">
        <p className="eyebrow">Halden</p>
        <h1 className="mt-4 font-display text-5xl leading-tight">
          Care you can <em className="text-primary">see into</em>.
        </h1>
        <p className="mt-5 max-w-sm text-muted">
          Just want a look around? Open a ready-made demo account instead —
          no email or password needed.
        </p>
        <div className="mt-6">
          <DemoButtons />
        </div>
      </div>
      <div className="flex flex-col items-center gap-8">
        <SignUp />
        <div className="md:hidden">
          <DemoButtons compact />
        </div>
      </div>
    </div>
  );
}
