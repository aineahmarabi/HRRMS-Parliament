import Link from "next/link";
import { Plus, Upload, Search } from "lucide-react";
import { FilterSelect } from "@/components/ui/Select";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge, TypeBadge, Pill } from "@/components/ui/Badge";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isHr, isAdmin, isDeptHead } from "@/lib/permissions";
import { currentPlacement, registerWhere, type RegisterFilters } from "@/lib/trainee-queries";
import { formOptions, syncPlacementStatuses } from "@/lib/options";
import { COUNTIES, GENDER_LABEL, HOUSE_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/format";
import { maskNationalId } from "@/lib/utils";

export const metadata = { title: "Trainee Register" };
const PAGE_SIZE = 25;

export default async function RegisterPage({ searchParams }: { searchParams: Promise<RegisterFilters> }) {
  const user = await requireUser();
  const f = await searchParams;
  await syncPlacementStatuses();
  const page = Math.max(1, Number(f.page) || 1);
  const where = registerWhere(user, f);
  const [total, rows, opts] = await Promise.all([
    db.trainee.count({ where }),
    db.trainee.findMany({
      where, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { placements: { orderBy: { startDate: "desc" }, include: { department: { select: { name: true } }, cohort: { select: { name: true } } } } },
    }),
    formOptions(),
  ]);

  const params = f as Record<string, string | undefined>;
  const sel = "field py-1.5";
  return (
    <>
      <PageHeader title="Trainee Register" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register" }]}
        description="Search and filter interns and attachees. Filters are kept in the address bar so any view can be bookmarked or shared."
        actions={isHr(user) ? <>
          <Link href="/trainees/import" className="btn-secondary"><Upload className="h-4 w-4" aria-hidden /> Bulk import</Link>
          <Link href="/trainees/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden /> New trainee</Link></> : undefined} />

      <form method="get" className="card mb-4 p-4" role="search" aria-label="Filter trainees">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-primary" aria-hidden />
            <input name="q" type="search" defaultValue={f.q} aria-label="Search the register" placeholder="Search by name, reference no., ID number, phone, email or institution" className="field h-11 pl-11 text-[15px]" />
          </div>
          <button className="btn-primary h-11 px-6" type="submit">Search</button>
          <Link href="/trainees" className="btn-secondary h-11">Reset</Link>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <FilterSelect className="min-w-0" name="type" label="Type" defaultValue={f.type ?? ""} options={Object.entries(TYPE_LABEL).map(([v, l]) => ({ value: v, label: l }))} />
          {!isDeptHead(user) && <FilterSelect className="min-w-0" name="department" label="Department" defaultValue={f.department ?? ""} options={opts.depts.map((d) => ({ value: d.id, label: d.name }))} />}
          {!isDeptHead(user) && <FilterSelect className="min-w-0" name="house" label="House" defaultValue={f.house ?? ""} options={Object.entries(HOUSE_LABEL).map(([v, l]) => ({ value: v, label: l }))} />}
          <FilterSelect className="min-w-0" name="cohort" label="Cohort" defaultValue={f.cohort ?? ""} options={opts.cohorts.map((c) => ({ value: c.id, label: c.name }))} />
          <FilterSelect className="min-w-0" name="status" label="Status" defaultValue={f.status ?? ""} options={Object.entries(STATUS_LABEL).map(([v, l]) => ({ value: v, label: l }))} />
          <FilterSelect className="min-w-0" name="county" label="County" defaultValue={f.county ?? ""} options={COUNTIES.map((c) => ({ value: c, label: c }))} />
          <FilterSelect className="min-w-0" name="gender" label="Gender" defaultValue={f.gender ?? ""} options={Object.entries(GENDER_LABEL).map(([v, l]) => ({ value: v, label: l }))} />
          <label className="text-xs font-medium">Placement from
            <input type="date" name="from" defaultValue={f.from} className={sel} /></label>
          <label className="text-xs font-medium">Placement to
            <input type="date" name="to" defaultValue={f.to} className={sel} /></label>
          <label className="flex items-end gap-2 pb-2 text-xs font-medium"><input type="checkbox" name="pwd" value="1" defaultChecked={f.pwd === "1"} className="accent-primary" /> Persons with disability</label>
          {isAdmin(user) && <label className="flex items-end gap-2 pb-2 text-xs font-medium"><input type="checkbox" name="archived" value="1" defaultChecked={f.archived === "1"} className="accent-primary" /> Include archived</label>}
        </div>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground">
              <tr>{["Ref. no.", "Name", "Type", "Department", "Institution", "ID no.", "Placement", "Status"].map((h) => <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((t) => {
                const visible = isDeptHead(user) ? t.placements.filter((p) => p.departmentId === user.departmentId) : t.placements;
                const p = currentPlacement(visible);
                return (
                  <tr key={t.id} className="hover:bg-muted/60">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{p?.refNo}</td>
                    <td className="px-4 py-3">
                      <Link href={`/trainees/${t.id}`} className="font-medium text-primary hover:underline">{fullName(t)}</Link>
                      {t.archivedAt && <span className="ml-2"><Pill tone="bad">Archived</Pill></span>}
                      {t.personWithDisability && <span className="ml-2"><Pill tone="warn">PWD</Pill></span>}
                      {visible.length > 1 && <span className="ml-2"><Pill>{visible.length} placements</Pill></span>}
                    </td>
                    <td className="px-4 py-3">{p && <TypeBadge type={p.type} />}</td>
                    <td className="px-4 py-3">{p?.department.name}</td>
                    <td className="px-4 py-3">{t.institution}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{maskNationalId(t.nationalIdNo)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">{p && `${formatDate(p.startDate)} – ${formatDate(p.endDate)}`}</td>
                    <td className="px-4 py-3">{p && <StatusBadge status={p.status} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>No trainees match these filters.</Empty>}
        </div>
        <Pagination page={page} pages={Math.ceil(total / PAGE_SIZE)} total={total} params={params} basePath="/trainees" />
      </div>
    </>
  );
}
