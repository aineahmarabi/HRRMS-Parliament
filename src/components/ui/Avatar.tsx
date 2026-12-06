import { cn } from "@/lib/utils";

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const sz = { sm: "h-7 w-7 text-[11px]", md: "h-8 w-8 text-xs", lg: "h-12 w-12 text-base" }[size];
  return <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground", sz, className)}>{initialsOf(name)}</span>;
}
