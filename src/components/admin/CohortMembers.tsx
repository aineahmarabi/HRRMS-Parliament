"use client";
import { useState, useTransition } from "react";
import { setCohortAction } from "@/server/actions/trainees";

export function AddToCohort({ cohortId, candidates }: { cohortId: string; candidates: { id: string; label: string }[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const [done, setDone] = useState("");
  if (candidates.length === 0) return <p className="text-sm text-muted-foreground">No unassigned placements are available to add.</p>;
  return (
    <div>
      <label htmlFor="cohort-add" className="mb-1 block text-sm font-medium">Add placements to this cohort</label>
      <select id="cohort-add" multiple size={6} className="field" value={sel} onChange={(e) => setSel([...e.target.selectedOptions].map((o) => o.value))}>
        {candidates.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <p className="mt-1 text-xs text-muted-foreground">Hold Ctrl (⌘) to select several.</p>
      <button type="button" disabled={pending || sel.length === 0} className="btn-primary mt-2"
        onClick={() => start(async () => { await setCohortAction(cohortId, sel); setDone(`${sel.length} added.`); setSel([]); })}>Add selected</button>
      {done && <span role="status" className="ml-3 text-sm text-primary">{done}</span>}
    </div>
  );
}
