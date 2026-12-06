"use client";

import { useState } from "react";
import { ActionForm } from "@/components/forms/ActionForm";
import { CheckField, SelectField, TextAreaField, TextField } from "@/components/forms/Fields";
import { PlacementFields, type CohortOpt, type DeptOpt, type SupOpt } from "@/components/forms/PlacementFields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  addNoteAction, addPlacementAction, archiveTraineeAction, assignSupervisorAction,
  extendPlacementAction, recordExitAction, transferPlacementAction,
} from "@/server/actions/trainees";

function Panel({ label, children, tone = "secondary" }: { label: string; children: React.ReactNode; tone?: "secondary" | "danger" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="inline-block align-top">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className={tone === "danger" ? "btn border border-accent/40 text-accent hover:bg-accent-soft" : "btn-secondary"}>{label}</button>
      {open && <div className="card mt-2 w-full min-w-80 max-w-md p-4 shadow-md sm:absolute sm:z-20">{children}</div>}
    </div>
  );
}

export function PlacementActionBar({ placementId, traineeId, depts, live }: { placementId: string; traineeId: string; depts: DeptOpt[]; live: boolean }) {
  return (
    <div className="relative flex flex-wrap gap-2">
      {live && <>
        <Panel label="Transfer department">
          <ActionForm action={transferPlacementAction.bind(null, placementId)}>
            <SelectField name="departmentId" label="New department" required options={depts.map((d) => ({ value: d.id, label: d.name }))} />
            <TextField name="effectiveDate" type="date" label="Effective date" required />
            <TextAreaField name="reason" label="Reason" rows={2} required />
            <SubmitButton>Transfer</SubmitButton>
          </ActionForm>
        </Panel>
        <Panel label="Extend placement">
          <ActionForm action={extendPlacementAction.bind(null, placementId)}>
            <TextField name="endDate" type="date" label="New end date" required />
            <TextAreaField name="reason" label="Reason" rows={2} required />
            <SubmitButton>Extend</SubmitButton>
          </ActionForm>
        </Panel>
      </>}
      <Panel label="Record exit / completion">
        <ActionForm action={recordExitAction.bind(null, placementId)}>
          <SelectField name="status" label="Outcome" required options={[{ value: "COMPLETED", label: "Completed" }, { value: "WITHDRAWN", label: "Withdrawn" }, { value: "TERMINATED", label: "Terminated" }]} />
          <TextField name="exitDate" type="date" label="Exit date" required />
          <TextAreaField name="reason" label="Reason / remarks" rows={2} required />
          <SubmitButton>Record</SubmitButton>
        </ActionForm>
      </Panel>
    </div>
  );
}

export function NewPlacementPanel({ traineeId, depts, cohorts, supervisors }: { traineeId: string; depts: DeptOpt[]; cohorts: CohortOpt[]; supervisors: SupOpt[] }) {
  return (
    <Panel label="Add new placement">
      <ActionForm action={addPlacementAction.bind(null, traineeId)}>
        <p className="text-xs text-muted-foreground">For a returning person (e.g. attachee who returns as an intern). A new reference number is issued.</p>
        <PlacementFields depts={depts} cohorts={cohorts} supervisors={supervisors} />
        <SubmitButton>Create placement</SubmitButton>
      </ActionForm>
    </Panel>
  );
}

export function ArchiveButton({ traineeId, restore }: { traineeId: string; restore?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  if (!confirm) return <button type="button" className="btn border border-accent/40 text-accent hover:bg-accent-soft" onClick={() => setConfirm(true)}>{restore ? "Restore record" : "Archive record"}</button>;
  return (
    <form action={archiveTraineeAction.bind(null, traineeId, !!restore)} className="flex items-center gap-2 rounded border border-accent/40 bg-accent-soft px-3 py-1.5 text-sm">
      <span>{restore ? "Restore this record?" : "Archive this record? It is hidden from all lists."}</span>
      <SubmitButton variant="danger">Confirm</SubmitButton>
      <button type="button" className="btn-secondary" onClick={() => setConfirm(false)}>Cancel</button>
    </form>
  );
}

export function SupervisorForm({ placementId, supervisors, current, currentName }: { placementId: string; supervisors: SupOpt[]; current?: string | null; currentName?: string | null }) {
  return (
    <ActionForm action={assignSupervisorAction.bind(null, placementId)} className="grid max-w-xl gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <SelectField name="supervisorUserId" label="Supervisor (user)" defaultValue={current ?? ""} placeholder="— None —" options={supervisors.map((s) => ({ value: s.id, label: s.name }))} />
      <TextField name="supervisorName" label="or external name" defaultValue={currentName} />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  );
}

export function NoteForm({ traineeId }: { traineeId: string }) {
  return (
    <ActionForm action={addNoteAction.bind(null, traineeId)}>
      <TextAreaField name="body" label="Add a note or incident" rows={3} required />
      <SubmitButton>Add note</SubmitButton>
    </ActionForm>
  );
}

export { CheckField };
