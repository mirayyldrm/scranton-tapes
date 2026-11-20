import { useCallback, useMemo } from 'react'
import { ThemeContext } from '../../hooks/themeContext'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import { STORAGE_KEYS } from '../../utils/constants'

/**
 * Provides the Halloween mode switch to the whole app and remembers the choice in localStorage.
 * The Layout reads it to set data-theme="halloween", which swaps the CSS colour tokens.
 */
export default function HalloweenProvider({ children }) {
  const [isHalloween, setIsHalloween] = useLocalStorage(STORAGE_KEYS.halloween, false)
  const toggleHalloween = useCallback(() => setIsHalloween((value) => !value), [setIsHalloween])
  const value = useMemo(() => ({ isHalloween, toggleHalloween }), [isHalloween, toggleHalloween])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
