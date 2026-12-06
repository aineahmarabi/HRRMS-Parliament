import { PageHeader } from "@/components/layout/Breadcrumbs";
import { TraineeForm } from "@/components/forms/TraineeForm";
import { requireRolePage } from "@/lib/auth";
import { formOptions } from "@/lib/options";
import { createTraineeAction } from "@/server/actions/trainees";

export const metadata = { title: "New trainee" };

export default async function NewTraineePage() {
  await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  const o = await formOptions();
  return (
    <>
      <PageHeader title="Register a trainee" description="Capture the personal, academic and placement details. A reference number is generated automatically."
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: "New" }]} />
      <TraineeForm mode="create" action={createTraineeAction} depts={o.depts} cohorts={o.cohorts} supervisors={o.supervisors} cancelHref="/trainees" />
    </>
  );
}
