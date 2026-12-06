import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { CohortForm } from "@/components/admin/Forms";
import { AddToCohort } from "@/components/admin/CohortMembers";
import { Section, Empty } from "@/components/ui/Section";
import { StatusBadge, TypeBadge } from "@/components/ui/Badge";
import { requireRolePage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, fullName, toInputDate } from "@/lib/format";

export const metadata = { title: "Cohort" };

export default async function CohortPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const { id } = await params;
  const c = await db.cohort.findUnique({ where: { id } });
  if (!c) notFound();
  const members = await db.placement.findMany({ where: { cohortId: id, trainee: { archivedAt: null } }, include: { department: true, trainee: true }, orderBy: { trainee: { lastName: "asc" } } });
  const cands = await db.placement.findMany({
    where: { cohortId: null, status: { in: ["UPCOMING", "ACTIVE", "EXTENDED"] }, trainee: { archivedAt: null }, ...(c.type !== "MIXED" ? { type: c.type } : {}) },
    include: { trainee: true }, orderBy: { trainee: { lastName: "asc" } }, take: 300,
  });
  const byDept = new Map<string, number>();
  members.forEach((m) => byDept.set(m.department.name, (byDept.get(m.department.name) ?? 0) + 1));
  const pct = Math.min(100, Math.round((members.length / c.capacity) * 100));
  return (
    <>
      <PageHeader title={c.name} description={`${formatDate(c.startDate)} – ${formatDate(c.endDate)} · ${members.length} of ${c.capacity} places filled (${pct}%)`}
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Cohorts", href: "/cohorts" }, { label: c.name }]} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Distribution by department" className="lg:col-span-1">
          {byDept.size === 0 ? <p className="text-sm text-muted-foreground">No members yet.</p> : (
            <ul className="divide-y divide-border text-[13px]">{[...byDept].sort((a, b) => b[1] - a[1]).map(([n, v]) => (
              <li key={n} className="flex justify-between py-2 first:pt-0 last:pb-0"><span>{n}</span><span className="font-medium tabular-nums">{v}</span></li>
            ))}</ul>
          )}
        </Section>
        <Section title="Add members" className="lg:col-span-2">
          <AddToCohort cohortId={c.id} candidates={cands.map((p) => ({ id: p.id, label: `${fullName(p.trainee)} — ${p.refNo}` }))} />
        </Section>
      </div>
      <Section title="Members" className="[&>div:last-child]:p-0">
        {members.length === 0 ? <Empty>No members.</Empty> : (
          <table className="w-full text-sm"><thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Ref. no.", "Name", "Type", "Department", "Status"].map((h) => <th key={h} className="px-4 py-2 text-left">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{members.map((m) => (
              <tr key={m.id}><td className="px-4 py-2 font-mono text-xs">{m.refNo}</td><td className="px-4 py-2"><Link className="font-medium text-primary hover:underline" href={`/trainees/${m.traineeId}`}>{fullName(m.trainee)}</Link></td>
                <td className="px-4 py-2"><TypeBadge type={m.type} /></td><td className="px-4 py-2">{m.department.name}</td><td className="px-4 py-2"><StatusBadge status={m.status} /></td></tr>
            ))}</tbody></table>
        )}
      </Section>
      <Section title="Edit cohort"><CohortForm id={c.id} defaults={{ ...c, startDate: toInputDate(c.startDate), endDate: toInputDate(c.endDate) }} /></Section>
    </>
  );
}
