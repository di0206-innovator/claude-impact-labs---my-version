import { beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const SECRET = "test-desk-key-123";
let POST: (request: NextRequest) => Promise<Response>;

function loginRequest(password: string): NextRequest {
  return new NextRequest("http://localhost:3000/api/admin/session", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ password }),
  });
}

beforeAll(async () => {
  process.env.ADMIN_KEY = SECRET;
  ({ POST } = await import("@/app/api/admin/session/route"));
});

describe("desk sign-in endpoint", () => {
  it("rejects a wrong key with a 303 back to the login page and no cookie", async () => {
    const res = await POST(loginRequest("wrong-key"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/admin/login?error=1");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("sets the signed desk cookie and redirects to /admin on the right key", async () => {
    const res = await POST(loginRequest(SECRET));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/admin");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/rastabaaz_admin=\d+\.[a-f0-9]{64}/);
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=strict");
  });
});
