import Link from "next/link";
import { EmblemSlot } from "@/components/EmblemSlot";
import { FlagRule } from "@/components/layout/FlagRule";
import { ErrorPanel } from "@/components/layout/ErrorPanel";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <FlagRule />
      <header className="flex items-center gap-3 bg-primary px-6 py-3 text-primary-foreground">
        <EmblemSlot className="h-10 w-10" />
        <div className="leading-tight"><p className="font-serif text-base font-semibold tracking-wide">PARLIAMENT OF KENYA</p><p className="text-xs text-white/80">Parliamentary Service Commission</p></div>
      </header>
      <div className="flex-1 px-4">
        <ErrorPanel code="404" title="Page not found" message="The address you entered is not part of the Intern & Attachee Management System." actions={<Link href="/" className="btn-primary">Return to the system</Link>} />
      </div>
    </main>
  );
}
