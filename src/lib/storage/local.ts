import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { SignJWT, jwtVerify } from "jose";
import type { SignedUpload, Storage } from "./types";

const secret = () => new TextEncoder().encode(`${process.env.SESSION_SECRET}:upload`);

export type LocalUploadClaims = { key: string; ct: string; max: number };

export async function verifyLocalUploadToken(token: string): Promise<LocalUploadClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: "local-upload" });
    return { key: String(payload.key), ct: String(payload.ct), max: Number(payload.max) };
  } catch { return null; }
}

export class LocalStorage implements Storage {
  constructor(private root: string) {}

  private abs(key: string) {
    const p = path.resolve(this.root, key);
    if (!p.startsWith(path.resolve(this.root) + path.sep)) throw new Error("Invalid storage key");
    return p;
  }

  async put(key: string, body: Buffer) {
    const p = this.abs(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, body);
  }
  async getStream(key: string) {
    const p = this.abs(key);
    const st = await fs.stat(p).catch(() => null);
    if (!st) return null;
    return { stream: Readable.toWeb(createReadStream(p)) as unknown as ReadableStream<Uint8Array>, size: st.size };
  }
  async stat(key: string) {
    const st = await fs.stat(this.abs(key)).catch(() => null);
    return st ? { size: st.size } : null;
  }
  async readHead(key: string, bytes: number) {
    const fh = await fs.open(this.abs(key), "r");
    try {
      const buf = Buffer.alloc(bytes);
      const { bytesRead } = await fh.read(buf, 0, bytes, 0);
      return buf.subarray(0, bytesRead);
    } finally { await fh.close(); }
  }
  async delete(key: string) { await fs.rm(this.abs(key), { force: true }); }

  /** Same browser flow as S3: PUT to a short-lived, signed, single-key URL served by /api/uploads/local. */
  async getSignedUploadUrl(key: string, o: { contentType: string; maxBytes: number; expiresInSec: number }): Promise<SignedUpload> {
    const token = await new SignJWT({ key, ct: o.contentType, max: o.maxBytes })
      .setProtectedHeader({ alg: "HS256" }).setAudience("local-upload").setExpirationTime(`${o.expiresInSec}s`).sign(secret());
    return { url: `/api/uploads/local?token=${token}`, method: "PUT", headers: { "Content-Type": o.contentType } };
  }
}
