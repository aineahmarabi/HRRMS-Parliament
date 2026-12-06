import Link from "next/link";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { DepartmentForm } from "@/components/admin/Forms";
import { Section } from "@/components/ui/Section";
import { Pill } from "@/components/ui/Badge";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAdmin, scopedDepartmentWhere } from "@/lib/permissions";
import { HOUSE_LABEL } from "@/lib/constants";
import { syncPlacementStatuses } from "@/lib/options";

export const metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const user = await requireUser();
  await syncPlacementStatuses();
  const depts = await db.department.findMany({
    where: scopedDepartmentWhere(user), orderBy: [{ house: "asc" }, { name: "asc" }],
    include: { placements: { where: { status: { in: ["ACTIVE", "EXTENDED"] }, trainee: { archivedAt: null } }, select: { type: true } }, staff: { where: { role: "DEPARTMENT_HEAD", active: true }, select: { name: true } } },
  });
  return (
    <>
      <PageHeader title="Departments" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Departments" }]} description="Active interns and attachees by department." />
      {isAdmin(user) && <Section title="Add a department"><DepartmentForm /></Section>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Department", "Code", "House", "Head", "Interns", "Attachees", "Status"].map((h) => <th key={h} className="px-4 py-3 text-left">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">
            {depts.map((d) => (
              <tr key={d.id} className="hover:bg-muted/60">
                <td className="px-4 py-3"><Link href={`/departments/${d.id}`} className="font-medium text-primary hover:underline">{d.name}</Link>{d.isSample && <span className="ml-2"><Pill>Sample</Pill></span>}</td>
                <td className="px-4 py-3 font-mono text-xs">{d.code}</td>
                <td className="px-4 py-3">{HOUSE_LABEL[d.house]}</td>
                <td className="px-4 py-3">{d.staff.map((s) => s.name).join(", ") || "—"}</td>
                <td className="px-4 py-3">{d.placements.filter((p) => p.type === "INTERN").length}</td>
                <td className="px-4 py-3">{d.placements.filter((p) => p.type === "ATTACHEE").length}</td>
                <td className="px-4 py-3">{d.active ? <Pill tone="ok">Active</Pill> : <Pill>Inactive</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
