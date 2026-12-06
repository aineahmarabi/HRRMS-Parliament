import Link from "next/link";
import { ArrowLeft, Home, Search, ShieldAlert } from "lucide-react";

export function ErrorPanel({ code, title, message, actions, children }: {
  code: string; title: string; message: string; children?: React.ReactNode;
  actions?: "navigate" | "retry" | React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center py-16 text-center">
      <p className="text-8xl font-semibold tracking-tight text-primary/15" aria-hidden>{code}</p>
      <div className="-mt-6 mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold bg-gold-soft text-warning"><ShieldAlert className="h-7 w-7" aria-hidden /></div>
      <h1 className="text-3xl font-semibold text-primary">{title}</h1>
      <div className="gold-rule my-5 w-40" />
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>
      {children}
      {actions === "navigate" && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary"><Home className="h-4 w-4" aria-hidden /> Go to dashboard</Link>
          <Link href="/trainees" className="btn-secondary"><Search className="h-4 w-4" aria-hidden /> Search the register</Link>
        </div>
      )}
      {actions && actions !== "navigate" && actions !== "retry" && <div className="mt-8 flex gap-3">{actions}</div>}
    </div>
  );
}

export const BackLink = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className="btn-secondary"><ArrowLeft className="h-4 w-4" aria-hidden /> {label}</Link>
);
