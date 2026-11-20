import { Outlet, ScrollRestoration } from 'react-router'
import { useHalloween } from '../../hooks/useHalloween'
import Footer from './Footer'
import Navbar from './Navbar'
import OfficeSyncIndicator from './OfficeSyncIndicator'
import PageTransition from './PageTransition'
import ViewfinderOverlay from './ViewfinderOverlay'

/**
 * Shared page frame: skip link, navbar, animated page area, footer and the camera viewfinder.
 * data-theme switches the colour tokens for Halloween mode (see index.css).
 */
export default function Layout() {
  const { isHalloween } = useHalloween()

  return (
    <div data-theme={isHalloween ? 'halloween' : 'office'} className="flex min-h-dvh flex-col bg-paper text-ink">
      <a
        href="#main"
        className="sr-only z-[60] rounded-sm bg-corporate px-3 py-2 font-mono text-sm text-on-corporate focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to footage
      </a>

      <Navbar />

      {/* overflow-x-clip: the focus-pull's slight zoom must not cause a horizontal scrollbar */}
      <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip focus:outline-none">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <Footer />
      <ViewfinderOverlay>
        <OfficeSyncIndicator />
      </ViewfinderOverlay>
      <ScrollRestoration />
    </div>
  )
}
