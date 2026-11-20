import { useMemo } from 'react'
import { toggleWatchedEpisode, watchedStore } from '../services/watchedStore'
import { useLocalStore } from './useLocalStore'

/**
 * The visitor's watched list.
 * @returns {{ watchedIds: number[], isWatched: (id: number) => boolean, toggleWatched: (id: number) => void }}
 */
export function useWatched() {
  const watchedIds = useLocalStore(watchedStore)
  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds])
  return { watchedIds, isWatched: (id) => watchedSet.has(id), toggleWatched: toggleWatchedEpisode }
}
