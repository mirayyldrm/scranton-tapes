/**
 * Secrets the visitor has found (ids from utils/secrets.js), kept in localStorage.
 * Each feature calls markSecretFound() when it happens; the Home checklist reads the store.
 */
import { STORAGE_KEYS } from '../utils/constants'
import { markSecret, parseFound } from '../utils/secrets'
import { createLocalStore } from './localStore'

export const secretsStore = createLocalStore(STORAGE_KEYS.secrets, { initial: [], parse: parseFound })

/** Marks a secret as found. Calling it again for the same secret does nothing. */
export function markSecretFound(id) {
  secretsStore.set((found) => markSecret(found, id))
}

/** Empties the list (nothing happens when it is already empty). */
export function resetSecrets() {
  secretsStore.set((found) => (found.length === 0 ? found : []))
}
