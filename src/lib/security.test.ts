import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { safeNext } from "./safe-next";
import { isCommonPassword } from "./common-passwords";
import { passwordSchema } from "./validation";
import { maskEmail, maskNationalId } from "./utils";
import { BCRYPT_COST, hashPassword, needsRehash } from "./password";
import { POW_BITS, issueChallenge, leadingZeroBits, verifyPow } from "./pow";
import { formatRefNo } from "./refno";
import bcrypt from "bcryptjs";

describe("safeNext", () => {
  it("allows same-site paths", () => {
    for (const p of ["/", "/trainees", "/trainees?status=ACTIVE&page=2", "/reports/ending?from=2026-01-01"]) expect(safeNext(p)).toBe(p);
  });
  it("rejects open-redirect attempts", () => {
    for (const p of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "evil.com", "/a\nb", ""]) {
      expect(safeNext(p)).toBe("/");
    }
  });
});

describe("password policy", () => {
  it("blocks common passwords and their trivial variants", () => {
    for (const p of ["password", "Password1", "P@ssw0rd", "Parliament2026", "Qwerty123", "Welcome1"]) expect(isCommonPassword(p)).toBe(true);
  });
  it("accepts a strong password and enforces complexity and length", () => {
    expect(passwordSchema.safeParse("qT8!vLm2Rz").success).toBe(true);
    expect(passwordSchema.safeParse("Ab1").success).toBe(false);
    expect(passwordSchema.safeParse("alllowercase1").success).toBe(false);
    expect(passwordSchema.safeParse("NoNumbersHere").success).toBe(false);
  });
});

describe("masking", () => {
  it("masks emails and keeps the domain", () => {
    expect(maskEmail("jane@example.org")).toBe("ja***@example.org");
    expect(maskEmail("nonsense")).toBe("***");
  });
  it("never returns the full national ID", () => {
    const m = maskNationalId("12345678");
    expect(m).not.toContain("12345678");
  });
});

describe("password hashing", () => {
  it("uses the configured cost and flags older hashes for upgrade", async () => {
    const h = await hashPassword("qT8!vLm2Rz");
    expect(bcrypt.getRounds(h)).toBe(BCRYPT_COST);
    expect(needsRehash(h)).toBe(false);
    expect(needsRehash(bcrypt.hashSync("x", 10))).toBe(true);
    expect(await bcrypt.compare("qT8!vLm2Rz", h)).toBe(true);
  }, 30_000);
});

describe("proof of work", () => {
  process.env.SESSION_SECRET ||= "test-secret-test-secret-test-secret-1234";
  const solve = (token: string, c: string) => { for (let n = 0; ; n++) if (leadingZeroBits(createHash("sha256").update(`${c}:${n}`).digest()) >= POW_BITS) return String(n); };
  it("counts leading zero bits", () => {
    expect(leadingZeroBits(Buffer.from([0, 0, 0xff]))).toBe(16);
    expect(leadingZeroBits(Buffer.from([0x0f]))).toBe(4);
  });
  it("accepts one valid solution once and rejects replays, bad nonces and garbage", async () => {
    const { token } = await issueChallenge();
    const c = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).c as string;
    const nonce = solve(token, c);
    expect(await verifyPow(token, nonce)).toBe(true);
    expect(await verifyPow(token, nonce)).toBe(false);
    const fresh = await issueChallenge();
    expect(await verifyPow(fresh.token, "0")).toBe(false);
    expect(await verifyPow("not-a-token", "1")).toBe(false);
    expect(await verifyPow(null, null)).toBe(false);
  }, 30_000);
});

describe("reference numbers", () => {
  it("formats with zero padding", () => {
    expect(formatRefNo("PARL", "INTERN", 2026, 7)).toMatch(/^PARL\/[A-Z]+\/2026\/0007$/);
  });
});
