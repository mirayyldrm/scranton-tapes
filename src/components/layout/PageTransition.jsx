import { useLocation } from 'react-router'

/**
 * "Focus pull" page transition: each new page starts blurry and racks into focus.
 * Keying the wrapper by pathname remounts it on navigation, which restarts the CSS animation.
 * Query-string changes (filters) keep the same key, so filtering does not re-animate the page.
 * motion-safe: means users who prefer reduced motion get no animation at all.
 */
export default function PageTransition({ children }) {
  const { pathname } = useLocation()

  return (
    <div key={pathname} className="motion-safe:animate-focus-pull">
      {children}
    </div>
  )
}
