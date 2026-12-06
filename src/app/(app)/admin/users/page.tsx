import { PageHeader } from "@/components/layout/Breadcrumbs";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { UserForm, UserRowActions } from "@/components/admin/Forms";
import { Pill } from "@/components/ui/Badge";
import { Section } from "@/components/ui/Section";
import { requireRolePage } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/constants";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requireRolePage("SYSTEM_ADMIN");
  const [users, depts] = await Promise.all([
    db.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }], include: { department: { select: { name: true } } } }),
    db.department.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageHeader title="Administration" crumbs={[{ label: "Dashboard", href: "/" }, { label: "Administration" }, { label: "Users" }]} />
      <AdminTabs active="users" />
      <Section title="Create a user"><UserForm depts={depts} /><p className="mt-3 text-xs text-muted-foreground">A temporary password is generated and shown once. The user must change it at first sign-in.</p></Section>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr>{["Name", "Email", "Role", "Department", "Last sign-in", "Status", ""].map((h) => <th key={h} className="px-4 py-2 text-left">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-2 font-medium">{u.name}</td><td className="px-4 py-2">{u.email}</td><td className="px-4 py-2">{ROLE_LABEL[u.role]}</td>
              <td className="px-4 py-2">{u.department?.name ?? "—"}</td>
              <td className="px-4 py-2 text-xs">{u.lastLoginAt ? u.lastLoginAt.toLocaleString("en-GB") : "Never"}</td>
              <td className="px-4 py-2">{u.active ? <Pill tone="ok">Active</Pill> : <Pill>Inactive</Pill>}{u.mustChangePassword && <span className="ml-1"><Pill tone="warn">Temp password</Pill></span>}</td>
              <td className="px-4 py-2"><UserRowActions id={u.id} active={u.active} self={u.id === me.id} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}
