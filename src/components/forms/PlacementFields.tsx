"use client";

import { HOUSE_LABEL } from "@/lib/constants";
import { SelectField, TextField } from "./Fields";

export type DeptOpt = { id: string; name: string; house: keyof typeof HOUSE_LABEL };
export type CohortOpt = { id: string; name: string };
export type SupOpt = { id: string; name: string; departmentName: string | null };

export function PlacementFields({ depts, cohorts, supervisors, defaults = {}, lockType }: {
  depts: DeptOpt[]; cohorts: CohortOpt[]; supervisors: SupOpt[]; lockType?: boolean;
  defaults?: Partial<Record<string, string | number | null>>;
}) {
  return (
    <>
      <SelectField name="type" label="Placement type" required defaultValue={String(defaults.type ?? "")}
        options={[{ value: "INTERN", label: "Intern" }, { value: "ATTACHEE", label: "Industrial attachee" }]} />
      <SelectField name="departmentId" label="Department" required defaultValue={String(defaults.departmentId ?? "")}
        options={depts.map((d) => ({ value: d.id, label: `${d.name} (${HOUSE_LABEL[d.house]})` }))} />
      <SelectField name="cohortId" label="Cohort" defaultValue={String(defaults.cohortId ?? "")} placeholder="— None —"
        options={cohorts.map((c) => ({ value: c.id, label: c.name }))} />
      <TextField name="startDate" type="date" label="Start date" required defaultValue={defaults.startDate} />
      <TextField name="endDate" type="date" label="End date" required defaultValue={defaults.endDate} />
      <TextField name="monthlyStipend" type="number" label="Monthly stipend (KES, interns)" defaultValue={defaults.monthlyStipend} />
      <SelectField name="supervisorUserId" label="Supervisor (system user)" defaultValue={String(defaults.supervisorUserId ?? "")} placeholder="— Not assigned —"
        options={supervisors.map((s) => ({ value: s.id, label: `${s.name}${s.departmentName ? ` · ${s.departmentName}` : ""}` }))} />
      <TextField name="supervisorName" label="Or supervisor name (external)" defaultValue={defaults.supervisorName} hint="Use if the supervisor has no system account." />
    </>
  );
}
