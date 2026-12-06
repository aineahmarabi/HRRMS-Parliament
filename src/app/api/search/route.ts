import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { currentPlacement, registerWhere } from "@/lib/trainee-queries";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [], total: 0 });

  // Same matching + scoping rules as the register (multi-word names, ref no., ID, phone, email, institution).
  const where = registerWhere(user, { q });
  const [total, trainees] = await Promise.all([
    db.trainee.count({ where }),
    db.trainee.findMany({
      where, take: 8, orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { placements: { orderBy: { startDate: "desc" }, include: { department: { select: { name: true } } } } },
    }),
  ]);

  return NextResponse.json({
    total,
    results: trainees.map((t) => {
      const visible = user.role === "DEPARTMENT_HEAD" ? t.placements.filter((p) => p.departmentId === user.departmentId) : t.placements;
      const p = currentPlacement(visible);
      return {
        id: t.id,
        name: [t.firstName, t.middleName, t.lastName].filter(Boolean).join(" "),
        institution: t.institution,
        refNo: p?.refNo ?? null, department: p?.department.name ?? null, status: p?.status ?? null, type: p?.type ?? null,
      };
    }),
  });
}
