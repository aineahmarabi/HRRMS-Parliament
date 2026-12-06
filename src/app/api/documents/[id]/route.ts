import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { scopedTraineeWhere } from "@/lib/permissions";
import { LIVE_STATUSES } from "@/lib/constants";
import { getStorage } from "@/lib/storage";

/** Authorised download: role + department scope checked, audited, streamed from private storage. The bucket is never public. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const { id } = await params;
  const headLive = user.role === "DEPARTMENT_HEAD" ? { placements: { some: { departmentId: user.departmentId ?? "none", status: { in: [...LIVE_STATUSES] } } } } : {};
  const doc = await db.traineeDocument.findFirst({ where: { id, trainee: { AND: [scopedTraineeWhere(user), headLive] } } });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const obj = await getStorage().getStream(doc.storedPath);
  if (!obj) return NextResponse.json({ error: "File missing" }, { status: 404 });
  await audit({ userId: user.id, action: "DOC_DOWNLOAD", entity: "TraineeDocument", entityId: doc.id, summary: { traineeId: doc.traineeId, type: doc.type } });
  return new NextResponse(obj.stream, {
    headers: {
      "Content-Type": doc.mimeType,
      ...(obj.size != null ? { "Content-Length": String(obj.size) } : {}),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    },
  });
}
