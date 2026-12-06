"use client";

import { useState, useTransition } from "react";
import { Select } from "@/components/ui/Select";
import { ATT_LABEL } from "@/lib/constants";
import { saveAttendanceAction } from "@/server/actions/attendance-eval";

type Row = { placementId: string; name: string; refNo: string; status: string; remarks: string };

export function AttendanceGrid({ departmentId, date, rows }: { departmentId: string; date: string; rows: Row[] }) {
  const [data, setData] = useState(rows);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();
  const set = (i: number, patch: Partial<Row>) => setData((d) => d.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="text-sm text-muted-foreground">Default is “Present”; change only the exceptions, then save.</p>
        <button type="button" className="btn-secondary" onClick={() => setData((d) => d.map((r) => ({ ...r, status: "PRESENT" })))}>Mark all present</button>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">Trainee</th><th className="px-4 py-2 text-left">Status</th><th className="px-4 py-2 text-left">Remarks</th></tr></thead>
        <tbody className="divide-y divide-border">
          {data.map((r, i) => (
            <tr key={r.placementId}>
              <td className="px-4 py-2"><span className="font-medium">{r.name}</span><span className="ml-2 font-mono text-xs text-muted-foreground">{r.refNo}</span></td>
              <td className="px-4 py-2">
                <Select size="sm" aria-label={`Status for ${r.name}`} value={r.status} onValueChange={(v) => set(i, { status: v })}
                  options={Object.entries(ATT_LABEL).map(([value, label]) => ({ value, label }))} className="w-40" />
              </td>
              <td className="px-4 py-2"><input aria-label={`Remarks for ${r.name}`} value={r.remarks} maxLength={300} onChange={(e) => set(i, { remarks: e.target.value })} className="field py-1" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center gap-3 border-t border-border px-4 py-3">
        <button type="button" disabled={pending} className="btn-primary"
          onClick={() => start(async () => setMsg(await saveAttendanceAction(departmentId, date, data.map(({ placementId, status, remarks }) => ({ placementId, status, remarks })))))}>
          {pending ? "Saving…" : "Save attendance"}
        </button>
        {msg.ok && <span role="status" className="text-sm text-primary">{msg.ok}</span>}
        {msg.error && <span role="alert" className="text-sm text-danger">{msg.error}</span>}
      </div>
    </div>
  );
}
