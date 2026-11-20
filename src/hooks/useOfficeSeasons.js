import { useEffect, useSyncExternalStore } from 'react'
import {
  ALL_OFFICE_SEASONS,
  getSnapshot,
  requestOfficeSeasons,
  subscribe,
} from '../services/officeSeasonStore'

/**
 * Office API data (IMDb ratings, votes, directors, writers) for the given seasons.
 * Re-renders as each season arrives, so pages can show progress and fill in ratings.
 *
 * @param {number[]} [seasons] season numbers the page needs (default: all nine)
 * @returns {{ bySeason: Record<number, object[]>, loaded: number, failed: number, total: number,
 *            done: boolean, available: boolean, unavailable: boolean, retry: () => void }}
 *   `unavailable` = everything finished and nothing could be loaded: hide Office-only UI.
 */
export function useOfficeSeasons(requested = ALL_OFFICE_SEASONS) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)
  const seasons = requested.filter((season) => ALL_OFFICE_SEASONS.includes(season))
  const seasonsKey = seasons.join(',')

  useEffect(() => {
    requestOfficeSeasons(seasonsKey.split(',').filter(Boolean).map(Number))
  }, [seasonsKey])

  const loaded = seasons.filter((season) => snapshot.bySeason[season]).length
  const failed = seasons.filter((season) => snapshot.failed.includes(season)).length
  const total = seasons.length
  const done = loaded + failed === total

  return {
    bySeason: snapshot.bySeason,
    loaded,
    failed,
    total,
    done,
    available: loaded > 0,
    unavailable: done && loaded === 0,
    retry: () => requestOfficeSeasons(seasons, { retryFailed: true }),
  }
}

/** App-wide sync status for the viewfinder: "Syncing IMDb tapes 4/9". */
export function useOfficeSyncStatus() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)
  return {
    loaded: Object.keys(snapshot.bySeason).length,
    total: ALL_OFFICE_SEASONS.length,
    failed: snapshot.failed.length,
    running: snapshot.loading.length > 0,
  }
}
