/**
 * Site themes. Exactly one is active at a time: the normal office look, Halloween mode or
 * "Dunder Mifflin Infinity" (Ryan's early-2000s website relaunch). Pure helpers only;
 * services/themeStore.js keeps the choice in localStorage.
 */

export const THEMES = ['office', 'halloween', 'infinity']
export const DEFAULT_THEME = 'office'

/** Any stored value becomes a valid theme (unknown or corrupted values fall back to the office). */
export function resolveTheme(value) {
  return THEMES.includes(value) ? value : DEFAULT_THEME
}

/**
 * Theme after pressing a theme button. The themes exclude each other: pressing another
 * theme switches to it, pressing the active one goes back to the office look.
 */
export function nextTheme(current, requested) {
  const target = resolveTheme(requested)
  return resolveTheme(current) === target ? DEFAULT_THEME : target
}

function parseJson(raw) {
  try {
    return raw == null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

/**
 * Reads the saved theme, upgrading the old Halloween switch. Before the theme system the
 * site stored a boolean under its own key; `true` there means the visitor chose Halloween.
 * A theme saved under the new key always wins.
 *
 * @param {string|null} storedTheme raw localStorage value of the new key
 * @param {string|null} legacyHalloween raw localStorage value of the old boolean key
 */
export function migrateThemePreference(storedTheme, legacyHalloween) {
  const theme = parseJson(storedTheme)
  if (THEMES.includes(theme)) return theme
  return parseJson(legacyHalloween) === true ? 'halloween' : DEFAULT_THEME
}
