/**
 * Strictly in-memory (RAM-only) TTL cache with in-flight request deduplication.
 *
 * Security properties:
 * - Never writes to localStorage, sessionStorage, or third-party browser endpoints.
 * - Automatically wiped on sign-out or user change via cacheClear().
 * - All keys should be scoped by userId / orgId by callers.
 */

const store = new Map();
const inflight = new Map();

export function cacheGet(key) {
  if (!key) return null;
  const entry = store.get(key);
  if (!entry) return null;

  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheSet(key, value, ttlSeconds = 60) {
  if (!key) return;
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export function cacheDelete(key) {
  if (!key) return;
  store.delete(key);
  inflight.delete(key);
}

export function cacheDeletePrefix(prefix) {
  if (!prefix) return;
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) {
      inflight.delete(key);
    }
  }
}

export function cacheClear() {
  store.clear();
  inflight.clear();
}

/**
 * Fetches via in-memory cache and deduplicates concurrent in-flight requests
 * for the same key.
 */
export async function cacheFetch(key, fetcher, ttlSeconds = 60, forceRefresh = false) {
  if (!forceRefresh && key) {
    const cached = cacheGet(key);
    if (cached !== null) {
      return cached;
    }
    if (inflight.has(key)) {
      return inflight.get(key);
    }
  }

  const promise = (async () => {
    try {
      const result = await fetcher();
      if (key && result !== null && result !== undefined) {
        cacheSet(key, result, ttlSeconds);
      }
      return result;
    } finally {
      if (key) {
        inflight.delete(key);
      }
    }
  })();

  if (key) {
    inflight.set(key, promise);
  }
  return promise;
}
