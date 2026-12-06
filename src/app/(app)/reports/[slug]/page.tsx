import { notFound } from "next/navigation";
import { FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { PrintButton } from "@/components/trainee/PrintButton";
import { Empty } from "@/components/ui/Section";
import { requireUser } from "@/lib/auth";
import { buildReport, type ReportParams } from "@/lib/reports";

export default async function ReportPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<ReportParams> }) {
  const user = await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const report = await buildReport(slug, user, sp);
  if (!report) notFound();
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageHeader title={report.title} description={report.description} crumbs={[{ label: "Dashboard", href: "/" }, { label: "Reports", href: "/reports" }, { label: report.title }]}
        actions={<><a className="btn-secondary no-print" href={`/api/export/${slug}${qs ? `?${qs}` : ""}`}><FileSpreadsheet className="h-4 w-4" aria-hidden /> Export to Excel</a><PrintButton label="Print / PDF" /></>} />
      {slug === "attendance" && <form method="get" className="card no-print mb-4 flex items-end gap-3 p-4"><label className="text-sm font-medium">Month<input type="month" name="month" defaultValue={sp.month ?? new Date().toISOString().slice(0, 7)} className="field mt-1" /></label><button className="btn-primary">Show</button></form>}
      {slug === "ending" && <form method="get" className="card no-print mb-4 flex flex-wrap items-end gap-3 p-4"><label className="text-sm font-medium">From<input type="date" name="from" defaultValue={sp.from} className="field mt-1" /></label><label className="text-sm font-medium">To<input type="date" name="to" defaultValue={sp.to} className="field mt-1" /></label><button className="btn-primary">Show</button></form>}
      <div className="card overflow-x-auto">
        {report.rows.length === 0 ? <Empty>No data for this report.</Empty> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{report.columns.map((c) => <th key={c} scope="col" className="px-4 py-2 text-left">{c}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{report.rows.map((r, i) => <tr key={i} className={r[0] === "TOTAL" || r[0] === "ALL" ? "bg-muted font-semibold" : ""}>{r.map((v, j) => <td key={j} className="px-4 py-2">{v}</td>)}</tr>)}</tbody>
          </table>
        )}
      </div>
      {report.footnote && <p className="mt-3 text-xs text-muted-foreground">{report.footnote}</p>}
    </>
  );
}
