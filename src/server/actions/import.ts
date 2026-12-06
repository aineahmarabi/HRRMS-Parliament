"use server";

import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { readSheet, validateRows, type ImportRow } from "@/lib/import";
import { createTraineeSchema } from "@/lib/validation-trainee";
import { createPlacementRow, personData } from "@/lib/trainee-write";
import { getSettings } from "@/lib/settings";
import type { Prisma } from "@prisma/client";

const MAX_ROWS = 1000;

export async function previewImportAction(fd: FormData): Promise<{ rows?: ImportRow[]; error?: string }> {
  await requireRole("HR_OFFICER", "SYSTEM_ADMIN");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV or XLSX file." };
  if (file.size > 5 * 1024 * 1024) return { error: "File is larger than 5 MB." };
  if (!/\.(csv|xlsx)$/i.test(file.name)) return { error: "Only .csv and .xlsx files are supported." };
  try {
    const raw = await readSheet(Buffer.from(await file.arrayBuffer()), file.name);
    if (raw.length === 0) return { error: "No data rows found. Use the downloadable template." };
    if (raw.length > MAX_ROWS) return { error: `Too many rows (max ${MAX_ROWS}).` };
    return { rows: await validateRows(raw) };
  } catch {
    return { error: "The file could not be read. Check that it matches the template." };
  }
}

/** Re-validates everything server-side; only valid rows are committed, all in one transaction. */
export async function commitImportAction(rows: ImportRow[]): Promise<{ created?: number; skipped?: number; error?: string }> {
  const user = await requireRole("HR_OFFICER", "SYSTEM_ADMIN");
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return { error: "Invalid submission." };
  const checked = await validateRows(rows.map((r) => ({ ...r.data, __row: String(r.row), departmentCode: r.data.departmentCode ?? "", cohortName: r.data.cohortName ?? "" })));
  const good = checked.filter((r) => r.ok);
  if (good.length === 0) return { error: "There are no valid rows to import." };
  const { refPrefix } = await getSettings();
  await db.$transaction(async (tx) => {
    for (const r of good) {
      const d = createTraineeSchema.parse(r.data);
      const t = await tx.trainee.create({ data: { ...personData(d), createdById: user.id } as Prisma.TraineeUncheckedCreateInput });
      await createPlacementRow(tx, t.id, d, user.id, refPrefix);
    }
  }, { timeout: 120_000, maxWait: 10_000 });
  await audit({ userId: user.id, action: "IMPORT", entity: "Trainee", summary: { created: good.length, skipped: checked.length - good.length } });
  return { created: good.length, skipped: checked.length - good.length };
}
