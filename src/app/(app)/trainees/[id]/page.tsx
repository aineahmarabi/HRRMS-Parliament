import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, FileText, Pencil, Printer } from "lucide-react";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { StatusBadge, TypeBadge, Pill } from "@/components/ui/Badge";
import { DL, Empty, Notice, Section } from "@/components/ui/Section";
import { ArchiveButton, NewPlacementPanel, NoteForm, PlacementActionBar, SupervisorForm } from "@/components/trainee/Panels";
import { PhotoForm, UploadForm } from "@/components/trainee/Uploader";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { isAdmin, isDeptHead, isHr } from "@/lib/permissions";
import { currentPlacement, getScopedTrainee } from "@/lib/trainee-queries";
import { formOptions } from "@/lib/options";
import { getSettings } from "@/lib/settings";
import { deleteDocumentAction } from "@/server/actions/documents";
import { DeleteDocument } from "@/components/trainee/DeleteDocument";
import {
  ATT_LABEL, DOC_LABEL, EVAL_CRITERIA, GENDER_LABEL, HOUSE_LABEL, LEVEL_LABEL, LIVE_STATUSES, PERIOD_LABEL, REC_LABEL,
} from "@/lib/constants";
import { formatDate, formatKes, fullName, monthStart, todayUtc } from "@/lib/format";
import { cn, maskNationalId } from "@/lib/utils";

export const metadata = { title: "Trainee record" };

const TABS = [
  ["overview", "Overview"], ["placement", "Placement"], ["academic", "Academic"], ["documents", "Documents"],
  ["attendance", "Attendance"], ["evaluations", "Evaluations"], ["notes", "Notes"], ["history", "History"],
] as const;

