import { useContext } from 'react'
import { ThemeContext } from './themeContext'

/** Returns `{ isHalloween, toggleHalloween }` from the nearest HalloweenProvider. */
export function useHalloween() {
  return useContext(ThemeContext)
}
