/**
 * Response cache shared by all API clients.
 *
 * Lookup order: in-memory Map -> Web Storage (session or local, with TTL) -> network.
 * Identical requests that are already in flight are merged into one ("in-flight dedupe").
 *
 * Cancellation: every caller passes its own AbortSignal. The real network request is only
 * aborted when *all* callers have cancelled, and even then one tick later. React StrictMode
 * mounts effects twice in development (mount -> cleanup -> mount); the second mount re-joins
 * the pending request before that tick, so the request is neither aborted nor sent twice.
 */

const STORAGE_PREFIX = 'scranton:v1:'

/** key -> { value, expiresAt } */
const memory = new Map()
/** key -> { promise, controller, subscribers, abortTimer } */
const inFlight = new Map()

/** 'memory' keeps a value only for the current page load (no Web Storage). */
function getStorage(kind) {
  if (kind === 'memory') return null
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null // storage can be blocked (private mode, sandboxed iframes)
  }
}

function readStorage(kind, key) {
  const storage = getStorage(kind)
  if (!storage) return null
  try {
    const raw = storage.getItem(STORAGE_PREFIX + key)
    if (!raw) return null
    const entry = JSON.parse(raw)
    if (typeof entry?.expiresAt !== 'number' || entry.expiresAt <= Date.now()) {
      storage.removeItem(STORAGE_PREFIX + key)
      return null
    }
    return entry
  } catch {
    return null
  }
}

function writeStorage(kind, key, entry) {
  const storage = getStorage(kind)
  if (!storage) return
  try {
    storage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry))
  } catch {
    // Quota exceeded or storage disabled: the value simply stays in memory.
  }
}

/**
 * Returns a cached value synchronously, or undefined. Never triggers a request.
 * @param {string} key
 * @param {'session'|'local'} [storageKind]
 */
export function peekCache(key, storageKind = 'session') {
  const hit = memory.get(key)
  if (hit && hit.expiresAt > Date.now()) return hit.value
  const stored = readStorage(storageKind, key)
  if (stored) {
    memory.set(key, stored)
    return stored.value
  }
  return undefined
}

/** True when a request for `key` is currently running. */
export function isInFlight(key) {
  return inFlight.has(key)
}

function createAbortError() {
  return new DOMException('The request was cancelled.', 'AbortError')
}

/** Registers one caller on an in-flight entry and returns that caller's own promise. */
function subscribe(key, entry, signal) {
  entry.subscribers += 1
  clearTimeout(entry.abortTimer)
  if (!signal) return entry.promise // e.g. background prefetch: never cancels

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      unsubscribe(key, entry)
      reject(createAbortError())
      return
    }
    const onAbort = () => {
      unsubscribe(key, entry)
      reject(createAbortError())
    }
    signal.addEventListener('abort', onAbort, { once: true })
    entry.promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

function unsubscribe(key, entry) {
  entry.subscribers -= 1
  if (entry.subscribers > 0) return
  // Defer the abort by one tick so a StrictMode re-mount can re-join the request.
  entry.abortTimer = setTimeout(() => {
    if (entry.subscribers === 0 && inFlight.get(key) === entry) {
      inFlight.delete(key)
      entry.controller.abort()
    }
  }, 0)
}

/**
 * Returns the cached value for `key`, or runs `loader` once and caches its result.
 *
 * @param {string} key                         unique cache key (e.g. "tvmaze:/shows/526")
 * @param {(signal: AbortSignal) => Promise<any>} loader  performs the actual request
 * @param {object} options
 * @param {number} options.ttl                 lifetime in milliseconds
 * @param {'session'|'local'|'memory'} [options.storage] where to persist the value
 * @param {AbortSignal} [options.signal]       this caller's cancellation signal
 */
export function cachedRequest(key, loader, { ttl, storage = 'session', signal } = {}) {
  const cached = peekCache(key, storage)
  if (cached !== undefined) return Promise.resolve(cached)

  let entry = inFlight.get(key)
  if (!entry) {
    const controller = new AbortController()
    entry = { controller, subscribers: 0, abortTimer: null, promise: null }
    const current = entry
    entry.promise = loader(controller.signal).then(
      (value) => {
        const record = { value, expiresAt: Date.now() + ttl }
        memory.set(key, record)
        writeStorage(storage, key, record)
        if (inFlight.get(key) === current) inFlight.delete(key)
        return value
      },
      (error) => {
        // Errors are never cached, so "Retry" always performs a fresh request.
        if (inFlight.get(key) === current) inFlight.delete(key)
        throw error
      },
    )
    // Avoid "unhandled rejection" noise when every subscriber has already left.
    entry.promise.catch(() => {})
    inFlight.set(key, entry)
  }
  return subscribe(key, entry, signal)
}

/** Clears the in-memory layer. Used by tests. */
export function clearMemoryCache() {
  memory.clear()
  inFlight.clear()
}
