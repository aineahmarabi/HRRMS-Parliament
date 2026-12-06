import Link from "next/link";
import { cn } from "@/lib/utils";
export function AdminTabs({ active }: { active: "users" | "audit" | "settings" }) {
  const tabs = [["users", "Users"], ["audit", "Audit log"], ["settings", "Settings"]] as const;
  return (
    <nav aria-label="Administration" className="mb-6 flex gap-1 border-b border-border">
      {tabs.map(([k, l]) => <Link key={k} href={`/admin/${k}`} aria-current={active === k ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", active === k ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-primary")}>{l}</Link>)}
    </nav>
  );
}
