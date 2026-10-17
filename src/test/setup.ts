import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom + Node can expose a partial `localStorage` (missing clear/key).
// Provide a complete in-memory Storage so theme/auth code behaves predictably.
function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) as string) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  } as Storage;
}

const storageIsUsable = (store: unknown): boolean => !!store && typeof (store as Storage).clear === 'function';

if (typeof window !== 'undefined') {
  if (!storageIsUsable(window.localStorage)) {
    Object.defineProperty(window, 'localStorage', { value: createMemoryStorage(), writable: true, configurable: true });
  }
  if (!storageIsUsable(window.sessionStorage)) {
    Object.defineProperty(window, 'sessionStorage', { value: createMemoryStorage(), writable: true, configurable: true });
  }
}
// Ensure the bare global used by application code resolves to the same storage.
(globalThis as unknown as { localStorage: Storage }).localStorage = window.localStorage;
(globalThis as unknown as { sessionStorage: Storage }).sessionStorage = window.sessionStorage;

// jsdom does not implement matchMedia, which the theme/responsive code relies on.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    },
  }),
});

// React 18 + Testing Library require the act() environment flag.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const clearStorage = () => {
  try {
    window.localStorage?.clear?.();
  } catch {
    /* ignore */
  }
};

beforeEach(() => {
  clearStorage();
});

afterEach(() => {
  cleanup();
  clearStorage();
  document.documentElement.classList.remove('dark', 'light');
});
