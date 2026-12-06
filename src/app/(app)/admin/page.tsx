import { redirect } from "next/navigation";
import { requireRolePage } from "@/lib/auth";
export default async function AdminIndex() { await requireRolePage("SYSTEM_ADMIN"); redirect("/admin/users"); }
