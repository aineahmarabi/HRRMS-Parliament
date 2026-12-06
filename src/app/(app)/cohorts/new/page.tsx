import { PageHeader } from "@/components/layout/Breadcrumbs";
import { CohortForm } from "@/components/admin/Forms";
import { requireRolePage } from "@/lib/auth";

export const metadata = { title: "New cohort" };
export default async function NewCohort() {
  await requireRolePage("HR_OFFICER", "SYSTEM_ADMIN");
  return (<><PageHeader title="New cohort" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Cohorts", href: "/cohorts" }, { label: "New" }]} /><CohortForm /></>);
}