export default async function TraineeProfile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = await getScopedTrainee(user, id);
  const { tab: reqTab } = await searchParams;
  const tab = TABS.some(([k]) => k === reqTab) ? reqTab! : "overview";
  const headLive = !isDeptHead(user) || t.placements.some((p) => p.departmentId === user.departmentId && (LIVE_STATUSES as readonly string[]).includes(p.status));
  const visibleTabs = TABS.filter(([k]) => (k !== "history" || isHr(user)) && ((k !== "documents" && k !== "notes") || headLive));
  const cur = currentPlacement(t.placements);
  const pids = t.placements.map((p) => p.id);
  const hr = isHr(user);
  const canMutate = hr && !t.archivedAt;
  const settings = await getSettings();

  // Every full view of the national ID on the profile is audit-logged.
  // Department heads never see the full ID (masked below), so there is nothing to log for them.
  if (tab === "overview" && !isDeptHead(user)) await audit({ userId: user.id, action: "VIEW_NATIONAL_ID", entity: "Trainee", entityId: t.id });
  if ((tab === "documents" || tab === "notes") && !headLive) notFound();

  return (
    <>
      <PageHeader
        title={fullName(t)}
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: fullName(t) }]}
        description={cur ? `${cur.refNo} · ${cur.department.name}` : undefined}
        actions={<>
          {canMutate && <Link href={`/trainees/${t.id}/edit`} className="btn-secondary"><Pencil className="h-4 w-4" aria-hidden /> Edit</Link>}
          {cur && ["ACTIVE", "EXTENDED", "UPCOMING", "COMPLETED"].includes(cur.status) && <Link href={`/trainees/${t.id}/letter?p=${cur.id}`} className="btn-secondary"><FileText className="h-4 w-4" aria-hidden /> Placement letter</Link>}
          {cur?.status === "COMPLETED" && <Link href={`/trainees/${t.id}/certificate?p=${cur.id}`} className="btn-secondary"><Award className="h-4 w-4" aria-hidden /> Certificate</Link>}
        </>}
      />
      {t.archivedAt && <Notice tone="bad">This record was archived on {formatDate(t.archivedAt)}.</Notice>}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {cur && <TypeBadge type={cur.type} />}
        {cur && <StatusBadge status={cur.status} />}
        {t.personWithDisability && <Pill tone="warn">Person with disability</Pill>}
        {t.placements.length > 1 && <Pill>{t.placements.length} placements on record</Pill>}
      </div>

      <nav aria-label="Record sections" className="mb-6 flex flex-wrap gap-1 border-b border-border">
        {visibleTabs.map(([k, label]) => (
          <Link key={k} href={`/trainees/${t.id}?tab=${k}`} aria-current={tab === k ? "page" : undefined}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-primary")}>{label}</Link>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="mb-6 flex flex-wrap items-start gap-6">
            <div className="flex h-36 w-28 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted text-xs text-muted-foreground">
              {t.photoPath
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={`/api/photos/${t.id}`} alt={`Photo of ${fullName(t)}`} className="h-full w-full object-cover" />
                : "No photo"}
            </div>
            {canMutate && <div className="self-end"><PhotoForm traineeId={t.id} /></div>}
          </div>
          <Section title="Personal details">
            <DL items={[
              ["Full name", fullName(t)], ["National ID / passport no.", <span key="id" className="font-mono">{isDeptHead(user) ? maskNationalId(t.nationalIdNo) : t.nationalIdNo}</span>],
              ["Gender", GENDER_LABEL[t.gender]], ["Date of birth", formatDate(t.dateOfBirth)], ["Phone", t.phone], ["Email", t.email],
              ["County", t.county], ["Sub-county", t.subCounty], ["Postal address", t.postalAddress],
              ["Person with disability", t.personWithDisability ? `Yes${t.disabilityDetails ? ` — ${t.disabilityDetails}` : ""}` : "No"],
            ]} />
          </Section>
          <Section title="Next of kin / emergency contact">
            <DL items={[["Name", t.kinName], ["Relationship", t.kinRelationship], ["Phone", t.kinPhone]]} />
          </Section>
          <Section title="Compliance">
            <DL items={[
              ["KRA PIN", t.kraPin], ["Insurance / NITA policy no.", t.insurancePolicyNo], ["Insurance expiry", formatDate(t.insuranceExpiry)],
              ["NDA / code of conduct", t.ndaSigned ? `Signed ${formatDate(t.ndaSignedAt)}` : "Not signed"],
            ]} />
          </Section>
          {hr && <div className="flex justify-end">{t.archivedAt ? (isAdmin(user) && <ArchiveButton traineeId={t.id} restore />) : <ArchiveButton traineeId={t.id} />}</div>}
        </>
      )}

      {tab === "placement" && await PlacementTab()}
      {tab === "academic" && (
        <Section title="Academic details">
          <DL items={[
            ["Institution", t.institution], ["Course / programme", t.course], ["Level", LEVEL_LABEL[t.level]],
            ["Year of study", t.yearOfStudy], ["Admission / registration no.", t.admissionNo], ["Graduation year", t.graduationYear],
          ]} />
        </Section>
      )}
      {tab === "documents" && await DocumentsTab()}
      {tab === "attendance" && await AttendanceTab()}
      {tab === "evaluations" && await EvaluationsTab()}
      {tab === "notes" && await NotesTab()}
      {tab === "history" && hr && await HistoryTab()}
    </>
  );

  async function PlacementTab() {
    const o = hr ? await formOptions() : null;
    const sups = o?.supervisors ?? (await formOptions()).supervisors;
    return (
      <>
        {canMutate && o && <div className="relative mb-6 flex justify-end"><NewPlacementPanel traineeId={t.id} depts={o.depts} cohorts={o.cohorts} supervisors={o.supervisors} /></div>}
        {t.placements.map((p) => {
          const live = !["COMPLETED", "WITHDRAWN", "TERMINATED"].includes(p.status);
          return (
            <Section key={p.id} title={`${p.refNo} · ${p.department.name}`} actions={<div className="flex gap-2"><TypeBadge type={p.type} /><StatusBadge status={p.status} /></div>}>
              <DL items={[
                ["House", HOUSE_LABEL[p.department.house]], ["Cohort", p.cohort?.name], ["Start date", formatDate(p.startDate)], ["End date", formatDate(p.endDate)],
                ["Supervisor", p.supervisor?.name ?? p.supervisorName], ["Monthly stipend", p.type === "INTERN" ? formatKes(p.monthlyStipend) : null],
                ["Exit date", formatDate(p.exitDate)], ["Exit reason / remarks", p.exitReason],
              ]} />
              {(hr || isDeptHead(user)) && !t.archivedAt && (
                <div className="mt-4 border-t border-border pt-4">
                  <SupervisorForm placementId={p.id} supervisors={sups} current={p.supervisorUserId} currentName={p.supervisorName} />
                </div>
              )}
              {canMutate && o && <div className="relative mt-4 border-t border-border pt-4"><PlacementActionBar placementId={p.id} traineeId={t.id} depts={o.depts} live={live} /></div>}
            </Section>
          );
        })}
      </>
    );
  }

  async function DocumentsTab() {
    const docs = await db.traineeDocument.findMany({ where: { traineeId: t.id }, orderBy: { createdAt: "desc" }, include: { uploadedBy: { select: { name: true } } } });
    const have = new Set(docs.map((d) => d.type));
    const required = cur ? settings.mandatoryDocs[cur.type] : [];
    const missing = required.filter((r) => !have.has(r));
    return (
      <>
        {cur && (missing.length > 0
          ? <Notice tone="warn"><strong>Missing mandatory documents:</strong> {missing.map((m) => DOC_LABEL[m]).join(", ")}.</Notice>
          : <Notice tone="ok">All mandatory documents are on file.</Notice>)}
        {canMutate && <Section title="Upload a document"><UploadForm traineeId={t.id} /></Section>}
        <Section title="Documents on file" className="overflow-hidden [&>div:last-child]:p-0">
          {docs.length === 0 ? <Empty>No documents uploaded.</Empty> : (
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">Type</th><th className="px-4 py-2 text-left">File</th><th className="px-4 py-2 text-left">Uploaded</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-2">{DOC_LABEL[d.type]}</td>
                    <td className="px-4 py-2"><a className="text-primary underline" href={`/api/documents/${d.id}`}>{d.originalName}</a> <span className="text-xs text-muted-foreground">({Math.ceil(d.size / 1024)} KB)</span></td>
                    <td className="px-4 py-2 text-xs">{formatDate(d.createdAt)} · {d.uploadedBy.name}</td>
                    <td className="px-4 py-2 text-right">{canMutate && <DeleteDocument action={deleteDocumentAction.bind(null, d.id)} name={d.originalName} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      </>
    );
  }

  async function AttendanceTab() {
    const where = { traineeId: t.id, placementId: { in: pids } };
    const [recs, grouped] = await Promise.all([
      db.attendanceRecord.findMany({ where, orderBy: { date: "desc" }, take: 31 }),
      db.attendanceRecord.groupBy({ by: ["status"], where, _count: true }),
    ]);
    return (
      <>
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(Object.keys(ATT_LABEL) as (keyof typeof ATT_LABEL)[]).map((s) => (
            <div key={s} className="card p-4"><p className="text-xs text-muted-foreground">{ATT_LABEL[s]}</p><p className="text-2xl text-primary">{grouped.find((g) => g.status === s)?._count ?? 0}</p></div>
          ))}
        </div>
        <Section title="Most recent records" className="[&>div:last-child]:p-0">
          {recs.length === 0 ? <Empty>No attendance recorded yet.</Empty> : (
            <table className="w-full text-sm"><thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">Date</th><th className="px-4 py-2 text-left">Status</th><th className="px-4 py-2 text-left">Remarks</th></tr></thead>
              <tbody className="divide-y divide-border">{recs.map((r) => <tr key={r.id}><td className="px-4 py-2">{formatDate(r.date)}</td><td className="px-4 py-2">{ATT_LABEL[r.status]}</td><td className="px-4 py-2">{r.remarks}</td></tr>)}</tbody></table>
          )}
        </Section>
      </>
    );
  }

  async function EvaluationsTab() {
    const evs = await db.evaluation.findMany({ where: { traineeId: t.id, placementId: { in: pids } }, orderBy: { createdAt: "desc" }, include: { evaluator: { select: { name: true } }, placement: { select: { refNo: true } } } });
    const canEval = !t.archivedAt && cur && (isHr(user) || (isDeptHead(user) && cur.departmentId === user.departmentId));
    return (
      <>
        {canEval && <div className="mb-4 flex justify-end"><Link className="btn-primary" href={`/trainees/${t.id}/evaluations/new?p=${cur!.id}`}>New evaluation</Link></div>}
        {evs.length === 0 && <div className="card"><Empty>No evaluations recorded.</Empty></div>}
        {evs.map((e) => {
          const avg = (EVAL_CRITERIA.reduce((s, [k]) => s + e[k], 0) / EVAL_CRITERIA.length).toFixed(1);
          return (
            <Section key={e.id} title={`${PERIOD_LABEL[e.period]}${e.periodMonth ? ` · ${e.periodMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}` : ""}`} actions={<Pill tone={e.recommendation === "NOT_RECOMMENDED" ? "bad" : "ok"}>{REC_LABEL[e.recommendation]}</Pill>}>
              <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {EVAL_CRITERIA.map(([k, l]) => <div key={k}><p className="text-xs text-muted-foreground">{l}</p><p className="text-xl text-primary">{e[k]}<span className="text-xs text-muted-foreground">/5</span></p></div>)}
                <div><p className="text-xs text-muted-foreground">Average</p><p className="text-xl text-accent">{avg}</p></div>
              </div>
              <p className="whitespace-pre-line text-sm">{e.comments}</p>
              <p className="mt-3 text-xs text-muted-foreground">By {e.evaluator.name} · {formatDate(e.createdAt)} · {e.placement.refNo}</p>
            </Section>
          );
        })}
      </>
    );
  }

  async function NotesTab() {
    const notes = await db.traineeNote.findMany({ where: { traineeId: t.id }, orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } });
    return (
      <>
        {!t.archivedAt && <Section title="New note"><NoteForm traineeId={t.id} /></Section>}
        <Section title="Notes & incidents">
          {notes.length === 0 ? <p className="text-sm text-muted-foreground">No notes recorded.</p> : (
            <ul className="space-y-4">{notes.map((n) => <li key={n.id} className="border-l-2 border-gold pl-4"><p className="whitespace-pre-line text-sm">{n.body}</p><p className="mt-1 text-xs text-muted-foreground">{n.author.name} · {formatDate(n.createdAt)}</p></li>)}</ul>
          )}
        </Section>
      </>
    );
  }

  async function HistoryTab() {
    const logs = await db.auditLog.findMany({
      where: { OR: [{ entityId: { in: [t.id, ...pids] } }, { summary: { path: ["traineeId"], equals: t.id } }] },
      orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { name: true } } },
    });
    return (
      <Section title="Activity history (audit trail)" className="[&>div:last-child]:p-0">
        {logs.length === 0 ? <Empty>No activity recorded.</Empty> : (
          <table className="w-full text-sm"><thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">When</th><th className="px-4 py-2 text-left">User</th><th className="px-4 py-2 text-left">Action</th><th className="px-4 py-2 text-left">Detail</th></tr></thead>
            <tbody className="divide-y divide-border">{logs.map((l) => (
              <tr key={l.id}><td className="whitespace-nowrap px-4 py-2 text-xs">{l.createdAt.toLocaleString("en-GB")}</td><td className="px-4 py-2">{l.user?.name ?? "—"}</td><td className="px-4 py-2 font-mono text-xs">{l.action} · {l.entity}</td><td className="px-4 py-2 text-xs text-muted-foreground">{l.summary ? JSON.stringify(l.summary) : ""}</td></tr>
            ))}</tbody></table>
        )}
      </Section>
    );
  }
}
