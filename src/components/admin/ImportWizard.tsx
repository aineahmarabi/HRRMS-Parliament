"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { commitImportAction, previewImportAction } from "@/server/actions/import";
import type { ImportRow } from "@/lib/import";

export function ImportWizard() {
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ created?: number; skipped?: number } | null>(null);
  const [pending, start] = useTransition();
  const valid = rows?.filter((r) => r.ok).length ?? 0;

  return (
    <div className="space-y-6">
      {!result && (
        <form className="card flex flex-wrap items-end gap-3 p-6" onSubmit={(e) => {
          e.preventDefault(); const fd = new FormData(e.currentTarget); setError(""); setRows(null);
          start(async () => { const r = await previewImportAction(fd); if (r.error) setError(r.error); else setRows(r.rows ?? null); });
        }}>
          <div className="min-w-64 flex-1"><label htmlFor="imp-file" className="mb-1 block text-sm font-medium">CSV or XLSX file</label>
            <input id="imp-file" name="file" type="file" accept=".csv,.xlsx" required className="field file:mr-3 file:rounded file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-primary" /></div>
          <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Preview"}</button>
          <a className="btn-secondary" href="/api/import/template">Download template</a>
        </form>
      )}
      {error && <div role="alert" className="rounded border border-danger/40 bg-accent-soft px-4 py-3 text-sm text-danger">{error}</div>}

      {rows && !result && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <p className="text-sm"><strong className="text-primary">{valid}</strong> valid · <strong className="text-accent">{rows.length - valid}</strong> with errors (will be skipped)</p>
            <button className="btn-primary" disabled={pending || valid === 0} onClick={() => start(async () => { const r = await commitImportAction(rows); if (r.error) setError(r.error); else setResult(r); })}>
              {pending ? "Importing…" : `Import ${valid} valid row${valid === 1 ? "" : "s"}`}
            </button>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-2 text-left">Row</th><th className="px-4 py-2 text-left">Name</th><th className="px-4 py-2 text-left">ID no.</th><th className="px-4 py-2 text-left">Result</th></tr></thead>
            <tbody className="divide-y divide-border">{rows.map((r) => (
              <tr key={r.row} className={r.ok ? "" : "bg-accent-soft/50"}>
                <td className="px-4 py-2">{r.row}</td><td className="px-4 py-2">{r.label}</td><td className="px-4 py-2 font-mono text-xs">{r.data.nationalIdNo}</td>
                <td className="px-4 py-2">{r.ok ? <span className="text-primary">Ready</span> : <ul className="list-disc pl-4 text-xs text-danger">{r.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {result && (
        <div role="status" className="card border-primary/40 bg-primary-soft p-6">
          <p className="text-lg font-semibold text-primary">Import complete</p>
          <p className="mt-1 text-sm">{result.created} trainee(s) registered{result.skipped ? `, ${result.skipped} row(s) skipped` : ""}.</p>
          <Link href="/trainees" className="btn-primary mt-4">Go to register</Link>
        </div>
      )}
    </div>
  );
}
