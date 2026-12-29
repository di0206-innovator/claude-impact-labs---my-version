import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/**
 * Unmount between tests, once, for every file.
 *
 * Testing Library only registers this itself when `globals` is on, and it is
 * not, so each file was left to remember. The ones that forgot left React
 * mounted, and its scheduler then flushed work after jsdom was torn down:
 * "window is not defined", from a file that had already passed. It surfaced
 * as a CI-only flake because it needs the teardown to lose that race.
 */
afterEach(cleanup);

/**
 * Node 25+ ships an experimental `localStorage` global that is `undefined`
 * unless `--localstorage-file` is passed. Vitest copies Node's globals over
 * jsdom's, so `window.localStorage` ends up undefined. Fall back to an
 * in-memory Storage so persistence tests behave the same on every Node.
 */
if (typeof window.localStorage === "undefined") {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => (store.has(key) ? (store.get(key) as string) : null),
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(String(key), String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    value: memoryStorage,
    configurable: true,
  });
}

if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  }) as MediaQueryList;
}
