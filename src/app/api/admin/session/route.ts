import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE, adminCookieOptions, keyMatches, signAdminCookie } from "@/lib/admin-auth";
import { clientIp } from "@/lib/client-ip";
import { allowRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LOGIN_LIMIT = 5;
const LOGIN_WINDOW_MS = 60 * 1000;

/**
 * Desk sign-in as a plain HTTP POST (not a server action). The response sets
 * the signed cookie and 303s to /admin, so the browser follows the redirect
 * with the cookie already attached. A server-action redirect renders /admin
 * inside the same request, before the new cookie is visible, and bounced the
 * user back to the login page.
 */
export async function POST(request: NextRequest) {
  const failed = () => NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);

  // Unidentified requests share one bucket instead of skipping the limit.
  const ip = (await clientIp()) ?? "unknown";
  if (!allowRequest(`login:${ip}`, LOGIN_LIMIT, LOGIN_WINDOW_MS)) return failed();

  const form = await request.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");
  if (!keyMatches(password)) return failed();

  const token = signAdminCookie();
  if (!token) return failed();

  const response = NextResponse.redirect(new URL("/admin", request.url), 303);
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  return response;
}
