import Link from "next/link";
import { FilterSelect } from "@/components/ui/Select";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { Pagination } from "@/components/ui/Pagination";
import { Pill } from "@/components/ui/Badge";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDeptHead, scopedDepartmentWhere, scopedPlacementWhere } from "@/lib/permissions";
import { EVAL_CRITERIA, PERIOD_LABEL, REC_LABEL } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/format";

export const metadata = { title: "Evaluations" };
const PAGE = 25;

export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ dept?: string; period?: string; rec?: string; page?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const depts = await db.department.findMany({ where: scopedDepartmentWhere(user), orderBy: { name: "asc" } });
  const where = {
    placement: { AND: [scopedPlacementWhere(user), !isDeptHead(user) && sp.dept ? { departmentId: sp.dept } : {}] },
    ...(sp.period ? { period: sp.period as never } : {}), ...(sp.rec ? { recommendation: sp.rec as never } : {}),
  };
  const [total, rows] = await Promise.all([
    db.evaluation.count({ where }),
    db.evaluation.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { trainee: true, evaluator: { select: { name: true } }, placement: { include: { department: true } } } }),
  ]);
  return (
    <>
      <PageHeader title="Evaluations" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Evaluations" }]} description="To record an evaluation, open the trainee’s profile and choose Evaluations → New evaluation." />
      <form method="get" className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        {!isDeptHead(user) && <FilterSelect name="dept" label="Department" defaultValue={sp.dept ?? ""} options={depts.map((d) => ({ value: d.id, label: d.name }))} />}
        <FilterSelect name="period" label="Period" defaultValue={sp.period ?? ""} options={Object.entries(PERIOD_LABEL).map(([v, l]) => ({ value: v, label: l }))} />
        <FilterSelect name="rec" label="Recommendation" defaultValue={sp.rec ?? ""} options={Object.entries(REC_LABEL).map(([v, l]) => ({ value: v, label: l }))} />
        <button className="btn-primary" type="submit">Filter</button>
      </form>
      <div className="card overflow-hidden">
        {rows.length === 0 ? <Empty>No evaluations found.</Empty> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Trainee", "Department", "Period", "Average", "Recommendation", "Evaluator", "Date"].map((h) => <th key={h} className="px-4 py-2 text-left">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{rows.map((e) => (
              <tr key={e.id}><td className="px-4 py-2"><Link className="font-medium text-primary hover:underline" href={`/trainees/${e.traineeId}?tab=evaluations`}>{fullName(e.trainee)}</Link></td><td className="px-4 py-2">{e.placement.department.name}</td>
                <td className="px-4 py-2">{PERIOD_LABEL[e.period]}</td><td className="px-4 py-2">{(EVAL_CRITERIA.reduce((s, [k]) => s + e[k], 0) / 6).toFixed(1)}</td>
                <td className="px-4 py-2"><Pill tone={e.recommendation === "NOT_RECOMMENDED" ? "bad" : "ok"}>{REC_LABEL[e.recommendation]}</Pill></td><td className="px-4 py-2">{e.evaluator.name}</td><td className="px-4 py-2 text-xs">{formatDate(e.createdAt)}</td></tr>
            ))}</tbody>
          </table>
        )}
        <Pagination page={page} pages={Math.ceil(total / PAGE)} total={total} params={sp} basePath="/evaluations" />
      </div>
    </>
  );
}
