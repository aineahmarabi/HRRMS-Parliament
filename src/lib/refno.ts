import "server-only";
import type { Prisma, PlacementType } from "@prisma/client";
import { TYPE_CODE } from "@/lib/constants";

export function formatRefNo(prefix: string, type: PlacementType, year: number, n: number) {
  return `${prefix}/${TYPE_CODE[type]}/${year}/${String(n).padStart(4, "0")}`;
}

/**
 * Concurrency-safe: a single INSERT ... ON CONFLICT DO UPDATE ... RETURNING takes a row lock on the
 * (type, year) counter, so concurrent transactions are serialised and can never receive the same number.
 * MUST be called inside the same transaction that creates the placement.
 */
export async function nextRefNo(tx: Prisma.TransactionClient, type: PlacementType, year: number, prefix = "PARL") {
  const rows = await tx.$queryRaw<{ lastValue: number }[]>`
    INSERT INTO "RefCounter" ("type", "year", "lastValue")
    VALUES (${type}::"PlacementType", ${year}, 1)
    ON CONFLICT ("type", "year") DO UPDATE SET "lastValue" = "RefCounter"."lastValue" + 1
    RETURNING "lastValue"`;
  return formatRefNo(prefix, type, year, rows[0].lastValue);
}
