import type { Metadata } from "next";
import { EmblemSlot } from "@/components/EmblemSlot";
import { FlagRule } from "@/components/layout/FlagRule";
import { requireUser } from "@/lib/auth";
import { ChangePasswordForm } from "./change-form";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const user = await requireUser({ allowMustChange: true });
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-background">
      <FlagRule />
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <EmblemSlot tone="light" className="mb-4" />
        <div className="card w-full max-w-md p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-primary">
            {user.mustChangePassword ? "Set a new password" : "Change password"}
          </h1>
          {user.mustChangePassword && (
            <p className="mb-6 mt-2 text-sm text-muted-foreground">
              For security, you must replace your temporary password before using the system.
            </p>
          )}
          <div className="mt-4"><ChangePasswordForm /></div>
        </div>
      </div>
    </main>
  );
}
