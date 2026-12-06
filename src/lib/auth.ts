import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  ABSOLUTE_MS, SESSION_COOKIE, cookieOptions, signSession, verifySession,
} from "@/lib/session-token";
import { ForbiddenError, assertRole, type SessionUser } from "@/lib/permissions";
import type { Role } from "@prisma/client";

/** The signed-in user, re-read from the DB each request so deactivation / role changes apply at once. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const u = await db.user.findUnique({ where: { id: session.sub } });
  // Revocation: inactive, locked, or token issued before the last sessionVersion bump.
  if (!u || !u.active || u.sessionVersion !== session.sv) return null;
  if (u.lockedUntil && u.lockedUntil > new Date()) return null;
  return {
    id: u.id, name: u.name, email: u.email, role: u.role,
    departmentId: u.departmentId, mustChangePassword: u.mustChangePassword,
  };
});

/** For pages / layouts: redirects to login if unauthenticated, to /change-password if forced. */
export async function requireUser(opts: { allowMustChange?: boolean } = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !opts.allowMustChange) redirect("/change-password");
  return user;
}

/** For pages: unauthorised roles get a 404 (do not reveal the route exists). */
export async function requireRolePage(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) notFound();
  return user;
}

/** For server actions / route handlers: throws ForbiddenError. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) throw new ForbiddenError("Not authenticated.");
  assertRole(user, ...roles);
  return user;
}

export async function startSession(userId: string, mustChange: boolean, sessionVersion: number) {
  const now = Date.now();
  const token = await signSession({ sub: userId, mcp: mustChange, sv: sessionVersion, la: now, st: now });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions());
}

export async function reissueSession(userId: string, mustChange: boolean, sessionVersion: number, startedAt: number) {
  const token = await signSession({ sub: userId, mcp: mustChange, sv: sessionVersion, la: Date.now(), st: startedAt });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(Math.max(1000, startedAt + ABSOLUTE_MS - Date.now())));
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentSessionStart(): Promise<number> {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return s?.st ?? Date.now();
}

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  // Forwarding headers are client-controlled unless a trusted proxy overwrites them. Vercel does; for any other
  // host put the app behind a reverse proxy that sets x-forwarded-for and set TRUST_PROXY=1. Otherwise: unknown.
  if (!process.env.VERCEL && process.env.TRUST_PROXY !== "1") return null;
  return h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
}
