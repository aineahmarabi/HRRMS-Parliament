import { notFound } from "next/navigation";
import { OfficialDoc } from "@/components/trainee/OfficialDoc";
import { PrintButton } from "@/components/trainee/PrintButton";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { requireRolePage } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getScopedTrainee } from "@/lib/trainee-queries";
import { formatLongDate, fullName } from "@/lib/format";
import { TYPE_LABEL } from "@/lib/constants";

export const metadata = { title: "Certificate of completion" };

export default async function Certificate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const user = await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const { id } = await params;
  const t = await getScopedTrainee(user, id);
  const { p: pid } = await searchParams;
  const p = t.placements.find((x) => x.id === pid);
  // Only available once the placement is COMPLETED.
  if (!p || p.status !== "COMPLETED") notFound();
  await audit({ userId: user.id, action: "PRINT_CERTIFICATE", entity: "Placement", entityId: p.id, summary: { traineeId: t.id } });
  const role = p.type === "INTERN" ? "internship" : "industrial attachment";
  return (
    <>
      <div className="no-print"><PageHeader title="Certificate of completion" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: fullName(t), href: `/trainees/${t.id}` }, { label: "Certificate" }]} actions={<PrintButton />} /></div>
      <OfficialDoc title="Certificate of Completion" refNo={`${p.refNo}/CERT`} date={formatLongDate(new Date())} signatories={["Clerk of the National Assembly", "Director, Human Resources"]}>
        <p>This is to certify that <strong>{fullName(t)}</strong>, holder of National ID/Passport No. <strong>{t.nationalIdNo}</strong>, a student of <strong>{t.institution}</strong> pursuing {t.course}, has satisfactorily completed an {role} ({TYPE_LABEL[p.type]}, Ref. {p.refNo}) at the Parliament of Kenya in the <strong>{p.department.name}</strong> department.</p>
        <p>The {role} ran from <strong>{formatLongDate(p.startDate)}</strong> to <strong>{formatLongDate(p.exitDate ?? p.endDate)}</strong>.</p>
        <p>During this period the trainee demonstrated commitment to the work of the Parliamentary Service. We wish them every success in their future endeavours.</p>
      </OfficialDoc>
    </>
  );
}
