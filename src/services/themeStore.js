/**
 * The active site theme ('office' | 'halloween' | 'infinity'), saved in localStorage.
 * On the first load after the theme system was introduced, the old boolean Halloween
 * preference is converted once and its key removed.
 */
import { STORAGE_KEYS } from '../utils/constants'
import { DEFAULT_THEME, migrateThemePreference, nextTheme, resolveTheme } from '../utils/theme'
import { createLocalStore, readRaw, removeRaw, writeRaw } from './localStore'
import { markSecretFound } from './secretsStore'

function migrateLegacyPreference() {
  const legacy = readRaw(STORAGE_KEYS.legacyHalloween)
  if (legacy === null) return
  const theme = migrateThemePreference(readRaw(STORAGE_KEYS.theme), legacy)
  // Only drop the old key once the new one is safely written.
  if (writeRaw(STORAGE_KEYS.theme, JSON.stringify(theme))) removeRaw(STORAGE_KEYS.legacyHalloween)
}

migrateLegacyPreference()

export const themeStore = createLocalStore(STORAGE_KEYS.theme, {
  initial: DEFAULT_THEME,
  parse: (value) => resolveTheme(value),
})

/** Theme buttons call this: themes exclude each other, the active one switches back off. */
export function toggleTheme(requested) {
  themeStore.set((current) => nextTheme(current, requested))
  if (themeStore.getSnapshot() === 'infinity') markSecretFound('infinity')
}
