"use client";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export function SubmitButton({ children, pendingText = "Saving…", className, variant = "primary" }: {
  children: React.ReactNode; pendingText?: string; className?: string; variant?: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      className={cn(variant === "primary" ? "btn-primary" : variant === "secondary" ? "btn-secondary" : "btn bg-accent text-accent-foreground hover:bg-accent/90", className)}>
      {pending ? pendingText : children}
    </button>
  );
}
