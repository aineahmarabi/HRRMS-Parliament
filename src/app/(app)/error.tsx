"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { ErrorPanel } from "@/components/layout/ErrorPanel";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <ErrorPanel code="500" title="Something went wrong" message="The request could not be completed. Your data has not been changed. Please try again, and contact the system administrator if the problem continues."
      actions={<><button type="button" onClick={reset} className="btn-primary"><RotateCcw className="h-4 w-4" aria-hidden /> Try again</button><Link href="/" className="btn-secondary">Dashboard</Link></>}>
      {error.digest && <p className="mt-4 rounded bg-muted px-3 py-1 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>}
    </ErrorPanel>
  );
}
