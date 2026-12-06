"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/Select";
import { DOC_LABEL, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { confirmUploadAction, requestUploadAction } from "@/server/actions/documents";

type Kind = "document" | "photo";

/** browser → storage (R2 / S3 / local) via a short-lived URL issued only after the server authorises the user. */
function putWithProgress(url: string, headers: Record<string, string>, file: File, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.status === 403 ? "The upload link expired. Please try again." : "The file could not be uploaded.")));
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection and try again."));
    xhr.send(file);
  });
}

function useUploader(traineeId: string, kind: Kind) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function upload(file: File | undefined, docType?: string) {
    setError(""); setDone("");
    if (!file) return setError("Choose a file.");
    if (file.size > MAX_UPLOAD_BYTES) return setError("File exceeds the 10 MB limit.");
    if (kind === "document" && !docType) return setError("Select a document type.");
    setProgress(0);
    try {
      const t = await requestUploadAction({ traineeId, kind, docType: docType as never, filename: file.name, mime: file.type, size: file.size });
      if (!t.ok) throw new Error(t.error);
      await putWithProgress(t.url, t.headers, file, setProgress);
      const c = await confirmUploadAction({ traineeId, kind, docType: docType as never, key: t.key, filename: file.name });
      if (!c.ok) throw new Error(c.error);
      setDone(kind === "photo" ? "Photo updated." : "Document uploaded.");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setProgress(null); }
  }
  return { upload, progress, error, done };
}

function Status({ progress, error, done }: { progress: number | null; error: string; done: string }) {
  return (
    <div aria-live="polite" className="min-h-5 text-sm">
      {progress !== null && <div className="flex items-center gap-3"><div className="h-2 w-48 rounded bg-muted"><div className="h-2 rounded bg-primary transition-all" style={{ width: `${progress}%` }} /></div><span className="tabular-nums">{progress}%</span></div>}
      {error && <p role="alert" className="font-medium text-danger">{error}</p>}
      {done && <p role="status" className="font-medium text-primary">{done}</p>}
    </div>
  );
}

const FILE_CLS = "field file:mr-3 file:rounded file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-primary";

export function UploadForm({ traineeId }: { traineeId: string }) {
  const { upload, progress, error, done } = useUploader(traineeId, "document");
  const [type, setType] = useState("");
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <div><label htmlFor="doc-type" className="mb-1 block text-sm font-medium">Document type <span className="text-accent" aria-hidden>*</span></label>
          <Select id="doc-type" value={type} onValueChange={setType} options={[{ value: "", label: "Select…" }, ...Object.entries(DOC_LABEL).map(([value, label]) => ({ value, label }))]} /></div>
        <div><label htmlFor="doc-file" className="mb-1 block text-sm font-medium">File (PDF, JPG, PNG, DOCX · max 10 MB)</label>
          <input id="doc-file" ref={file} type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" className={FILE_CLS} /></div>
        <button type="button" className="btn-primary" disabled={progress !== null}
          onClick={async () => { await upload(file.current?.files?.[0], type); if (file.current) file.current.value = ""; }}>{progress !== null ? "Uploading…" : "Upload"}</button>
      </div>
      <Status progress={progress} error={error} done={done} />
    </div>
  );
}

export function PhotoForm({ traineeId }: { traineeId: string }) {
  const { upload, progress, error, done } = useUploader(traineeId, "photo");
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <div><label htmlFor="photo-file" className="mb-1 block text-sm font-medium">Passport photo (JPG/PNG)</label>
          <input id="photo-file" ref={file} type="file" accept=".jpg,.jpeg,.png" className={FILE_CLS} /></div>
        <button type="button" className="btn-primary" disabled={progress !== null}
          onClick={async () => { await upload(file.current?.files?.[0]); if (file.current) file.current.value = ""; }}>{progress !== null ? "Uploading…" : "Update photo"}</button>
      </div>
      <Status progress={progress} error={error} done={done} />
    </div>
  );
}
