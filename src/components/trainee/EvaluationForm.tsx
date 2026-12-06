"use client";

import { useState } from "react";
import Link from "next/link";
import { ActionForm } from "@/components/forms/ActionForm";
import { SelectField, TextAreaField, TextField } from "@/components/forms/Fields";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { EVAL_CRITERIA, PERIOD_LABEL, REC_LABEL } from "@/lib/constants";
import { createEvaluationAction } from "@/server/actions/attendance-eval";

const SCORES = [
  { value: "5", label: "5 – Outstanding" }, { value: "4", label: "4 – Very good" }, { value: "3", label: "3 – Satisfactory" },
  { value: "2", label: "2 – Needs improvement" }, { value: "1", label: "1 – Unsatisfactory" },
];

export function EvaluationForm({ placementId, cancelHref }: { placementId: string; cancelHref: string }) {
  const [period, setPeriod] = useState("");
  return (
    <ActionForm action={createEvaluationAction.bind(null, placementId)} className="card gap-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="period" label="Evaluation period" required onValueChange={setPeriod} options={Object.entries(PERIOD_LABEL).map(([value, label]) => ({ value, label }))} />
        {period === "MONTHLY" && <TextField name="periodMonth" type="month" label="Month evaluated" required />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EVAL_CRITERIA.map(([k, l]) => <SelectField key={k} name={k} label={l} required options={SCORES} />)}
      </div>
      <TextAreaField name="comments" label="Overall comments" required rows={5} />
      <SelectField name="recommendation" label="Recommendation" required options={Object.entries(REC_LABEL).map(([value, label]) => ({ value, label }))} />
      <div className="flex gap-3"><SubmitButton>Submit evaluation</SubmitButton><Link href={cancelHref} className="btn-secondary">Cancel</Link></div>
    </ActionForm>
  );
}
