import "server-only";
import crypto from "node:crypto";
import { ALLOWED_UPLOAD_MIME, MAX_UPLOAD_BYTES } from "@/lib/constants";

export type UploadKind = "document" | "photo";
export const EXT_TO_MIME: Record<string, string> = Object.fromEntries(Object.entries(ALLOWED_UPLOAD_MIME).map(([m, e]) => [e, m]));

/** Validate what the client DECLARES before issuing an upload URL. */
export function checkDeclared(kind: UploadKind, mime: string, size: number): string | null {
  if (!(mime in ALLOWED_UPLOAD_MIME)) return "Only PDF, JPG, PNG or DOCX files are accepted.";
  if (kind === "photo" && !["image/jpeg", "image/png"].includes(mime)) return "Photo must be a JPG or PNG image.";
  if (!Number.isFinite(size) || size <= 0) return "The file is empty.";
  if (size > MAX_UPLOAD_BYTES) return "File exceeds the 10 MB limit.";
  return null;
}

export const newKey = (kind: UploadKind, traineeId: string, mime: string) =>
  `${kind === "photo" ? "photos" : "trainees"}/${traineeId}/${crypto.randomUUID()}.${ALLOWED_UPLOAD_MIME[mime as keyof typeof ALLOWED_UPLOAD_MIME]}`;

/** A key is only acceptable if it was minted for this trainee and kind. */
export const keyMatches = (kind: UploadKind, traineeId: string, key: string) =>
  /^[a-z0-9]{20,32}$/.test(traineeId) && new RegExp(`^${kind === "photo" ? "photos" : "trainees"}/${traineeId}/[0-9a-f-]{36}\\.(pdf|jpg|png|docx)$`).test(key);

/** Magic-byte check on the stored object so a renamed executable cannot pass as a PDF. */
export function sniff(buf: Buffer, mime: string): boolean {
  if (mime === "application/pdf") return buf.subarray(0, 5).toString() === "%PDF-";
  if (mime === "image/png") return buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8;
  if (mime.includes("wordprocessingml")) return buf.subarray(0, 2).toString() === "PK";
  return false;
}
