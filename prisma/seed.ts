/**
 * Minimal bootstrap. Creates the first staff accounts and the organisation setting. NO sample data:
 * departments, cohorts and trainees are entered by HR. Passwords are temporary: each user must change
 * theirs on first sign-in. Safe to re-run.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { randomInt } from "node:crypto";

const db = new PrismaClient();
/** No shared default password: each run generates a random one-time password (or uses SEED_PASSWORD). */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const randomPassword = () => Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("") + "#7";

async function main() {
  // Starter accounts come from the environment so no email address lives in the code or the repository.
  // ADMIN_EMAIL is required; HR_EMAIL is optional. Existing accounts are never touched.
  const users = [
    ...(process.env.ADMIN_EMAIL ? [{ name: "System Administrator", email: process.env.ADMIN_EMAIL.trim().toLowerCase(), role: "SYSTEM_ADMIN" as const }] : []),
    ...(process.env.HR_EMAIL ? [{ name: "HR Officer", email: process.env.HR_EMAIL.trim().toLowerCase(), role: "HR_OFFICER" as const }] : []),
  ];
  if (users.length === 0) console.log("Set ADMIN_EMAIL (and optionally HR_EMAIL) in the environment to create the first account.");
  const issued: [string, string][] = [];
  for (const u of users) {
    if (await db.user.findUnique({ where: { email: u.email }, select: { id: true } })) continue; // never touch existing accounts
    const pw = process.env.SEED_PASSWORD || randomPassword();
    await db.user.create({ data: { ...u, passwordHash: await hashPassword(pw), mustChangePassword: true } });
    issued.push([u.email, pw]);
  }
  if (issued.length) { console.log("One-time passwords (shown once, must be changed at first sign-in):"); issued.forEach(([e, p]) => console.log(`  ${e}  ${p}`)); }
  await db.setting.upsert({ where: { key: "organisation" }, update: {}, create: { key: "organisation", value: { name: "Parliament of Kenya", refPrefix: "PARL" } } });
  console.log("Bootstrap complete.");
}

main().finally(() => db.$disconnect());
