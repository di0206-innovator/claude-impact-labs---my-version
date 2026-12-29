import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const jar = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name && jar.value ? { name, value: jar.value } : undefined),
    delete: () => undefined,
  }),
}));

import { updateReportAction } from "@/app/admin/actions";
import { signAdminCookie } from "@/lib/admin-auth";
import { setRepositoryForTests } from "@/lib/repo/context";
import { MemoryRastabaazRepository } from "@/lib/repo/memory";
import { buildSeedItems } from "@/lib/seed/run";

/** The error text carried on a redirect, decoded the way a browser reads the query string. */
function errorOf(target: string): string {
  return new URL(target, "http://desk.test").searchParams.get("error") ?? "";
}

function redirectTarget(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const match = /^REDIRECT:(.*)$/.exec(message);
  if (!match) throw error;
  return match[1];
}

async function run(fields: Record<string, string>): Promise<string> {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  try {
    await updateReportAction(data);
  } catch (error) {
    return redirectTarget(error);
  }
  throw new Error("expected a redirect");
}

describe("updateReportAction", () => {
  let repo: MemoryRastabaazRepository;
  let id: string;

  beforeEach(async () => {
    process.env.ADMIN_KEY = "test-admin-key";
    jar.value = signAdminCookie() ?? "";
    repo = new MemoryRastabaazRepository({ strictPhoto: true });
    repo.putSeedItemsSync(buildSeedItems());
    setRepositoryForTests(repo);
    id = (await repo.loadCatalog()).reports[0].id;
  });

  afterEach(() => {
    setRepositoryForTests(null);
    jar.value = "";
  });

  it("saves a new description, issue type and recurrence", async () => {
    const target = await run({
      id,
      issueType: "waterlogging",
      recurs: "true",
      description: "Edited by the desk",
      note: "",
    });
    expect(target).toBe(`/admin?saved=${encodeURIComponent(id)}`);
    const stored = await repo.getReport(id);
    expect(stored?.description).toBe("Edited by the desk");
    expect(stored?.issueType).toBe("waterlogging");
    expect(stored?.recurs).toBe(true);
  });

  it("stores a desk note alongside the edit", async () => {
    await run({ id, issueType: "pothole", recurs: "false", description: "x", note: "Called the ward" });
    const notes = (await repo.loadCatalog()).notes.filter((n) => n.reportId === id);
    expect(notes.map((n) => n.body)).toContain("Called the ward");
  });

  it("keeps the desk page and search on an error redirect", async () => {
    const target = await run({ id, issueType: "dragons", recurs: "false", page: "3", q: "pothole" });
    const url = new URL(target, "http://desk.test");
    expect(url.pathname).toBe("/admin");
    expect(url.searchParams.get("page")).toBe("3");
    expect(url.searchParams.get("q")).toBe("pothole");
    expect(url.searchParams.get("error")).toBe("Choose an issue type.");
  });

  it("returns to the same page and search after a save", async () => {
    const target = await run({ id, issueType: "pothole", recurs: "false", description: "", page: "2", q: "dadar", note: "" });
    const url = new URL(target, "http://desk.test");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("q")).toBe("dadar");
    expect(url.searchParams.get("saved")).toBe(id);
  });

  it("rejects an oversized description without saving it", async () => {
    const before = await repo.getReport(id);
    const target = await run({ id, issueType: "pothole", recurs: "false", description: "x".repeat(2001), note: "" });
    expect(target).toContain("/admin?error=");
    expect(errorOf(target)).toBe("Description is too long.");
    expect((await repo.getReport(id))?.description).toBe(before?.description);
  });

  it("rejects an oversized note", async () => {
    const target = await run({ id, issueType: "pothole", recurs: "false", description: "x", note: "n".repeat(2001) });
    expect(errorOf(target)).toBe("Note is too long.");
  });

  it("rejects an unknown issue type and a bad recurs value", async () => {
    expect(errorOf(await run({ id, issueType: "dragons", recurs: "false" }))).toContain("Choose an issue type.");
    expect(errorOf(await run({ id, issueType: "pothole", recurs: "maybe" }))).toContain("Say whether this condition recurs.");
  });

  it("rejects a report id that is not on the desk", async () => {
    expect(errorOf(await run({ id: "rpt_missing", issueType: "pothole", recurs: "false" }))).toContain("not on the desk");
  });
});
