"use client";

import Link from "next/link";
import { useState } from "react";
import { COUNTIES, GENDER_LABEL, LEVEL_LABEL } from "@/lib/constants";
import type { ActionState } from "@/server/actions/trainees";
import { ActionForm } from "./ActionForm";
import { CheckField, FormSection, SelectField, TextAreaField, TextField } from "./Fields";
import { PlacementFields, type CohortOpt, type DeptOpt, type SupOpt } from "./PlacementFields";
import { SubmitButton } from "@/components/ui/SubmitButton";

type D = Record<string, unknown>;

export function TraineeForm({ action, defaults = {}, mode, depts, cohorts, supervisors, cancelHref }: {
  action: (p: ActionState, fd: FormData) => Promise<ActionState>;
  defaults?: D; mode: "create" | "edit"; depts: DeptOpt[]; cohorts: CohortOpt[]; supervisors: SupOpt[]; cancelHref: string;
}) {
  const s = (k: string) => (defaults[k] as string | number | null | undefined) ?? "";
  const [dupe, setDupe] = useState<{ id: string; name: string } | null>(null);

  async function checkId(v: string) {
    if (mode !== "create" || v.trim().length < 6) return setDupe(null);
    const r = await fetch(`/api/trainees/check-id?no=${encodeURIComponent(v.trim())}`);
    const j = (await r.json()) as { exists: boolean; id?: string; name?: string };
    setDupe(j.exists && j.id ? { id: j.id, name: j.name ?? "" } : null);
  }

  return (
    <ActionForm action={action} className="gap-6">
      {({ state }) => (
        <>
          {(dupe || state?.existingId) && (
            <div role="alert" className="rounded border border-warning/50 bg-warning-soft px-4 py-3 text-sm">
              <strong>Possible duplicate.</strong> An existing record uses this ID number{dupe?.name ? ` (${dupe.name})` : ""}.{" "}
              <Link className="font-medium text-primary underline" href={`/trainees/${dupe?.id ?? state?.existingId}`}>Open the existing record</Link>{" "}
              to add a new placement instead of creating a duplicate.
            </div>
          )}

          <FormSection title="1. Personal details">
            <TextField name="firstName" label="First name" required defaultValue={s("firstName")} />
            <TextField name="middleName" label="Middle name" defaultValue={s("middleName")} />
            <TextField name="lastName" label="Last name" required defaultValue={s("lastName")} />
            <TextField name="nationalIdNo" label="National ID / passport no." required defaultValue={s("nationalIdNo")} onBlur={checkId} />
            <SelectField name="gender" label="Gender" required defaultValue={String(s("gender"))}
              options={Object.entries(GENDER_LABEL).map(([value, label]) => ({ value, label }))} />
            <TextField name="dateOfBirth" type="date" label="Date of birth" required defaultValue={s("dateOfBirth")} />
            <TextField name="phone" type="tel" label="Phone" required defaultValue={s("phone")} />
            <TextField name="email" type="email" label="Email" defaultValue={s("email")} />
            <SelectField name="county" label="County of residence" required defaultValue={String(s("county"))} options={COUNTIES} />
            <TextField name="subCounty" label="Sub-county" defaultValue={s("subCounty")} />
            <TextField name="postalAddress" label="Postal address" defaultValue={s("postalAddress")} />
            <CheckField name="personWithDisability" label="Person with disability" defaultChecked={Boolean(defaults.personWithDisability)} />
            <TextAreaField name="disabilityDetails" label="Disability details" rows={2} defaultValue={String(s("disabilityDetails"))} className="sm:col-span-2 lg:col-span-3" />
          </FormSection>

          <FormSection title="2. Next of kin / emergency contact">
            <TextField name="kinName" label="Full name" required defaultValue={s("kinName")} />
            <TextField name="kinRelationship" label="Relationship" required defaultValue={s("kinRelationship")} />
            <TextField name="kinPhone" type="tel" label="Phone" required defaultValue={s("kinPhone")} />
          </FormSection>

          <FormSection title="3. Academic details">
            <TextField name="institution" label="Institution" required defaultValue={s("institution")} />
            <TextField name="course" label="Course / programme" required defaultValue={s("course")} />
            <SelectField name="level" label="Level" required defaultValue={String(s("level"))}
              options={Object.entries(LEVEL_LABEL).map(([value, label]) => ({ value, label }))} />
            <TextField name="yearOfStudy" type="number" label="Year of study" defaultValue={s("yearOfStudy")} />
            <TextField name="admissionNo" label="Admission / registration no." defaultValue={s("admissionNo")} />
            <TextField name="graduationYear" type="number" label="Graduation year (interns)" defaultValue={s("graduationYear")} />
          </FormSection>

          <FormSection title="4. Compliance">
            <TextField name="kraPin" label="KRA PIN (interns)" defaultValue={s("kraPin")} />
            <TextField name="insurancePolicyNo" label="Insurance / NITA policy no. (attachees)" defaultValue={s("insurancePolicyNo")} />
            <TextField name="insuranceExpiry" type="date" label="Insurance expiry" defaultValue={s("insuranceExpiry")} />
            <CheckField name="ndaSigned" label="NDA / code of conduct signed" defaultChecked={Boolean(defaults.ndaSigned)} />
            <TextField name="ndaSignedAt" type="date" label="Date signed" defaultValue={s("ndaSignedAt")} />
          </FormSection>

          {mode === "create" && (
            <FormSection title="5. Placement">
              <PlacementFields depts={depts} cohorts={cohorts} supervisors={supervisors} />
            </FormSection>
          )}

          <div className="flex gap-3">
            <SubmitButton pendingText="Saving…">{mode === "create" ? "Register trainee" : "Save changes"}</SubmitButton>
            <Link href={cancelHref} className="btn-secondary">Cancel</Link>
          </div>
        </>
      )}
    </ActionForm>
  );
}
