import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { Pill } from "@/components/ui/Badge";
import { requireRolePage } from "@/lib/auth";
import { db } from "@/lib/db";
import { COHORT_STATUS_LABEL, COHORT_TYPE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Cohorts" };

export default async function CohortsPage() {
  await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const cohorts = await db.cohort.findMany({ orderBy: { startDate: "desc" }, include: { _count: { select: { placements: true } } } });
  return (
    <>
      <PageHeader title="Cohorts" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Cohorts" }]} description="Intakes of interns and attachees."
        actions={<Link href="/cohorts/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden /> New cohort</Link>} />
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Cohort", "Type", "Period", "Fill rate", "Status"].map((h) => <th key={h} className="px-4 py-3 text-left">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {cohorts.map((c) => {
              const pct = Math.min(100, Math.round((c._count.placements / c.capacity) * 100));
              return (
                <tr key={c.id} className="hover:bg-muted/60">
                  <td className="px-4 py-3"><Link href={`/cohorts/${c.id}`} className="font-medium text-primary hover:underline">{c.name}</Link></td>
                  <td className="px-4 py-3">{COHORT_TYPE_LABEL[c.type]}</td>
                  <td className="px-4 py-3 text-xs">{formatDate(c.startDate)} – {formatDate(c.endDate)}</td>
                  <td className="px-4 py-3 text-[13px] tabular-nums">{c._count.placements} / {c.capacity} <span className="text-xs text-muted-foreground">({pct}%)</span></td>
                  <td className="px-4 py-3"><Pill tone={c.status === "ACTIVE" ? "ok" : "muted"}>{COHORT_STATUS_LABEL[c.status]}</Pill></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {cohorts.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No cohorts yet.</p>}
      </div>
    </>
  );
}
