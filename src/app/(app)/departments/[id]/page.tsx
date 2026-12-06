import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { DepartmentForm, ToggleDepartment } from "@/components/admin/Forms";
import { Section, Empty } from "@/components/ui/Section";
import { StatusBadge, TypeBadge } from "@/components/ui/Badge";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAdmin, scopedDepartmentWhere, scopedTraineeWhere } from "@/lib/permissions";
import { HOUSE_LABEL } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/format";

export const metadata = { title: "Department" };

export default async function DepartmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const d = await db.department.findFirst({ where: { AND: [{ id }, scopedDepartmentWhere(user)] }, include: { staff: { where: { role: "DEPARTMENT_HEAD" }, select: { name: true, email: true, active: true } } } });
  if (!d) notFound();
  const placements = await db.placement.findMany({
    where: { departmentId: id, trainee: scopedTraineeWhere(user) }, orderBy: [{ status: "asc" }, { startDate: "desc" }],
    include: { trainee: { select: { id: true, firstName: true, middleName: true, lastName: true, institution: true } } },
  });
  return (
    <>
      <PageHeader title={d.name} description={`${HOUSE_LABEL[d.house]}${d.directorate ? ` · ${d.directorate}` : ""} · Head: ${d.staff.filter((s) => s.active).map((s) => s.name).join(", ") || "not assigned"}`}
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Departments", href: "/departments" }, { label: d.name }]}
        actions={<Link className="btn-secondary" href={`/trainees?department=${d.id}`}>Open in register</Link>} />
      <Section title={`Placements in this department (${placements.length})`} className="[&>div:last-child]:p-0">
        {placements.length === 0 ? <Empty>No trainees placed in this department.</Empty> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Ref. no.", "Name", "Type", "Institution", "Period", "Status"].map((h) => <th key={h} className="px-4 py-2 text-left">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{placements.map((p) => (
              <tr key={p.id}><td className="px-4 py-2 font-mono text-xs">{p.refNo}</td>
                <td className="px-4 py-2"><Link className="font-medium text-primary hover:underline" href={`/trainees/${p.trainee.id}`}>{fullName(p.trainee)}</Link></td>
                <td className="px-4 py-2"><TypeBadge type={p.type} /></td><td className="px-4 py-2">{p.trainee.institution}</td>
                <td className="px-4 py-2 text-xs">{formatDate(p.startDate)} – {formatDate(p.endDate)}</td><td className="px-4 py-2"><StatusBadge status={p.status} /></td></tr>
            ))}</tbody>
          </table>
        )}
      </Section>
      {isAdmin(user) && (
        <Section title="Administer department" actions={<ToggleDepartment id={d.id} active={d.active} />}>
          <DepartmentForm id={d.id} defaults={d} />
          <p className="mt-3 text-xs text-muted-foreground">Department heads are assigned under Administration → Users (role “Department Head” + department).</p>
        </Section>
      )}
    </>
  );
}
