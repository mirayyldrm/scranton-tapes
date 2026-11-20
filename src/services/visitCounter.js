/**
 * Old-school hit counter for Dunder Mifflin Infinity mode. main.jsx calls recordVisit()
 * once per full page load (before React renders, so StrictMode cannot count twice).
 * Moving between pages inside the app is not a new visit.
 */
import { STORAGE_KEYS } from '../utils/constants'
import { parseCount } from '../utils/infinity'
import { createLocalStore } from './localStore'

export const visitStore = createLocalStore(STORAGE_KEYS.visits, { initial: 0, parse: parseCount })

let recorded = false

export function recordVisit() {
  if (recorded) return
  recorded = true
  visitStore.set((count) => count + 1)
}
