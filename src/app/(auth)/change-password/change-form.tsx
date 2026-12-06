"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/server/actions/auth";
import { FormAlert, FormField } from "@/components/ui/FormField";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  const e = state?.fieldErrors;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormAlert message={state?.error} />
      <FormField id="current" label="Current password" error={e?.current}>
        <input id="current" name="current" type="password" autoComplete="current-password" required className="field" />
      </FormField>
      <FormField id="next" label="New password" error={e?.next} hint="At least 8 characters, with upper-case, lower-case and a number.">
        <input id="next" name="next" type="password" autoComplete="new-password" required className="field" />
      </FormField>
      <FormField id="confirm" label="Confirm new password" error={e?.confirm}>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="field" />
      </FormField>
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Saving…" : "Update password"}
      </button>
    </form>
  );
}
