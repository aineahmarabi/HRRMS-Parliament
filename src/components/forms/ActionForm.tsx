"use client";

import { createContext, useActionState, useContext, startTransition } from "react";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/server/actions/trainees";
import { FormAlert } from "@/components/ui/FormField";

const Ctx = createContext<Record<string, string[] | undefined> | undefined>(undefined);
export const useFieldErrors = () => useContext(Ctx);

/**
 * Wraps a server action. Submits via onSubmit (not form `action`) so React 19 does NOT reset the
 * inputs when validation fails: users never lose what they typed.
 */
export function ActionForm({
  action, children, className, hideAlert,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode | ((s: { pending: boolean; state: ActionState }) => React.ReactNode);
  className?: string; hideAlert?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  return (
    <Ctx.Provider value={state?.fieldErrors}>
      <form
        noValidate className={cn("flex flex-col gap-4", className)}
        onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)); }}
      >
        {!hideAlert && <FormAlert message={state?.error} />}
        {state?.ok && <div role="status" className="rounded border border-primary/30 bg-primary-soft px-3 py-2 text-sm text-primary">{state.ok}</div>}
        {typeof children === "function" ? children({ pending, state }) : children}
      </form>
    </Ctx.Provider>
  );
}
