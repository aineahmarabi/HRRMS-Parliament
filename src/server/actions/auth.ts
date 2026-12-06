"use server";

import bcrypt from "bcryptjs";
import { hashPassword, needsRehash, BCRYPT_COST } from "@/lib/password";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import {
  clientIp, currentSessionStart, endSession, getCurrentUser, reissueSession, startSession,
} from "@/lib/auth";
import { changePasswordSchema, loginSchema } from "@/lib/validation";
import { rateLimited } from "@/lib/rate-limit";
import { verifyPow } from "@/lib/pow";
import { safeNext } from "@/lib/safe-next";

export type FormState = { error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

const MAX_FAILS = 5;
const BASE_LOCK_MS = 15 * 60_000;
const MAX_LOCK_MS = 24 * 3_600_000;
/** 15 min, then 1 h, 4 h, 16 h, 24 h for each consecutive lockout. */
const lockMs = (count: number) => Math.min(BASE_LOCK_MS * 4 ** count, MAX_LOCK_MS);
// Used to equalise timing when the account does not exist.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser", BCRYPT_COST);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const GENERIC = { error: "The email or password is incorrect." };
/** Only record the typed email if it really is one, so a mistyped password never lands in the log. */
const loggableEmail = (e: unknown) => (typeof e === "string" && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e.toLowerCase() : "(not an email address)");

/**
 * Every refusal (bad password, lock, rate limit, failed bot check) returns the SAME message after a similar delay,
 * so nothing on screen reveals limits, locks, attempt counts or whether an account exists.
 */
export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const ip = await clientIp();
  const refuse = async (extraDelay = 0): Promise<FormState> => { await bcrypt.compare("x", DUMMY_HASH); await sleep(350 + Math.random() * 450 + extraDelay); return GENERIC; };

  // 1. Bots: a hidden field humans never fill, and a proof-of-work solved by real browsers in about a second.
  if (String(formData.get("website") ?? "") !== "") return refuse(1500);
  if (!(await verifyPow(formData.get("pow_token"), formData.get("pow_nonce")))) return refuse();

  // 2. Throttles (silent). Per IP uses the audit table so it holds across serverless instances.
  if (rateLimited(`login:${ip ?? "unknown"}`, 40, 15 * 60_000)) return refuse(1000);
  if (ip) {
    const recent = await db.auditLog.count({ where: { action: "LOGIN_FAILED", ip, createdAt: { gte: new Date(Date.now() - 15 * 60_000) } } });
    if (recent >= 20) return refuse(1000);
  }

  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return refuse();
  const { email, password } = parsed.data;
  if (rateLimited(`login-email:${email}`, MAX_FAILS, 15 * 60_000)) return refuse();

  const user = await db.user.findUnique({ where: { email } });
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    await audit({ userId: user.id, action: "LOGIN_BLOCKED", entity: "User", entityId: user.id });
    return refuse();
  }

  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.active || !ok) {
    if (user) {
      const fails = user.failedLogins + 1;
      const lock = fails >= MAX_FAILS;
      await db.user.update({
        where: { id: user.id },
        data: lock
          ? { failedLogins: 0, lockCount: { increment: 1 }, lockedUntil: new Date(Date.now() + lockMs(user.lockCount)) }
          : { failedLogins: fails },
      });
    }
    await audit({ userId: user?.id, action: "LOGIN_FAILED", entity: "User", entityId: user?.id, summary: { email: loggableEmail(formData.get("email")) } });
    return refuse(Math.min(((user?.failedLogins ?? 0) + 1) * 400, 2000)); // each failure slows the next answer
  }

  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockCount: 0, lockedUntil: null, lastLoginAt: new Date(), ...(needsRehash(user.passwordHash) ? { passwordHash: await hashPassword(password) } : {}) } });
  await startSession(user.id, user.mustChangePassword, user.sessionVersion);
  await audit({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id });

  const next = String(formData.get("next") ?? "");
  redirect(user.mustChangePassword ? "/change-password" : safeNext(next));
}

export async function logoutAction() {
  const user = await getCurrentUser();
  if (user) await audit({ userId: user.id, action: "LOGOUT", entity: "User", entityId: user.id });
  await endSession();
  redirect("/login");
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"), next: formData.get("next"), confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await bcrypt.compare(parsed.data.current, row.passwordHash))) {
    return { fieldErrors: { current: ["Current password is incorrect."] } };
  }

  // Bumping sessionVersion signs out every OTHER session of this user; this one is re-issued below.
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.next),
      mustChangePassword: false,
      passwordChangedAt: new Date(),
      sessionVersion: { increment: 1 },
    },
  });
  await audit({ userId: user.id, action: "PASSWORD_CHANGE", entity: "User", entityId: user.id });
  await reissueSession(user.id, false, updated.sessionVersion, await currentSessionStart());
  redirect("/");
}
