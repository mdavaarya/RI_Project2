/**
 * Lightweight in-memory SWR-style cache with in-flight request deduplication.
 * Prevents redundant loading spinners and network requests when navigating between pages.
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const DEFAULT_TTL_MS = 2 * 60 * 1000; // 2 minutes fresh window

class DataCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private inFlight = new Map<string, Promise<unknown>>();

  /**
   * Synchronously read cached data if available (used for instant initial render).
   */
  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    return entry ? (entry.data as T) : undefined;
  }

  /**
   * Check whether a cache key exists and is still within its fresh TTL.
   */
  isFresh(key: string, ttlMs: number = DEFAULT_TTL_MS): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    return Date.now() - entry.timestamp < ttlMs;
  }

  /**
   * Manually set cache data.
   */
  set<T>(key: string, data: T): void {
    this.store.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Fetch with cache and in-flight deduplication.
   * Returns cached data immediately if fresh, otherwise fetches and caches.
   */
  async fetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: { ttlMs?: number; force?: boolean } = {}
  ): Promise<T> {
    const { ttlMs = DEFAULT_TTL_MS, force = false } = options;

    if (!force && this.isFresh(key, ttlMs)) {
      return this.store.get(key)!.data as T;
    }

    const existingPromise = this.inFlight.get(key);
    if (existingPromise && !force) {
      return existingPromise as Promise<T>;
    }

    const promise = fetcher()
      .then((data) => {
        this.set(key, data);
        return data;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  /**
   * Invalidate a specific key or all keys starting with a prefix.
   */
  invalidate(prefixOrKey?: string): void {
    if (!prefixOrKey) {
      this.store.clear();
      this.inFlight.clear();
      return;
    }

    for (const key of Array.from(this.store.keys())) {
      if (key === prefixOrKey || key.startsWith(prefixOrKey)) {
        this.store.delete(key);
      }
    }
    for (const key of Array.from(this.inFlight.keys())) {
      if (key === prefixOrKey || key.startsWith(prefixOrKey)) {
        this.inFlight.delete(key);
      }
    }
  }
}

export const dataCache = new DataCache();
