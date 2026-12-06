import { PageHeader } from "@/components/layout/Breadcrumbs";
import { TraineeForm } from "@/components/forms/TraineeForm";
import { requireRolePage } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getScopedTrainee } from "@/lib/trainee-queries";
import { notFound } from "next/navigation";
import { toInputDate, fullName } from "@/lib/format";
import { updateTraineeAction } from "@/server/actions/trainees";

export const metadata = { title: "Edit trainee" };

export default async function EditTraineePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const { id } = await params;
  const t = await getScopedTrainee(user, id);
  if (t.archivedAt) notFound();
  await audit({ userId: user.id, action: "VIEW_NATIONAL_ID", entity: "Trainee", entityId: t.id });
  const { placements: _pl, ...person } = t;
  void _pl;
  const defaults = {
    ...person, dateOfBirth: toInputDate(t.dateOfBirth), insuranceExpiry: toInputDate(t.insuranceExpiry), ndaSignedAt: toInputDate(t.ndaSignedAt),
  };
  return (
    <>
      <PageHeader title={`Edit ${fullName(t)}`}
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: fullName(t), href: `/trainees/${t.id}` }, { label: "Edit" }]} />
      <TraineeForm mode="edit" action={updateTraineeAction.bind(null, id)} defaults={defaults} depts={[]} cohorts={[]} supervisors={[]} cancelHref={`/trainees/${id}`} />
    </>
  );
}
