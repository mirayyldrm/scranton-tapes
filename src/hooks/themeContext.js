import { createContext } from 'react'

/**
 * Holds the Halloween mode switch. Provided by components/layout/HalloweenProvider,
 * read with hooks/useHalloween.
 * @type {import('react').Context<{ isHalloween: boolean, toggleHalloween: () => void }>}
 */
export const ThemeContext = createContext({ isHalloween: false, toggleHalloween: () => {} })
