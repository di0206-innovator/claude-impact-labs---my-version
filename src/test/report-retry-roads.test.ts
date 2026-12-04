import fs from "node:fs";
import path from "node:path";
import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const compressImageFile = vi.hoisted(() => vi.fn());
const createReportAction = vi.hoisted(() => vi.fn());
const enqueueReportMock = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  usePathname: () => "/report",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/photo-compress", () => ({ compressImageFile }));
vi.mock("@/lib/actions", () => ({ createReportAction }));
vi.mock("@/lib/offline/queue", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/offline/queue")>();
  return { ...actual, enqueueReport: enqueueReportMock };
});
vi.mock("@/components/report/PlacePickerMap", async () => {
  const { PlacePickerMapStub } = await import("@/test/place-picker-map-stub");
  return { default: PlacePickerMapStub, MIN_PIN_ZOOM: 14 };
});

import RoadExplorerPage from "@/app/roads/page";
import WardPage from "@/app/wards/[code]/page";
import { ReportForm } from "@/components/report/ReportForm";
import { computeRoadExplorerStats, getRoadExplorerStats, listRoadSummaries } from "@/lib/passport/roads";
import type { Dataset } from "@/lib/rupee/load";
import { nextRupee } from "@/lib/rupee/next-rupee";

const PHOTO = "data:image/jpeg;base64,NEW";

function jpeg(): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], "street.jpg", { type: "image/jpeg" });
}

function setOnlineState(online: boolean) {
  Object.defineProperty(window.navigator, "onLine", { configurable: true, value: online });
}

async function advanceToReview(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText("Road photo", { selector: "input" }), jpeg());
  await waitFor(() => expect(screen.getByText("Photo ready.")).toBeInTheDocument());
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("radio", { name: /^pothole/i }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("radio", { name: "Today" }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("radio", { name: /no, or i don't know/i }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("radio", { name: "No" }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("button", { name: "Skip" }));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Where is it?" })).toBeInTheDocument());
  await user.click(screen.getByRole("button", { name: "Hindmata" }));
  await user.click(screen.getByRole("button", { name: "Confirm location" }));
  await waitFor(() => expect(screen.getByRole("heading", { name: /check your report/i })).toBeInTheDocument());
}

beforeEach(() => {
  setOnlineState(true);
  compressImageFile.mockResolvedValue(PHOTO);
  enqueueReportMock.mockResolvedValue({
    id: "offline_rpt_test_1",
    fields: {},
    queuedAt: "2026-12-04T00:00:00.000Z",
    attempts: 0,
  });
});

afterEach(() => {
  cleanup();
  setOnlineState(true);
  compressImageFile.mockReset();
  createReportAction.mockReset();
  enqueueReportMock.mockReset();
});

describe("ReportDraft tokens, bundle splitting, and online retry safety", () => {
  it("uses --flagged* CSS tokens with zero --gold references and dynamic imports", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/components/report/ReportDraft.tsx"), "utf8");
    expect(src).not.toContain("--gold");
    expect(src).toContain("--flagged-border");
    expect(src).toContain("--flagged-bg");
    expect(src).toContain("--flagged-ink");
    expect(src).toContain('import dynamic from "next/dynamic"');
    expect(src).toContain('import("@/components/report/ReportReview")');
    expect(src).toContain('import("@/components/report/SubmittedPanel")');
  });

  it("does not enqueue a duplicate offline report when online server action rejects before retry", async () => {
    const user = userEvent.setup();
    setOnlineState(true);
    createReportAction
      .mockRejectedValueOnce(new Error("transient 502"))
      .mockResolvedValueOnce({ ok: true, reportId: "rpt_retry_ok" });

    render(React.createElement(ReportForm));
    await advanceToReview(user);

    await user.click(screen.getByRole("button", { name: "Send report" }));
    await waitFor(() => {
      expect(document.getElementById("report-form-alert")).toHaveTextContent(
        "Could not send your report. Your answers are still here, so try again.",
      );
    });
    expect(enqueueReportMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Report Buffered Offline")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Send report" }));
    expect(await screen.findByRole("heading", { name: "Thanks for letting us know!" })).toBeInTheDocument();
    expect(enqueueReportMock).not.toHaveBeenCalled();
  });

  it("enqueues to offline storage and shows flagged buffered card when offline", async () => {
    const user = userEvent.setup();
    render(React.createElement(ReportForm));
    await advanceToReview(user);

    setOnlineState(false);
    await user.click(screen.getByRole("button", { name: "Send report" }));

    const heading = await screen.findByRole("heading", { name: "Report Buffered Offline" });
    expect(heading.className).toContain("text-[var(--flagged-ink)]");
    const card = heading.closest('[role="status"]');
    expect(card?.className).toContain("border-[var(--flagged-border)]");
    expect(card?.className).toContain("bg-[var(--flagged-bg)]");
    expect(enqueueReportMock).toHaveBeenCalledTimes(1);
  });
});

