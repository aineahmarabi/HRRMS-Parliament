"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ActionForm } from "@/components/forms/ActionForm";
import { SelectField, TextAreaField, TextField } from "@/components/forms/Fields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { COHORT_STATUS_LABEL, COHORT_TYPE_LABEL, DOC_LABEL, HOUSE_LABEL, ROLE_LABEL } from "@/lib/constants";
import {
  createUserAction, resetPasswordAction, saveCohortAction, saveDepartmentAction, saveSettingsAction,
  setUserActiveAction, toggleDepartmentAction, updateUserAction,
} from "@/server/actions/admin";

type Rec = Record<string, unknown>;

export function DepartmentForm({ id, defaults = {} }: { id?: string; defaults?: Rec }) {
  return (
    <ActionForm action={saveDepartmentAction.bind(null, id ?? null)} className="grid items-start gap-4 sm:grid-cols-12">
      <TextField name="name" label="Department name" required className="sm:col-span-8" defaultValue={defaults.name as string | number | null | undefined} />
      <TextField name="code" label="Code" required className="sm:col-span-4 sm:max-w-56" defaultValue={defaults.code as string | number | null | undefined} hint="Short unique code, e.g. ICT" />
      <SelectField name="house" label="House" required className="sm:col-span-6" defaultValue={String(defaults.house ?? "")} options={Object.entries(HOUSE_LABEL).map(([value, label]) => ({ value, label }))} />
      <TextField name="directorate" label="Directorate (optional)" className="sm:col-span-6" defaultValue={defaults.directorate as string | number | null | undefined} />
      <div className="flex gap-3 sm:col-span-12"><SubmitButton>{id ? "Save changes" : "Create department"}</SubmitButton></div>
    </ActionForm>
  );
}

export function ToggleDepartment({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return <button type="button" disabled={pending} className="btn-secondary" onClick={() => start(() => toggleDepartmentAction(id))}>{active ? "Deactivate department" : "Reactivate department"}</button>;
}

export function CohortForm({ id, defaults = {} }: { id?: string; defaults?: Rec }) {
  return (
    <ActionForm action={saveCohortAction.bind(null, id ?? null)} className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
      <TextField name="name" label="Cohort name" required defaultValue={defaults.name as string | number | null | undefined} className="lg:col-span-2" />
      <SelectField name="type" label="Type" required defaultValue={String(defaults.type ?? "")} options={Object.entries(COHORT_TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
      <TextField name="startDate" type="date" label="Start date" required defaultValue={defaults.startDate as string | number | null | undefined} />
      <TextField name="endDate" type="date" label="End date" required defaultValue={defaults.endDate as string | number | null | undefined} />
      <TextField name="capacity" type="number" label="Capacity" required defaultValue={defaults.capacity as string | number | null | undefined} />
      <SelectField name="status" label="Status" placeholder={null} defaultValue={String(defaults.status ?? "PLANNED")} options={Object.entries(COHORT_STATUS_LABEL).map(([value, label]) => ({ value, label }))} />
      <TextAreaField name="notes" label="Notes" rows={2} defaultValue={String(defaults.notes ?? "")} className="sm:col-span-2 lg:col-span-3" />
      <div className="flex gap-3 sm:col-span-2 lg:col-span-3"><SubmitButton>{id ? "Save changes" : "Create cohort"}</SubmitButton><Link href="/cohorts" className="btn-secondary">Cancel</Link></div>
    </ActionForm>
  );
}

export function UserForm({ id, defaults = {}, depts }: { id?: string; defaults?: Rec; depts: { id: string; name: string }[] }) {
  const [role, setRole] = useState(String(defaults.role ?? ""));
  return (
    <ActionForm action={id ? updateUserAction.bind(null, id) : createUserAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <TextField name="name" label="Full name" required defaultValue={defaults.name as string | number | null | undefined} />
      <TextField name="email" type="email" label="Official email" required defaultValue={defaults.email as string | number | null | undefined} />
      <SelectField name="role" label="Role" required defaultValue={role} onValueChange={setRole} options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))} />
      {role === "DEPARTMENT_HEAD" && <SelectField name="departmentId" label="Department" required defaultValue={String(defaults.departmentId ?? "")} options={depts.map((d) => ({ value: d.id, label: d.name }))} />}
      <SubmitButton>{id ? "Save" : "Create user"}</SubmitButton>
    </ActionForm>
  );
}

export function UserRowActions({ id, active, self }: { id: string; active: boolean; self: boolean }) {
  const [pwd, setPwd] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {pwd && <span role="status" className="rounded bg-gold-soft px-2 py-1 font-mono text-xs">Temp password: {pwd}</span>}
      <button type="button" disabled={pending} className="text-xs text-primary underline" onClick={() => start(async () => { const r = await resetPasswordAction(id); setPwd(r.password ?? null); })}>Reset password</button>
      {!self && <button type="button" disabled={pending} className="text-xs text-accent underline" onClick={() => start(() => setUserActiveAction(id, !active))}>{active ? "Deactivate" : "Reactivate"}</button>}
    </div>
  );
}

export function SettingsForm({ org, mandatory }: { org: { name: string; refPrefix: string }; mandatory: Record<"INTERN" | "ATTACHEE", string[]> }) {
  return (
    <ActionForm action={saveSettingsAction} className="gap-6">
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <TextField name="name" label="Organisation name" required defaultValue={org.name} />
        <TextField name="refPrefix" label="Reference-number prefix" required defaultValue={org.refPrefix} hint="Used in new reference numbers, e.g. PARL/INT/2027/0001. Existing numbers do not change." />
      </div>
      {(["INTERN", "ATTACHEE"] as const).map((t) => (
        <fieldset key={t} className="card p-6">
          <legend className="float-left mb-3 w-full text-lg font-semibold text-primary">Mandatory documents — {t === "INTERN" ? "Interns" : "Attachees"}</legend>
          <div className="clear-both grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(DOC_LABEL).filter(([k]) => k !== "OTHER").map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={`doc_${t}`} value={k} defaultChecked={mandatory[t].includes(k)} className="accent-primary" /> {l}</label>
            ))}
          </div>
        </fieldset>
      ))}
      <SubmitButton>Save settings</SubmitButton>
    </ActionForm>
  );
}
