import { useSyncExternalStore } from 'react'

/**
 * Current value of a store made with services/localStore (createLocalStore).
 * Every component using the same store re-renders together when it changes.
 */
export function useLocalStore(store) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
