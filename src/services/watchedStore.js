/**
 * Episodes the visitor marked as watched (TVMaze ids), kept in localStorage.
 * Shared by the episode page button, the archive progress and the Casino Night filter.
 */
import { STORAGE_KEYS } from '../utils/constants'
import { parseWatched, toggleWatched } from '../utils/watched'
import { createLocalStore } from './localStore'

export const watchedStore = createLocalStore(STORAGE_KEYS.watched, { initial: [], parse: parseWatched })

export function toggleWatchedEpisode(id) {
  watchedStore.set((ids) => toggleWatched(ids, id))
}
