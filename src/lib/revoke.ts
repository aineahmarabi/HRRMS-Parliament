import "server-only";
import { db } from "@/lib/db";

/**
 * Invalidate every session of a user immediately (checked on each request in getCurrentUser).
 * Call on: admin password reset, deactivation, role / department change.
 */
export async function revokeUserSessions(userId: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { sessionVersion: { increment: 1 } } });
}