describe("Ward CTA link and /roads caching & pagination", () => {
  it("renders WardPage CTA pointing to /report with ux4g-btn", async () => {
    const jsx = await WardPage({
      params: Promise.resolve({ code: "F-S" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    const cta = screen.getByRole("link", { name: "Report a road problem" });
    expect(cta).toHaveAttribute("href", "/report");
    expect(cta.className).toContain("ux4g-btn");
    expect(cta.className).toContain("ux4g-btn-primary");
    expect(cta.className).toContain("touch-target");
  });

  it("defensively copies cached road summaries and matches getRoadExplorerStats", () => {
    const first = listRoadSummaries();
    expect(first).toHaveLength(291);
    const firstId = first[0].id;
    const origBilled = first[0].totalBilledInr;
    first[0].totalBilledInr = -999999;
    first.pop();

    const second = listRoadSummaries();
    expect(second).toHaveLength(291);
    expect(second[0].id).toBe(firstId);
    expect(second[0].totalBilledInr).toBe(origBilled);
    expect(computeRoadExplorerStats(second)).toEqual(getRoadExplorerStats());
  });

  it("paginates /roads at 50 rows per page by default and preserves filters across pages", async () => {
    render(await RoadExplorerPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("heading", { name: /Showing 1–50 of 291 road segments \(Page 1 of 6\)/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View Passport" })).toHaveLength(50);

    const nextLink = screen.getByRole("link", { name: /Next/i });
    expect(nextLink).toHaveAttribute("href", "/roads?page=2");
    expect(nextLink.className).toContain("touch-target");

    const showAllLink = screen.getByRole("link", { name: "Show all (291)" });
    expect(showAllLink).toHaveAttribute("href", "/roads?limit=all");
    expect(showAllLink.className).toContain("touch-target");
    cleanup();

    render(await RoadExplorerPage({ searchParams: Promise.resolve({ page: "2", sort: "name_asc" }) }));
    expect(screen.getByRole("heading", { name: /Showing 51–100 of 291 road segments \(Page 2 of 6\)/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Previous/i })).toHaveAttribute("href", "/roads?sort=name_asc");
    expect(screen.getByRole("link", { name: /Next/i })).toHaveAttribute("href", "/roads?sort=name_asc&page=3");
    cleanup();

    render(await RoadExplorerPage({ searchParams: Promise.resolve({ limit: "all" }) }));
    expect(screen.getByRole("heading", { name: /Showing all 291 road segments/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View Passport" })).toHaveLength(291);
    expect(screen.getByRole("link", { name: "Paginate (50/page)" })).toHaveAttribute("href", "/roads");
  });

  it("recovers non-GPS open complaints in nextRupee via road name matching", () => {
    const ds: Dataset = {
      wards: [
        {
          code: "A",
          name: "Colaba",
          zone: "City",
          office: "A Ward",
          centroid: { lat: 18.92, lng: 72.83 },
          areaKm2: 10,
          population: 100_000,
          lowLyingIndex: 0.3,
          crews: 4,
          budgetInr: 1_000_000,
          localities: ["Fort"],
        },
      ],
      roads: [
        {
          id: "RD_A",
          name: "Apollo Pier Road",
          segmentNo: 1,
          ward: "A",
          roadType: "Minor",
          surface: "Asphalt",
          lanes: 2,
          lengthM: 300,
          start: { lat: 18.92, lng: 72.83 },
          end: { lat: 18.921, lng: 72.831 },
          lastResurfaced: "2024-01-01",
          underDlp: false,
          busRoute: false,
        },
        {
          id: "RD_B",
          name: "Shahid Bhagat Singh Marg",
          segmentNo: 1,
          ward: "A",
          roadType: "Minor",
          surface: "Asphalt",
          lanes: 2,
          lengthM: 300,
          start: { lat: 18.93, lng: 72.83 },
          end: { lat: 18.931, lng: 72.831 },
          lastResurfaced: "2024-01-01",
          underDlp: false,
          busRoute: false,
        },
      ],
      workOrders: [],
      contractors: [],
      rateCard: [{ method: "Cold mix patch", unit: "per job", rateInr: 15000 }],
      complaints: [
        {
          id: "CMP_NOGPS_1",
          receivedAt: "2025-07-10 10:00",
          channel: "1916 Helpline",
          category: "Pothole",
          description: "Deep pothole reported on Shahid Bhagat Singh Marg near Fort",
          language: "en",
          locality: "Fort",
          ward: null,
          lat: null,
          lng: null,
          upvotes: 1,
          status: "Open",
          resolvedAt: null,
        },
      ],
      floodHotspots: [],
      rainfall: [],
      tides: [],
      traffic: [],
      accidents: [],
      facilities: [],
      socialPosts: [],
    };

    const ranked = nextRupee(ds, [], "A");
    expect(ranked).toHaveLength(2);
    expect(ranked[0].roadId).toBe("RD_B");
    expect(ranked[0].openComplaints).toBe(1);
    expect(ranked[1].openComplaints).toBe(0);
    expect(nextRupee(ds, [], "A", -1)).toEqual([]);
    expect(nextRupee(ds, [], "A", 0)).toEqual([]);
  });
});
