"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { EXT_TO_MIME, checkDeclared, keyMatches, newKey, sniff, type UploadKind } from "@/lib/uploads";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";

const HR = ["HR_OFFICER", "SYSTEM_ADMIN"] as const;
const DOC_TYPES = ["NATIONAL_ID","CV","ACADEMIC_CERTIFICATES","INSTITUTION_INTRO_LETTER","INSURANCE","KRA_PIN","GOOD_CONDUCT","NDA","OFFER_LETTER","OTHER"] as const;

const reqSchema = z.object({
  traineeId: z.string().min(1), kind: z.enum(["document", "photo"]),
  docType: z.enum(DOC_TYPES).optional(), filename: z.string().min(1).max(200), mime: z.string(), size: z.number(),
});
export type UploadTicket = { ok: true; key: string; url: string; method: "PUT"; headers: Record<string, string> } | { ok: false; error: string };

/**
 * Step 1: authorise (role + trainee scope), validate the declared file, mint a single-key, short-lived URL.
 * The browser then PUTs the file straight to storage (R2 / S3 / local) without passing through the app server.
 */
export async function requestUploadAction(input: z.infer<typeof reqSchema>): Promise<UploadTicket> {
  const user = await requireRole(...HR);
  const p = reqSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid upload request." };
  const { traineeId, kind, docType, mime, size } = p.data;
  if (kind === "document" && !docType) return { ok: false, error: "Select a document type." };
  const declared = checkDeclared(kind, mime, size);
  if (declared) return { ok: false, error: declared };
  const t = await db.trainee.findFirst({ where: { id: traineeId, archivedAt: null }, select: { id: true } });
  if (!t) return { ok: false, error: "Record not found or archived." };

  const key = newKey(kind, traineeId, mime);
  const signed = await getStorage().getSignedUploadUrl(key, { contentType: mime, maxBytes: MAX_UPLOAD_BYTES, expiresInSec: 300 });
  await audit({ userId: user.id, action: "UPLOAD_REQUESTED", entity: "Trainee", entityId: traineeId, summary: { kind, docType: docType ?? null, size } });
  return { ok: true, key, ...signed };
}

const confirmSchema = z.object({
  traineeId: z.string().min(1), kind: z.enum(["document", "photo"]), docType: z.enum(DOC_TYPES).optional(),
  key: z.string().min(1), filename: z.string().min(1).max(200),
});

/** Step 2: verify the object that actually landed in storage (size + magic bytes), then record it. */
export async function confirmUploadAction(input: z.infer<typeof confirmSchema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole(...HR);
  const p = confirmSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid request." };
  const { traineeId, kind, docType, key, filename } = p.data;
  const storage = getStorage();
  if (!keyMatches(kind as UploadKind, traineeId, key)) return { ok: false, error: "Invalid upload reference." };

  const reject = async (error: string) => { await storage.delete(key).catch(() => undefined); return { ok: false as const, error }; };
  const st = await storage.stat(key);
  if (!st) return { ok: false, error: "The file was not received. Please try again." };
  if (st.size === 0 || st.size > MAX_UPLOAD_BYTES) return reject("File size is not allowed.");
  const mime = EXT_TO_MIME[key.split(".").pop()!];
  if (!sniff(await storage.readHead(key, 8), mime)) return reject("The file content does not match its type.");
  if (await db.traineeDocument.findFirst({ where: { storedPath: key }, select: { id: true } })) return { ok: false, error: "This upload was already recorded." };

  if (kind === "photo") {
    const old = await db.trainee.findUniqueOrThrow({ where: { id: traineeId }, select: { photoPath: true } });
    if (old.photoPath === key) return { ok: false, error: "This upload was already recorded." };
    await db.trainee.update({ where: { id: traineeId }, data: { photoPath: key } });
    if (old.photoPath) await storage.delete(old.photoPath).catch(() => undefined);
    await audit({ userId: user.id, action: "PHOTO_UPLOAD", entity: "Trainee", entityId: traineeId });
  } else {
    const doc = await db.traineeDocument.create({
      data: { traineeId, type: docType!, originalName: filename, storedPath: key, mimeType: mime, size: st.size, uploadedById: user.id },
    });
    await audit({ userId: user.id, action: "DOC_UPLOAD", entity: "TraineeDocument", entityId: doc.id, summary: { traineeId, type: docType, size: st.size } });
  }
  revalidatePath(`/trainees/${traineeId}`);
  return { ok: true };
}

export async function deleteDocumentAction(docId: string) {
  const user = await requireRole(...HR);
  const doc = await db.traineeDocument.findUniqueOrThrow({ where: { id: docId } });
  await db.traineeDocument.delete({ where: { id: docId } });
  await getStorage().delete(doc.storedPath).catch(() => undefined);
  await audit({ userId: user.id, action: "DOC_DELETE", entity: "TraineeDocument", entityId: docId, summary: { traineeId: doc.traineeId, type: doc.type } });
  revalidatePath(`/trainees/${doc.traineeId}`);
}
