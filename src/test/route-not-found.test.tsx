import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: nav.redirect,
  notFound: nav.notFound,
}));

import ReceiptPage from "@/app/receipt/[id]/page";
import { RecordNotFound } from "@/components/not-found/RecordNotFound";

afterEach(() => {
  cleanup();
  nav.redirect.mockClear();
  nav.notFound.mockClear();
});

describe("record not-found body", () => {
  it("names the missing record and links to the next useful step", () => {
    render(
      <RecordNotFound kind="Road" id="RD-404" backHref="/roads" backLabel="Browse roads" />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Road not found" })).toBeInTheDocument();
    expect(screen.getByText("RD-404")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse roads" })).toHaveAttribute("href", "/roads");
  });
});

describe("/receipt/[id] routing", () => {
  it("redirects citizen rpt_ ids to the report page", async () => {
    await expect(
      ReceiptPage({ params: Promise.resolve({ id: "rpt_seed_bmc25006378" }) }),
    ).rejects.toThrow("REDIRECT:/reports/rpt_seed_bmc25006378");
    expect(nav.redirect).toHaveBeenCalledWith("/reports/rpt_seed_bmc25006378");
  });

  it("returns a real 404 (notFound) for an unknown BMC receipt", async () => {
    await expect(ReceiptPage({ params: Promise.resolve({ id: "ZZZ-1" }) })).rejects.toThrow(
      "NOT_FOUND",
    );
    expect(nav.notFound).toHaveBeenCalled();
    expect(nav.redirect).not.toHaveBeenCalled();
  });
});
