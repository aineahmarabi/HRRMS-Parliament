import Link from "next/link";
import { FilterSelect } from "@/components/ui/Select";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDeptHead, scopedDepartmentWhere, scopedPlacementWhere } from "@/lib/permissions";
import { ATT_LABEL } from "@/lib/constants";
import { fullName } from "@/lib/format";

export const metadata = { title: "Attendance summary" };

export default async function AttendanceSummary({ searchParams }: { searchParams: Promise<{ dept?: string; month?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : new Date().toISOString().slice(0, 7);
  const from = new Date(`${month}-01T00:00:00Z`);
  const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
  const depts = await db.department.findMany({ where: scopedDepartmentWhere(user), orderBy: { name: "asc" } });
  const deptId = isDeptHead(user) ? user.departmentId : sp.dept || undefined;
  const ps = await db.placement.findMany({
    where: { AND: [scopedPlacementWhere(user), deptId ? { departmentId: deptId } : {}, { startDate: { lt: to }, endDate: { gte: from } }] },
    include: { trainee: true, department: true, attendance: { where: { date: { gte: from, lt: to } } } }, orderBy: [{ department: { name: "asc" } }, { trainee: { lastName: "asc" } }],
  });
  const keys = Object.keys(ATT_LABEL) as (keyof typeof ATT_LABEL)[];
  return (
    <>
      <PageHeader title="Monthly attendance summary" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Attendance", href: "/attendance" }, { label: "Summary" }]} />
      <form method="get" className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        {!isDeptHead(user) && <FilterSelect name="dept" label="Department" defaultValue={deptId ?? ""} options={depts.map((d) => ({ value: d.id, label: d.name }))} />}
        <label className="text-sm font-medium">Month<input type="month" name="month" defaultValue={month} className="field mt-1" /></label>
        <button className="btn-primary" type="submit">Show</button>
      </form>
      <div className="card overflow-x-auto">
        {ps.length === 0 ? <Empty>No placements in this period.</Empty> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">Trainee</th><th className="px-4 py-2 text-left">Department</th>{keys.map((k) => <th key={k} className="px-3 py-2 text-center">{ATT_LABEL[k]}</th>)}<th className="px-3 py-2 text-center">Attendance %</th></tr></thead>
            <tbody className="divide-y divide-border">{ps.map((p) => {
              const c = Object.fromEntries(keys.map((k) => [k, p.attendance.filter((a) => a.status === k).length]));
              const total = p.attendance.length - c.OFF_DUTY;
              return (
                <tr key={p.id}><td className="px-4 py-2"><Link className="font-medium text-primary hover:underline" href={`/trainees/${p.traineeId}?tab=attendance`}>{fullName(p.trainee)}</Link></td><td className="px-4 py-2">{p.department.name}</td>
                  {keys.map((k) => <td key={k} className="px-3 py-2 text-center">{c[k]}</td>)}
                  <td className="px-3 py-2 text-center font-medium">{total > 0 ? `${Math.round(((c.PRESENT) / total) * 100)}%` : "—"}</td></tr>
              );
            })}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
