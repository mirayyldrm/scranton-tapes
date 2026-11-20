/**
 * Shared, app-wide state for The Office API season data (IMDb ratings, votes, credits).
 *
 * - Starts with whatever is already in localStorage (cached for 7 days), so returning
 *   visitors get ratings instantly.
 * - Pages ask for the seasons they need with requestOfficeSeasons(); requests go through
 *   the Office API queue (one at a time, spaced out for the rate limit).
 * - startOfficePrefetch() warms the cache in the background: whenever the browser is idle it
 *   fetches one missing season, then waits for the next idle moment. Because only one
 *   prefetch request is queued at a time, a season a page needs waits behind at most one.
 * - React components read it through useSyncExternalStore (see hooks/useOfficeSeasons).
 */
import { OFFICE_SEASON_COUNT } from '../utils/constants'
import { getSeasonDetails, peekSeasonDetails, resetOfficeOutage } from './officeApi'

export const ALL_OFFICE_SEASONS = Array.from({ length: OFFICE_SEASON_COUNT }, (_, index) => index + 1)

function createInitialState() {
  const bySeason = {}
  for (const season of ALL_OFFICE_SEASONS) {
    const cached = peekSeasonDetails(season)
    if (cached) bySeason[season] = cached
  }
  return { bySeason, loading: [], failed: [] }
}

/** Immutable snapshot: replaced (never mutated) on every change, as useSyncExternalStore requires. */
let state = createInitialState()
const listeners = new Set()
let prefetchStarted = false

function update(changes) {
  state = { ...state, ...changes }
  for (const listener of listeners) listener()
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  return state
}

function isLoadedOrLoading(season) {
  return Boolean(state.bySeason[season]) || state.loading.includes(season)
}

function loadSeason(season) {
  update({ loading: [...state.loading, season], failed: state.failed.filter((value) => value !== season) })
  return getSeasonDetails(season).then(
    (episodes) =>
      update({
        bySeason: { ...state.bySeason, [season]: episodes },
        loading: state.loading.filter((value) => value !== season),
      }),
    () =>
      update({
        loading: state.loading.filter((value) => value !== season),
        failed: [...state.failed, season],
      }),
  )
}

/**
 * Makes sure the given seasons are loaded (or loading).
 * Seasons that failed before are skipped unless `retryFailed` is true.
 */
export function requestOfficeSeasons(seasons = ALL_OFFICE_SEASONS, { retryFailed = false } = {}) {
  if (retryFailed) resetOfficeOutage()
  for (const season of seasons) {
    if (!ALL_OFFICE_SEASONS.includes(season)) continue // e.g. /seasons/12: nothing to ask for
    if (isLoadedOrLoading(season)) continue
    if (state.failed.includes(season) && !retryFailed) continue
    loadSeason(season)
  }
}

function whenIdle(callback) {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(callback, { timeout: 4000 })
  else setTimeout(callback, 600)
}

function nextMissingSeason() {
  return ALL_OFFICE_SEASONS.find((season) => !isLoadedOrLoading(season) && !state.failed.includes(season))
}

function prefetchNext() {
  if (nextMissingSeason() === undefined) return
  whenIdle(() => {
    const season = nextMissingSeason() // re-check: a page may have requested it meanwhile
    if (season !== undefined) loadSeason(season).finally(prefetchNext)
  })
}

/** Starts the background prefetch once per page load (later calls do nothing). */
export function startOfficePrefetch() {
  if (prefetchStarted) return
  prefetchStarted = true
  prefetchNext()
}
