"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "rastabaaz_boot_shown";
const EXIT_START_MS = 1850;
const REMOVE_MS = 2300;

/**
 * First-load boot splash screen displaying "रास्ताबाज़" in AMS Minar
 * with a mask-rise animation and progress bar.
 */
export function BootLoader() {
  const [phase, setPhase] = useState<"visible" | "exiting" | "done">("visible");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        setPhase("done");
        return;
      }
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage may be unavailable in restricted contexts; proceed with splash.
    }

    const exitTimer = window.setTimeout(() => {
      setPhase("exiting");
    }, EXIT_START_MS);

    const removeTimer = window.setTimeout(() => {
      setPhase("done");
    }, REMOVE_MS);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === "done") {
    return null;
  }

  return (
    <div
      className={`boot-loader${phase === "exiting" ? " boot-loader--exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Rastabaaz"
    >
      <div className="boot-loader__center">
        <div className="boot-loader__mask">
          <h1 className="boot-loader__title" lang="hi">
            रास्ताबाज़
          </h1>
        </div>
        <div className="boot-loader__bar-track" aria-hidden="true">
          <div className="boot-loader__bar-fill" />
        </div>
      </div>
    </div>
  );
}
