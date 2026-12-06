import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { HelpMenu } from "@/components/layout/HelpMenu";
import { MobileMenuButton, UserMenu } from "@/components/layout/UserMenu";
import { ROLE_LABEL } from "@/lib/constants";
import type { SessionUser } from "@/lib/permissions";

/** Light top bar: search in the centre, help and account on the right. */
export function Header({ user, departmentName }: { user: SessionUser; departmentName?: string | null }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="grid h-14 grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6">
        <MobileMenuButton />
        <div className="col-start-2 flex justify-center"><GlobalSearch /></div>
        <div className="col-start-3 flex items-center gap-1">
          <HelpMenu />
          <UserMenu name={user.name} email={user.email} role={ROLE_LABEL[user.role]} department={departmentName} />
        </div>
      </div>
    </header>
  );
}
