import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 12345678 -> 12****78 */
export function maskNationalId(id: string): string {
  if (id.length <= 4) return "*".repeat(id.length);
  return `${id.slice(0, 2)}${"*".repeat(id.length - 4)}${id.slice(-2)}`;
}

/** jane.doe@example.go.ke -> ja***@example.go.ke. Used wherever an email is shown but need not be readable in full. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  return `${email.slice(0, Math.min(2, at))}***${email.slice(at)}`;
}
