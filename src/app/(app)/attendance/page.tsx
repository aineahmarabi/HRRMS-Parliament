import Link from "next/link";
import { FilterSelect } from "@/components/ui/Select";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { AttendanceGrid } from "@/components/trainee/AttendanceGrid";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDeptHead, scopedDepartmentWhere, scopedPlacementWhere } from "@/lib/permissions";
import { formOptions, syncPlacementStatuses } from "@/lib/options";
import { fullName, parseDate, todayUtc, toInputDate } from "@/lib/format";

export const metadata = { title: "Attendance" };

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ dept?: string; date?: string }> }) {
  const user = await requireUser();
  await syncPlacementStatuses();
  const sp = await searchParams;
  const today = toInputDate(todayUtc());
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : today;
  const depts = await db.department.findMany({ where: { AND: [scopedDepartmentWhere(user), { active: true }] }, orderBy: { name: "asc" } });
  const deptId = isDeptHead(user) ? user.departmentId : sp.dept && depts.some((d) => d.id === sp.dept) ? sp.dept : undefined;
  void formOptions;

  let rows: { placementId: string; name: string; refNo: string; status: string; remarks: string }[] = [];
  if (deptId) {
    const d = parseDate(date);
    const ps = await db.placement.findMany({
      where: { AND: [scopedPlacementWhere(user), { departmentId: deptId, startDate: { lte: d }, endDate: { gte: d }, status: { in: ["ACTIVE", "EXTENDED", "COMPLETED"] } }] },
      include: { trainee: true, attendance: { where: { date: d } } }, orderBy: { trainee: { lastName: "asc" } },
    });
    rows = ps.map((p) => ({ placementId: p.id, name: fullName(p.trainee), refNo: p.refNo, status: p.attendance[0]?.status ?? "PRESENT", remarks: p.attendance[0]?.remarks ?? "" }));
  }
  return (
    <>
      <PageHeader title="Attendance register" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Attendance" }]} description="Pick a department and date, then mark the exceptions."
        actions={<Link href="/attendance/summary" className="btn-secondary">Monthly summary</Link>} />
      <form method="get" className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        {!isDeptHead(user) && (
          <FilterSelect name="dept" label="Department" defaultValue={deptId ?? ""} options={depts.map((d) => ({ value: d.id, label: d.name }))} allLabel="Select…" />
        )}
        <label className="text-sm font-medium">Date<input type="date" name="date" defaultValue={date} max={today} className="field mt-1" /></label>
        <button className="btn-primary" type="submit">Load</button>
      </form>
      {!deptId ? <div className="card"><Empty>Select a department to begin.</Empty></div>
        : rows.length === 0 ? <div className="card"><Empty>No trainees are on placement in this department on this date.</Empty></div>
        : <AttendanceGrid key={`${deptId}-${date}`} departmentId={deptId} date={date} rows={rows} />}
    </>
  );
}
