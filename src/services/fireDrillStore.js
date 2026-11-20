/**
 * Best Fire Drill times in milliseconds, kept in localStorage per mode
 * (camera vs. mouse/finger/keyboard, since they are very different games).
 */
import { STORAGE_KEYS } from '../utils/constants'
import { parseBestTimes } from '../utils/smoke'
import { createLocalStore } from './localStore'

export const fireDrillStore = createLocalStore(STORAGE_KEYS.fireDrillBest, {
  initial: { camera: null, pointer: null },
  parse: parseBestTimes,
})
