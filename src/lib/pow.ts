import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

/**
 * Proof-of-work for sign-in. The browser must find a nonce so that SHA-256(challenge:nonce) has `BITS` leading
 * zero bits. That costs a real browser about a second but makes mass automated guessing expensive: every single
 * attempt needs fresh CPU work, and the challenge is signed, short-lived and bound to this server.
 */
export const POW_BITS = 17;
const TTL_S = 180;
const key = () => new TextEncoder().encode(`pow:${process.env.SESSION_SECRET ?? ""}`);
const used = new Map<string, number>(); // best-effort single use per instance

export async function issueChallenge() {
  const c = randomBytes(16).toString("hex");
  const token = await new SignJWT({ c, b: POW_BITS }).setProtectedHeader({ alg: "HS256" }).setAudience("login-pow").setIssuedAt().setExpirationTime(`${TTL_S}s`).sign(key());
  return { token, bits: POW_BITS };
}

export function leadingZeroBits(buf: Buffer): number {
  let n = 0;
  for (const byte of buf) { if (byte === 0) { n += 8; continue; } n += Math.clz32(byte) - 24; break; }
  return n;
}

export async function verifyPow(token: unknown, nonce: unknown): Promise<boolean> {
  if (typeof token !== "string" || typeof nonce !== "string" || nonce.length === 0 || nonce.length > 24 || !/^\d+$/.test(nonce)) return false;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], audience: "login-pow" });
    const c = String(payload.c), b = Number(payload.b);
    if (!/^[0-9a-f]{32}$/.test(c) || b < POW_BITS) return false;
    const now = Date.now();
    for (const [k, t] of used) if (now - t > TTL_S * 1000) used.delete(k);
    if (used.has(c)) return false;
    if (leadingZeroBits(createHash("sha256").update(`${c}:${nonce}`).digest()) < b) return false;
    used.set(c, now);
    return true;
  } catch { return false; }
}
