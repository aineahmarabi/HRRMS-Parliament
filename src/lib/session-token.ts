// Edge-safe (jose only): used by middleware AND server code.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "parl_session";
export const ABSOLUTE_MS = Number(process.env.SESSION_ABSOLUTE_HOURS ?? 8) * 3_600_000;
export const IDLE_MS = Number(process.env.SESSION_IDLE_MINUTES ?? 30) * 60_000;
/** Re-issue the cookie with a fresh activity stamp at most this often. */
export const TOUCH_MS = 60_000;

export type SessionPayload = {
  sub: string; // user id
  mcp: boolean; // must change password
  sv: number; // user.sessionVersion at issue time
  la: number; // last activity (ms epoch)
  st: number; // session start (ms epoch)
};

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return new TextEncoder().encode(secret);
}

export async function signSession(p: SessionPayload): Promise<string> {
  return new SignJWT({ mcp: p.mcp, sv: p.sv, la: p.la, st: p.st })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor((p.st + ABSOLUTE_MS) / 1000))
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.la !== "number" || typeof payload.sv !== "number" || typeof payload.st !== "number") return null;
    if (Date.now() - payload.la > IDLE_MS) return null;
    return { sub: payload.sub, mcp: Boolean(payload.mcp), sv: payload.sv, la: payload.la, st: payload.st };
  } catch {
    return null;
  }
}

export const cookieOptions = (maxAgeMs = ABSOLUTE_MS) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: Math.floor(maxAgeMs / 1000),
});
