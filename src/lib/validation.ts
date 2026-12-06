import { z } from "zod";
import { isCommonPassword } from "@/lib/common-passwords";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128)
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[0-9]/, "Include a number.")
  .refine((v) => !isCommonPassword(v), "That password is too common. Choose something harder to guess.");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords do not match." })
  .refine((v) => v.next !== v.current, { path: ["next"], message: "Choose a different password." });

/** Mirrors the DB CHECK constraints (raw SQL migration). */
export const score = z.number().int().min(1).max(5);
export const userSchema = z
  .object({
    name: z.string().trim().min(2),
    email: z.string().trim().toLowerCase().email(),
    role: z.enum(["SYSTEM_ADMIN", "HR_OFFICER", "DEPARTMENT_HEAD"]),
    departmentId: z.string().nullish(),
  })
  .refine((u) => u.role !== "DEPARTMENT_HEAD" || !!u.departmentId, {
    path: ["departmentId"],
    message: "A department head must be assigned a department.",
  });
