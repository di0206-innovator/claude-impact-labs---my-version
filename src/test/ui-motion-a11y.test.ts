import { readFileSync } from "node:fs";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import AppLoading from "@/app/loading";
import MapLoading from "@/app/map/loading";
import AssistantLoading from "@/app/assistant/loading";
import WardLoading from "@/app/wards/[code]/loading";
import RoadLoading from "@/app/roads/[roadId]/loading";
import ContractorLoading from "@/app/contractors/[id]/loading";
import { SceneHero } from "@/components/landing/SceneHero";
import { SceneMetrics } from "@/components/landing/SceneMetrics";
import { ScenePillars } from "@/components/landing/ScenePillars";
import { BudgetFilterBar } from "@/components/budget/BudgetFilterBar";
import { WardQuadrantMatrix } from "@/components/budget/WardQuadrantMatrix";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { VerifyClientForm } from "@/app/verify/verify-client-form";
import TrackPage from "@/app/track/page";
import type { WardSpendVsNeed } from "@/lib/priority/types";

vi.mock("@/app/assistant/actions", () => ({
  askAssistantAction: vi.fn(async () => ({
    response: {
      answer: "Checked work order records.",
      isOfficialLink: true,
      linkedIssueReference: null,
      workOrderReferences: [],
      evidenceSources: [],
    },
  })),
}));

vi.mock("@/lib/actions/verify", () => ({
  submitVerificationAction: vi.fn(async () => ({
    ok: false,
    error: "Complaint reference ID not found.",
  })),
}));

function read(relPath: string): string {
  return readFileSync(relPath, "utf8");
}

