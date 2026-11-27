/**
 * Storage adapter.
 *
 * The demo persists to localStorage. To connect a real backend later, implement
 * the same `DataAdapter` interface (e.g. with fetch() calls to your API) and swap
 * `activeAdapter` below. Nothing else in the UI needs to change.
 */
import type { AppData } from '../types';
import { createDemoData, DATA_VERSION } from '../data/demoData';

export interface DataAdapter {
  load(): AppData;
  save(data: AppData): void;
  reset(): AppData;
}

const KEY = 'carecircle:data';

export const localStorageAdapter: DataAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppData;
        if (parsed.version === DATA_VERSION) return parsed;
      }
    } catch {
      /* corrupted or unavailable storage – fall through to demo data */
    }
    const fresh = createDemoData();
    this.save(fresh);
    return fresh;
  },
  save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked – app still works in memory */
    }
  },
  reset() {
    const fresh = createDemoData();
    this.save(fresh);
    return fresh;
  },
};

export const activeAdapter: DataAdapter = localStorageAdapter;

// ---- small helpers for UI preferences ----
export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
export function saveJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
