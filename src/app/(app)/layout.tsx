import { EmblemSlot } from "@/components/EmblemSlot";
import { Header } from "@/components/layout/Header";
import { Sidebar, type NavGroup } from "@/components/layout/Sidebar";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { NAV_ACCESS, type NavKey } from "@/lib/permissions";

type Def = { key: NavKey; label: string; href: string; icon: string };
const GROUPS: { label: string; items: Def[] }[] = [
  { label: "Overview", items: [{ key: "dashboard", label: "Dashboard", href: "/", icon: "dashboard" }] },
  { label: "Trainee management", items: [
    { key: "trainees", label: "Trainee register", href: "/trainees", icon: "trainees" },
    { key: "departments", label: "Departments", href: "/departments", icon: "departments" },
    { key: "cohorts", label: "Cohorts", href: "/cohorts", icon: "cohorts" },
  ] },
  { label: "Daily operations", items: [
    { key: "attendance", label: "Attendance", href: "/attendance", icon: "attendance" },
    { key: "evaluations", label: "Evaluations", href: "/evaluations", icon: "evaluations" },
  ] },
  { label: "Insights", items: [{ key: "reports", label: "Reports & exports", href: "/reports", icon: "reports" }] },
  { label: "Administration", items: [
    { key: "admin", label: "Users", href: "/admin/users", icon: "users" },
    { key: "admin", label: "Audit log", href: "/admin/audit", icon: "audit" },
    { key: "admin", label: "Settings", href: "/admin/settings", icon: "settings" },
  ] },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const dept = user.departmentId ? await db.department.findUnique({ where: { id: user.departmentId }, select: { name: true } }) : null;
  const groups: NavGroup[] = GROUPS
    .map((g) => ({ label: g.label, items: g.items.filter((i) => NAV_ACCESS[i.key].includes(user.role)) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[70] focus:bg-surface focus:p-3">Skip to content</a>
      <Sidebar groups={groups} emblem={<EmblemSlot tone="light" className="h-9 w-9 shrink-0" />} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header user={user} departmentName={dept?.name} />
        <main id="main" className="mx-auto w-full max-w-[76rem] flex-1 px-4 py-6 sm:px-8">{children}</main>
        <footer className="no-print px-6 py-5 text-xs text-muted-foreground">
          <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-2 sm:px-2">
            <p>© Parliament of Kenya · Parliamentary Service Commission</p>
            <p>Personal data is processed under the Data Protection Act, 2019. Authorised use only.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
