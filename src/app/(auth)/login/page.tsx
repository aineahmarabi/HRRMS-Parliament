import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2, ClipboardCheck, FileText, ShieldCheck, Users } from "lucide-react";
import { EmblemSlot } from "@/components/EmblemSlot";
import { MicroStripe } from "@/components/layout/MicroStripe";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const CAPABILITIES = [
  { Icon: Users, title: "One register", text: "Every intern and attachee, with their full placement history, in one searchable record." },
  { Icon: Building2, title: "Grouped by department", text: "See who is placed where, who supervises them and when each placement ends." },
  { Icon: FileText, title: "Documents on file", text: "Mandatory documents tracked per trainee, with placement letters and certificates." },
  { Icon: ClipboardCheck, title: "Attendance and evaluations", text: "Daily attendance and structured evaluations recorded by the department." },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/");
  const { next } = await searchParams;

  return (
    <main className="grid h-dvh overflow-hidden bg-background lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Left: brand and information (desktop only) */}
      <section aria-label="About this system" className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex xl:p-16 [@media(max-height:760px)]:py-8">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full border border-white/10" />

        <div className="relative">
          <div className="flex items-center gap-4">
            <EmblemSlot className="h-14 w-14 shrink-0" />
            <div>
              <p className="text-lg font-semibold tracking-tight">Parliament of Kenya</p>
              <p className="text-sm text-white/70">Parliamentary Service Commission</p>
            </div>
          </div>
          <MicroStripe className="mt-6 w-14 [@media(max-height:760px)]:mt-4" />
        </div>

        <div className="relative max-w-xl">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-[2.75rem]">Intern &amp; Attachee Management System</h1>
          <p className="mt-4 text-base leading-relaxed text-white/75 [@media(max-height:760px)]:hidden">
            The official record of interns and industrial attachees placed across the Parliamentary Service.
          </p>
          <ul className="mt-10 grid gap-x-8 gap-y-6 xl:grid-cols-2 [@media(max-height:760px)]:mt-6 [@media(max-height:760px)]:gap-y-4">
            {CAPABILITIES.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10"><Icon className="h-4 w-4" aria-hidden /></span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-white/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex max-w-xl items-start gap-3 text-xs leading-relaxed text-white/70">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
          <p>
            <strong className="font-semibold text-white">Authorised use only.</strong> This system holds personal data protected under the
            Data Protection Act, 2019. Access is restricted to authorised staff; all activity is monitored and recorded.
          </p>
        </div>
      </section>

      {/* Right: sign in */}
      <section className="flex min-h-0 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-6">
          <div className="w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-3">
                <EmblemSlot tone="light" className="h-11 w-11 shrink-0" />
                <div className="leading-tight">
                  <p className="text-base font-semibold tracking-tight">Parliament of Kenya</p>
                  <p className="text-xs text-muted-foreground">Intern &amp; Attachee Management System</p>
                </div>
              </div>
              <MicroStripe className="mt-4 w-12" />
            </div>

            <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
            <p className="mb-6 mt-1.5 text-sm text-muted-foreground">Use your official Parliament email address.</p>
            <LoginForm next={next} />
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground lg:hidden">
              Authorised use only. Personal data is protected under the Data Protection Act, 2019, and all activity is recorded.
            </p>
          </div>
        </div>
        <footer className="shrink-0 px-6 py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Parliament of Kenya · Parliamentary Service Commission. All rights reserved.
        </footer>
      </section>
    </main>
  );
}
