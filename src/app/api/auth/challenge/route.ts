import { NextResponse } from "next/server";
import { clientIp } from "@/lib/auth";
import { issueChallenge } from "@/lib/pow";
import { rateLimited } from "@/lib/rate-limit";

export async function GET() {
  const ip = (await clientIp()) ?? "unknown";
  if (rateLimited(`challenge:${ip}`, 60, 15 * 60_000)) return NextResponse.json({ error: "Unavailable" }, { status: 429 });
  return NextResponse.json(await issueChallenge(), { headers: { "Cache-Control": "no-store" } });
}
