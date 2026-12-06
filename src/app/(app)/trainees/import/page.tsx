import { PageHeader } from "@/components/layout/Breadcrumbs";
import { ImportWizard } from "@/components/admin/ImportWizard";
import { requireRolePage } from "@/lib/auth";

export const metadata = { title: "Bulk import" };
export default async function ImportPage() {
  await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  return (
    <>
      <PageHeader title="Bulk import" description="Upload a CSV or Excel file for a new cohort. You will see a row-by-row preview with validation errors before anything is saved."
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: "Bulk import" }]} />
      <ImportWizard />
    </>
  );
}
