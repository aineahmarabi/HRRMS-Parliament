import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { scopedTraineeWhere } from "@/lib/permissions";
import { getStorage } from "@/lib/storage";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return new NextResponse(null, { status: 401 });
  const { id } = await params;
  const t = await db.trainee.findFirst({ where: { AND: [{ id }, scopedTraineeWhere(user)] }, select: { photoPath: true } });
  if (!t?.photoPath) return new NextResponse(null, { status: 404 });
  const obj = await getStorage().getStream(t.photoPath);
  if (!obj) return new NextResponse(null, { status: 404 });
  return new NextResponse(obj.stream, { headers: { "Content-Type": t.photoPath.endsWith(".png") ? "image/png" : "image/jpeg", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
