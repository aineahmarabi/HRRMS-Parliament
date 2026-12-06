"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { useFieldErrors } from "./ActionForm";
import { Select } from "@/components/ui/Select";

type Common = { name: string; label: string; hint?: string; required?: boolean; className?: string };

function Wrap({ id, name, label, hint, required, className, children }: Common & { id: string; children: React.ReactNode }) {
  const err = useFieldErrors()?.[name];
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}{required && <span className="text-accent" aria-hidden> *</span>}
      </label>
      {children}
      {hint && !err && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {err && <p id={`${id}-err`} role="alert" className="mt-1 text-xs font-medium text-danger">{err[0]}</p>}
    </div>
  );
}
const aria = (id: string, has: boolean) => ({ "aria-invalid": has || undefined, "aria-describedby": has ? `${id}-err` : undefined });

export function TextField({ type = "text", defaultValue, onBlur, ...c }: Common & { type?: string; defaultValue?: string | number | null; onBlur?: (v: string) => void }) {
  const id = useId(); const has = !!useFieldErrors()?.[c.name];
  return (
    <Wrap id={id} {...c}>
      <input id={id} name={c.name} type={type} defaultValue={defaultValue ?? ""} required={c.required}
        onBlur={onBlur ? (e) => onBlur(e.target.value) : undefined}
        className={cn("field", has && "border-danger")} {...aria(id, has)} />
    </Wrap>
  );
}

export function SelectField({ options, defaultValue, placeholder = "Select…", onValueChange, ...c }: Common & {
  options: readonly (string | { value: string; label: string })[]; defaultValue?: string | null; placeholder?: string | null;
  onValueChange?: (v: string) => void;
}) {
  const id = useId(); const has = !!useFieldErrors()?.[c.name];
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <Wrap id={id} {...c}>
      <Select id={id} name={c.name} invalid={has} defaultValue={defaultValue ?? ""} onValueChange={onValueChange}
        placeholder={placeholder ?? undefined}
        options={placeholder === null ? opts : [{ value: "", label: placeholder }, ...opts]}
        aria-describedby={has ? `${id}-err` : undefined} />
    </Wrap>
  );
}

export function TextAreaField({ defaultValue, rows = 4, ...c }: Common & { defaultValue?: string | null; rows?: number }) {
  const id = useId(); const has = !!useFieldErrors()?.[c.name];
  return (
    <Wrap id={id} {...c}>
      <textarea id={id} name={c.name} rows={rows} defaultValue={defaultValue ?? ""} required={c.required} className={cn("field", has && "border-danger")} {...aria(id, has)} />
    </Wrap>
  );
}

export function CheckField({ name, label, defaultChecked, className }: { name: string; label: string; defaultChecked?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex items-center gap-2 pt-6", className)}>
      <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} className="h-4 w-4 rounded border-border accent-primary" />
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
    </div>
  );
}

export function FormSection({ title, children, cols = 3 }: { title: string; children: React.ReactNode; cols?: 2 | 3 }) {
  return (
    <fieldset className="card p-6">
      <legend className="float-left mb-4 w-full border-b border-border pb-3 text-sm font-semibold text-foreground">{title}</legend>
      <div className={cn("clear-both grid gap-4 sm:grid-cols-2", cols === 3 && "lg:grid-cols-3")}>{children}</div>
    </fieldset>
  );
}
