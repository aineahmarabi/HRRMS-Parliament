import "server-only";
import { db } from "@/lib/db";
import { DEFAULT_MANDATORY_DOCS } from "@/lib/constants";
import type { DocumentType, PlacementType } from "@prisma/client";

export type OrgSettings = {
  name: string;
  refPrefix: string;
  mandatoryDocs: Record<PlacementType, DocumentType[]>;
};

export async function getSettings(): Promise<OrgSettings> {
  const rows = await db.setting.findMany();
  const get = (k: string) => rows.find((r) => r.key === k)?.value as Record<string, unknown> | undefined;
  const org = get("organisation");
  const docs = get("mandatoryDocs") as Partial<Record<PlacementType, DocumentType[]>> | undefined;
  return {
    name: (org?.name as string) ?? "Parliament of Kenya",
    refPrefix: (org?.refPrefix as string) ?? "PARL",
    mandatoryDocs: {
      INTERN: docs?.INTERN ?? [...DEFAULT_MANDATORY_DOCS.INTERN],
      ATTACHEE: docs?.ATTACHEE ?? [...DEFAULT_MANDATORY_DOCS.ATTACHEE],
    },
  };
}
