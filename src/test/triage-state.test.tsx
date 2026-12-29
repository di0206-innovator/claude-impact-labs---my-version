import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getTriageStorageKey } from "@/lib/passport/triage";
import { useTriageOverrides } from "@/lib/passport/triage-state";

function Probe({ scope }: { scope: string }) {
  const { overrides, setStatus, reset, hasOverrides } = useTriageOverrides(scope);
  return (
    <div>
      <span data-testid="status">{overrides["item-1"] ?? "none"}</span>
      <span data-testid="has">{hasOverrides ? "yes" : "no"}</span>
      <button type="button" onClick={() => setStatus("item-1", "resolved")}>
        clear
      </button>
      <button type="button" onClick={() => reset()}>
        reset
      </button>
    </div>
  );
}

describe("useTriageOverrides", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("saves each click once, even under StrictMode", async () => {
    const setItem = vi.spyOn(window.localStorage, "setItem");
    render(
      <StrictMode>
        <Probe scope="A" />
      </StrictMode>,
    );
    await act(async () => {
      screen.getByRole("button", { name: "clear" }).click();
    });
    const writes = setItem.mock.calls.filter(([key]) => key === getTriageStorageKey("A"));
    expect(writes).toHaveLength(1);
    expect(JSON.parse(writes[0][1])).toEqual({ "item-1": "resolved" });
    expect(screen.getByTestId("status").textContent).toBe("resolved");
  });

  it("persists the status so a fresh mount reads it back", async () => {
    const first = render(<Probe scope="A" />);
    await act(async () => {
      screen.getByRole("button", { name: "clear" }).click();
    });
    first.unmount();

    render(<Probe scope="A" />);
    await act(async () => {});
    expect(screen.getByTestId("status").textContent).toBe("resolved");
    expect(window.localStorage.getItem(getTriageStorageKey("A"))).toContain("resolved");
  });

  it("keeps each scope separate", async () => {
    const first = render(<Probe scope="A" />);
    await act(async () => {
      screen.getByRole("button", { name: "clear" }).click();
    });
    first.unmount();

    render(<Probe scope="B" />);
    await act(async () => {});
    expect(screen.getByTestId("status").textContent).toBe("none");
  });

  it("reset removes stored overrides for that scope only", async () => {
    window.localStorage.setItem(getTriageStorageKey("other"), JSON.stringify({ x: "new" }));
    render(<Probe scope="A" />);
    await act(async () => {
      screen.getByRole("button", { name: "clear" }).click();
    });
    expect(screen.getByTestId("has").textContent).toBe("yes");

    await act(async () => {
      screen.getByRole("button", { name: "reset" }).click();
    });
    expect(screen.getByTestId("has").textContent).toBe("no");
    expect(window.localStorage.getItem(getTriageStorageKey("A"))).toBeNull();
    expect(window.localStorage.getItem(getTriageStorageKey("other"))).not.toBeNull();
  });
});
