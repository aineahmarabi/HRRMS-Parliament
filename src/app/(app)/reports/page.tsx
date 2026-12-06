import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { requireUser } from "@/lib/auth";
import { REPORTS } from "@/lib/reports";

export const metadata = { title: "Reports" };

export default async function ReportsIndex() {
  await requireUser();
  return (
    <>
      <PageHeader title="Reports" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Reports" }]} description="Each report can be exported to Excel or printed. Reports respect your access scope." />
      <ul className="grid gap-4 md:grid-cols-2">
        {REPORTS.map((r) => (
          <li key={r.slug}><Link href={`/reports/${r.slug}`} className="card flex gap-4 border-l-2 border-l-gold p-5 hover:bg-primary-soft">
            <BarChart3 className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden /><div><h2 className="text-base font-semibold text-primary">{r.title}</h2><p className="mt-1 text-sm text-muted-foreground">{r.description}</p></div></Link></li>
        ))}
      </ul>
    </>
  );
}
