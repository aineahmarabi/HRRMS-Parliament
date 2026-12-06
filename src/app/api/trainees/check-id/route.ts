import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isHr } from "@/lib/permissions";

/** HR-only duplicate pre-check used by the registration form. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || !isHr(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const no = new URL(req.url).searchParams.get("no")?.trim() ?? "";
  const t = no ? await db.trainee.findUnique({ where: { nationalIdNo: no }, select: { id: true, firstName: true, lastName: true } }) : null;
  return NextResponse.json(t ? { exists: true, id: t.id, name: `${t.firstName} ${t.lastName}` } : { exists: false });
}
