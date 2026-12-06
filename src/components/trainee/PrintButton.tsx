"use client";
import { Printer } from "lucide-react";
export function PrintButton({ label = "Print / save as PDF" }: { label?: string }) {
  return <button type="button" onClick={() => window.print()} className="btn-primary no-print"><Printer className="h-4 w-4" aria-hidden /> {label}</button>;
}
