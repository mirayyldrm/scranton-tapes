/**
 * Tiny shared stores backed by localStorage, for small user state that several components
 * show at the same time (the theme, watched episodes, found secrets, the visitor counter).
 *
 * Unlike hooks/useLocalStorage (one private copy per component), every component reading a
 * store sees the same value and re-renders when it changes. Changes made in another tab
 * arrive through the `storage` event. If localStorage is blocked, the store quietly keeps
 * its value in memory for this page load.
 *
 * React reads a store with hooks/useLocalStore (useSyncExternalStore).
 */

function getStorage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null // e.g. blocked by privacy settings
  }
}

/** Raw string for a key, or null when missing or unreadable. */
export function readRaw(key) {
  try {
    return getStorage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

/** Writes a raw string; returns false when storage is unavailable or full. */
export function writeRaw(key, value) {
  try {
    const storage = getStorage()
    if (!storage) return false
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function removeRaw(key) {
  try {
    getStorage()?.removeItem(key)
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

function parseJson(raw) {
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined // corrupted value: parse() turns it into the initial value
  }
}

/**
 * @template T
 * @param {string} key localStorage key
 * @param {{ initial: T, parse?: (value: unknown, initial: T) => T }} options
 *   `parse` validates what was stored (it receives `undefined` when nothing was) and must
 *   return a valid value, so old or hand-edited data can never break a page.
 * @returns {{ getSnapshot: () => T, subscribe: (listener: () => void) => () => void,
 *            set: (next: T | ((current: T) => T)) => void }}
 */
export function createLocalStore(key, { initial, parse = (value, fallback) => value ?? fallback }) {
  let savedRaw = readRaw(key) // the stored string `state` was built from
  let state = parse(parseJson(savedRaw), initial)
  const listeners = new Set()

  /**
   * Re-reads the stored value if it changed behind this store's back (another tab).
   * When storage is blocked it always reads null, so the in-memory value is kept.
   * @returns {boolean} whether the value changed
   */
  function refresh() {
    const raw = readRaw(key)
    if (raw === savedRaw) return false
    savedRaw = raw
    state = parse(parseJson(raw), initial)
    return true
  }

  const emit = () => {
    for (const listener of listeners) listener()
  }

  // Another tab changed (or cleared, key === null) the same storage.
  function onStorage(event) {
    if (event.key !== key && event.key !== null) return
    if (refresh()) emit()
  }

  return {
    getSnapshot: () => state,

    subscribe(listener) {
      listeners.add(listener)
      if (listeners.size === 1 && typeof window !== 'undefined') {
        // Nobody was listening for `storage` events until now: catch up first
        // (React reads the snapshot again right after subscribing).
        refresh()
        window.addEventListener('storage', onStorage)
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
      }
    },

    /** Replaces the value (or derives it from the current one). Same value: nothing happens. */
    set(next) {
      // Without listeners no `storage` events arrived; another tab may have written since.
      if (listeners.size === 0) refresh()
      const value = typeof next === 'function' ? next(state) : next
      if (Object.is(value, state)) return
      state = value
      const raw = JSON.stringify(value)
      if (writeRaw(key, raw)) savedRaw = raw
      emit()
    },
  }
}
