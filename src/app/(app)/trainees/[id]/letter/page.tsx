import { notFound } from "next/navigation";
import { OfficialDoc } from "@/components/trainee/OfficialDoc";
import { PrintButton } from "@/components/trainee/PrintButton";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { requireRolePage } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getScopedTrainee } from "@/lib/trainee-queries";
import { formatLongDate, fullName } from "@/lib/format";

export const metadata = { title: "Placement letter" };

export default async function Letter({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const user = await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const { id } = await params;
  const t = await getScopedTrainee(user, id);
  const { p: pid } = await searchParams;
  const p = t.placements.find((x) => x.id === pid);
  if (!p || ["WITHDRAWN", "TERMINATED"].includes(p.status)) notFound();
  await audit({ userId: user.id, action: "PRINT_LETTER", entity: "Placement", entityId: p.id, summary: { traineeId: t.id } });
  const what = p.type === "INTERN" ? "internship" : "industrial attachment";
  return (
    <>
      <div className="no-print"><PageHeader title="Placement / acceptance letter" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: fullName(t), href: `/trainees/${t.id}` }, { label: "Letter" }]} actions={<PrintButton />} /></div>
      <OfficialDoc title={`Letter of Acceptance — ${p.type === "INTERN" ? "Internship" : "Industrial Attachment"}`} refNo={p.refNo} date={formatLongDate(new Date())} signatories={["Clerk of the National Assembly", "Director, Human Resources"]}>
        <p>Dear <strong>{t.firstName} {t.lastName}</strong>,</p>
        <p>We are pleased to inform you that your application has been accepted and you have been placed for {what} at the Parliament of Kenya, <strong>{p.department.name}</strong> department.</p>
        <p>Your placement runs from <strong>{formatLongDate(p.startDate)}</strong> to <strong>{formatLongDate(p.endDate)}</strong>. You are required to report to the Human Resources office on the first day with your original National ID, institution introduction letter and the other documents on the checklist provided.</p>
        <p>During your {what} you are bound by the Parliamentary Service Commission code of conduct and the confidentiality obligations applicable to all staff and trainees.</p>
        <p>Please confirm your acceptance by signing the duplicate of this letter.</p>
      </OfficialDoc>
    </>
  );
}
