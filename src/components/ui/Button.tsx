import Link from "next/link";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "plain" | "destructive";
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground shadow-[inset_0_-1px_0_rgba(0,0,0,0.25),0_1px_2px_rgba(0,0,0,0.12)] hover:bg-primary/90",
  secondary: "bg-surface text-foreground shadow-card hover:bg-muted",
  plain: "text-primary hover:bg-primary-soft",
  destructive: "bg-accent text-accent-foreground shadow-[inset_0_-1px_0_rgba(0,0,0,0.25),0_1px_2px_rgba(0,0,0,0.12)] hover:bg-accent/90",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" | "icon" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
    size === "sm" ? "px-2.5 py-1.5 text-[13px]" : size === "icon" ? "h-8 w-8 text-sm" : "px-3.5 py-2 text-sm",
    VARIANT[variant],
  );
}

type Common = { variant?: ButtonVariant; size?: "sm" | "md" | "icon"; className?: string; children: React.ReactNode };
export function Button({ variant, size, className, ...p }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={cn(buttonClass(variant, size), className)} />;
}
export function ButtonLink({ variant, size, className, href, ...p }: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return <Link href={href} {...p} className={cn(buttonClass(variant, size), className)} />;
}
