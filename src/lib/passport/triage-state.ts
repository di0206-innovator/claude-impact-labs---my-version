"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionQueueItem } from "./types";
import {
  clearTriageOverrides,
  loadTriageOverrides,
  saveTriageOverrides,
} from "./triage";

export type TriageStatusOverrides = Record<string, ActionQueueItem["status"]>;

/**
 * Local triage state for one queue scope (a ward code, or "all").
 *
 * Status changes are local only: they never reach the server or the underlying
 * work order or screening record. The next status is computed from a ref and
 * written to storage in the event handler, not inside a state updater, because
 * updaters can run twice under StrictMode and must stay free of side effects.
 */
export function useTriageOverrides(scope: string) {
  const [overrides, setOverrides] = useState<TriageStatusOverrides>({});
  const ref = useRef<TriageStatusOverrides>({});

  useEffect(() => {
    const stored = loadTriageOverrides(scope);
    ref.current = stored;
    setOverrides(stored);
  }, [scope]);

  const setStatus = useCallback(
    (id: string, status: ActionQueueItem["status"]) => {
      const next = { ...ref.current, [id]: status };
      ref.current = next;
      setOverrides(next);
      saveTriageOverrides(scope, next);
    },
    [scope],
  );

  const reset = useCallback(() => {
    ref.current = {};
    setOverrides({});
    clearTriageOverrides(scope);
  }, [scope]);

  return { overrides, setStatus, reset, hasOverrides: Object.keys(overrides).length > 0 };
}
