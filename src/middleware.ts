import { NextResponse, type NextRequest } from "next/server";
import { ABSOLUTE_MS, SESSION_COOKIE, TOUCH_MS, cookieOptions, signSession, verifySession } from "@/lib/session-token";

const PUBLIC = ["/login", "/api/auth/challenge"];
// Paths only scanners and exploit kits request. Answered with a bare 404 before any app code runs.
const PROBE = /(^|\/)(\.env|\.git|\.svn|\.aws|\.ssh|\.ds_store|wp-admin|wp-login\.php|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|vendor\/phpunit|actuator|server-status|config\.json|id_rsa|backup\.(zip|sql|tar))(\/|$|\.)|\.(php|asp|aspx|jsp|cgi|bak|sql|env|ini|yml|yaml)$/i;

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PROBE.test(pathname)) return new NextResponse(null, { status: 404 });
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    const res = NextResponse.redirect(url);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (session.mcp && pathname !== "/change-password" && !pathname.startsWith("/api/")) {
    return NextResponse.redirect(new URL("/change-password", req.url));
  }

  const res = NextResponse.next();
  const now = Date.now();
  if (now - session.la > TOUCH_MS) {
    const token = await signSession({ ...session, la: now });
    res.cookies.set(SESSION_COOKIE, token, cookieOptions(Math.max(1000, session.st + ABSOLUTE_MS - now)));
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|branding/).*)"],
};
