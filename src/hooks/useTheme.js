import { themeStore, toggleTheme } from '../services/themeStore'
import { useLocalStore } from './useLocalStore'

/**
 * The active site theme and the switch for the navbar buttons.
 * @returns {{ theme: 'office'|'halloween'|'infinity', isHalloween: boolean, isInfinity: boolean,
 *            toggleTheme: (theme: string) => void }}
 */
export function useTheme() {
  const theme = useLocalStore(themeStore)
  return { theme, isHalloween: theme === 'halloween', isInfinity: theme === 'infinity', toggleTheme }
}
