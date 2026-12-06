import { PageHeader } from "@/components/layout/Breadcrumbs";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { SettingsForm } from "@/components/admin/Forms";
import { requireRolePage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireRolePage("SYSTEM_ADMIN");
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Administration" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Administration" }, { label: "Settings" }]} />
      <AdminTabs active="settings" />
      <SettingsForm org={{ name: s.name, refPrefix: s.refPrefix }} mandatory={s.mandatoryDocs} />
    </>
  );
}