describe("reduced-motion & 60fps CSS invariants", () => {
  it("never sets wildcard transform: none !important in base.css reduced motion", () => {
    const base = read("src/styles/base.css");
    const reducedIdx = base.search(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    expect(reducedIdx).toBeGreaterThan(-1);
    const reducedBlock = base.slice(reducedIdx);
    expect(reducedBlock).not.toMatch(/transform:\s*none\s*!important/);
    expect(reducedBlock).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(reducedBlock).toMatch(/animation-iteration-count:\s*1\s*!important/);
    expect(base).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*no-preference\s*\)\s*\{[\s\S]*scroll-behavior:\s*smooth/);
  });

  it("eliminates direct box-shadow hover transitions in motion.css in favor of ::after opacity", () => {
    const motion = read("src/styles/motion.css");
    const base = read("src/styles/base.css");
    expect(motion).not.toMatch(/transition:[^;]*box-shadow/);
    expect(base).not.toMatch(/transition:[^;]*box-shadow/);
    expect(motion).toMatch(/\.rb-glass-card::after[\s\S]*box-shadow:\s*var\(--card-shadow-hover\)/);
    expect(motion).toMatch(/\.rb-glass-card:hover::after[\s\S]*opacity:\s*1/);
  });

  it("imports transitions.css and assistant-motion.css and enforces >= 44px touch targets", () => {
    const globals = read("src/app/globals.css");
    expect(globals).toMatch(/transitions\.css/);
    expect(globals).toMatch(/assistant-motion\.css/);

    const placeStep = read("src/styles/place-step.css");
    const mapCss = read("src/styles/map.css");
    const mapSheet = read("src/styles/map-sheet.css");
    const assistantMotion = read("src/styles/assistant-motion.css");

    expect(placeStep).toMatch(/\.rb-search-clear\s*\{[^}]*min-height:\s*44px/);
    expect(placeStep).toMatch(/\.rb-chip\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(mapCss).toMatch(/\.rb-select-chip\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(mapCss).toMatch(/\.rb-view-toggle button\s*\{[^}]*min-height:\s*44px/);
    expect(mapSheet).toMatch(/\.rb-sheet-handle\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(assistantMotion).toMatch(/\.rb-composer-chip[\s\S]*min-height:\s*2\.75rem/);
    expect(assistantMotion).toMatch(/\.rb-composer-langs button\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(assistantMotion).toMatch(/\.rb-composer-send\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(assistantMotion).toMatch(/\.rb-export-pick-chip\s*\{[^}]*min-height:\s*2\.75rem/);
    expect(assistantMotion).toMatch(/\.rb-export-chip\s*\{[^}]*min-height:\s*2\.75rem/);
  });

  it("layers assistant, nav, map, and passport CSS in @layer components with no box-shadow transitions", () => {
    for (const file of [
      "src/styles/assistant.css",
      "src/styles/assistant-export.css",
      "src/styles/assistant-log.css",
      "src/styles/nav.css",
      "src/styles/map.css",
      "src/styles/passport.css",
    ]) {
      expect(read(file), file).toMatch(/@layer\s+components\s*\{/);
    }
    expect(read("src/styles/scorecard.css")).not.toContain("--ux4g-radius-s");
    expect(read("src/styles/contractors.css")).not.toMatch(/transition:[^;]*box-shadow/);
    expect(read("src/styles/nav.css")).not.toMatch(/transition:[^;]*box-shadow/);
  });
});

describe("loading skeletons & dynamic map fallbacks", () => {
  it("renders accessible status skeletons for all route loading boundaries", () => {
    const loaders = [
      AppLoading,
      MapLoading,
      AssistantLoading,
      WardLoading,
      RoadLoading,
      ContractorLoading,
    ];
    for (const Loader of loaders) {
      const { unmount } = render(React.createElement(Loader));
      const status = screen.getByRole("status");
      expect(status.getAttribute("aria-busy")).toBe("true");
      unmount();
    }
  });

  it("upgrades MapFilters and LocationStep dynamic map fallbacks to status skeletons", () => {
    const mapFilters = read("src/components/map/MapFilters.tsx");
    const locationStep = read("src/components/report/LocationStep.tsx");
    expect(mapFilters).toMatch(/role="status"/);
    expect(mapFilters).toMatch(/rb-map-loading/);
    expect(locationStep).toMatch(/role="status"/);
    expect(locationStep).toMatch(/rb-map-loading/);
  });
});

describe("component accessibility & reduced-motion scroll behavior", () => {
  it("adds aria-label / aria-hidden on landing SVGs and arrow nudge on SceneHero", () => {
    const hero = render(
      React.createElement(SceneHero, {
        wardsCount: 24,
        ordersCount: 2499,
        billedInrFormatted: "₹48.2 Cr",
        flaggedCount: 112,
      }),
    );
    expect(hero.container.querySelector(".rb-hero-enter")).not.toBeNull();
    expect(hero.container.querySelector(".rb-nudge-arrow")?.getAttribute("aria-hidden")).toBe("true");
    expect(hero.container.querySelector("svg.animate-spin-extremely-slow")?.getAttribute("aria-hidden")).toBe("true");
    hero.unmount();

    const metrics = render(
      React.createElement(SceneMetrics, {
        wardsCount: 24,
        ordersCount: 2499,
        billedInrFormatted: "₹48.2 Cr",
        flaggedCount: 112,
      }),
    );
    expect(metrics.getByRole("img", { name: /Pavement structural cross-section/i })).toBeTruthy();
    metrics.unmount();

    const pillars = render(React.createElement(ScenePillars));
    const svg = pillars.container.querySelector("svg.animate-spin-extremely-slow");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    pillars.unmount();
  });

  it("respects prefers-reduced-motion in AssistantChat scrollIntoView", async () => {
    const scrollMock = vi.fn();
    Element.prototype.scrollIntoView = scrollMock;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((q: string) => ({
        matches: q.includes("reduce"),
        media: q,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    const { unmount } = render(React.createElement(AssistantChat));
    const starter = screen.getByRole("button", { name: /Which contractor is the best/i });
    fireEvent.click(starter);
    expect(scrollMock).toHaveBeenCalledWith({ behavior: "auto", block: "end" });
    unmount();
  });

  it("renders role=alert on verify and track error banners and >= 44px budget/quadrant chips", async () => {
    const { container: fContainer, unmount: unmountFilter } = render(
      React.createElement(BudgetFilterBar, {
        currentFilter: "all",
        currentZone: "all",
        currentSort: "disparity",
      }),
    );
    expect(fContainer.querySelector('label[for="budget-zone-filter"]')).toBeNull();
    const zoneLinks = fContainer.querySelectorAll('[aria-label="Zone filter"] a');
    expect(zoneLinks.length).toBeGreaterThan(0);
    zoneLinks.forEach((a) => expect(a.className).toContain("min-h-[44px]"));
    unmountFilter();

    const sampleWard: WardSpendVsNeed = {
      wardCode: "F/S",
      wardName: "Parel",
      zone: "City",
      needScore: 80,
      needRank: 1,
      spendRank: 18,
      disparityRank: 1,
      budgetInr: 25000000,
      spentInr: 10000000,
      needSharePct: 5,
      spendSharePct: 2,
      budgetSharePct: 4,
      disparityIndex: 0.6,
      spendToNeedRatio: 0.4,
      status: "critical_deficit",
      roadsCount: 12,
      openComplaints: 200,
      floodHotspots: 4,
      accidents: 14,
      slaRate: 0.72,
      reopenRate: 0.25,
      expectedSpendInr: 15000000,
      unfundedNeedInr: 5000000,
    };
    const { container: qContainer, unmount: unmountQuad } = render(
      React.createElement(WardQuadrantMatrix, { wards: [sampleWard] }),
    );
    expect(qContainer.querySelector('a[href^="/wards/"]')?.className).toContain("min-h-[44px]");
    unmountQuad();

    const trackEl = await TrackPage({ searchParams: Promise.resolve({ id: "BMC25-999999" }) });
    const { unmount: unmountTrack } = render(trackEl);
    expect(screen.getByRole("alert").textContent).toMatch(/Record Not Found/i);
    unmountTrack();

    const { unmount: unmountVerify } = render(React.createElement(VerifyClientForm));
    fireEvent.change(screen.getByLabelText(/Complaint Reference ID/i), { target: { value: "BAD" } });
    fireEvent.submit(screen.getByRole("button", { name: /Submit Citizen Verification/i }).closest("form")!);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/not found/i);
    unmountVerify();
  });
});
