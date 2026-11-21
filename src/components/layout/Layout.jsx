import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useTheme } from '../../hooks/useTheme'
import { markSecretFound } from '../../services/secretsStore'
import { addWuphfs, createWuphfBatch } from '../../utils/wuphf'

/** How long the parkour tricks last (longest card delay + animation, with a little spare). */
const PARKOUR_MS = 2000
import Footer from './Footer'
import { InfinityTicker } from './InfinityChrome'
import Navbar from './Navbar'
import ParkourShout from './ParkourShout'
import OfficeSyncIndicator from './OfficeSyncIndicator'
import PageTransition from './PageTransition'
import ViewfinderOverlay from './ViewfinderOverlay'
import { WuphfButton, WuphfToasts } from './Wuphf'

/**
 * Shared page frame: skip link, navbar, animated page area, footer, the camera viewfinder
 * and the WUPHF notification stack. data-theme switches the colour tokens of the active
 * theme (office, Halloween or Dunder Mifflin Infinity, which also adds its news ticker);
 * data-parkour="on" makes every .parkour-item card do its tricks (see index.css).
 */
export default function Layout() {
  const { theme, isInfinity } = useTheme()
  const [wuphfs, setWuphfs] = useState([])
  const [parkour, setParkour] = useState(false)
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const lastPathname = useRef(pathname)

  // After client-side navigation, move keyboard/screen-reader focus to the new page content
  // (a full page load would do this by itself). Nothing happens on the first page.
  useEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  // PARKOUR! (voice command or button): a new trigger while it runs is ignored.
  const startParkour = () => {
    setParkour(true)
    markSecretFound('parkour')
  }
  useEffect(() => {
    if (!parkour) return undefined
    const timer = setTimeout(() => setParkour(false), PARKOUR_MS)
    return () => clearTimeout(timer)
  }, [parkour])

  const sendWuphf = () => {
    setWuphfs((current) => addWuphfs(current, createWuphfBatch()))
    markSecretFound('wuphf')
  }
  const dismissWuphf = (id) => setWuphfs((current) => current.filter((item) => item.id !== id))

  return (
    <div
      data-theme={theme}
      data-parkour={parkour ? 'on' : undefined}
      className="flex min-h-dvh flex-col bg-paper text-ink infinity:tiles"
    >
      <a
        href="#main"
        className="sr-only z-[60] rounded-sm bg-corporate px-3 py-2 font-mono text-sm text-on-corporate focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to footage
      </a>

      <Navbar actions={<WuphfButton onWuphf={sendWuphf} />} onParkour={startParkour} />
      {isInfinity && <InfinityTicker />}

      {/* overflow-x-clip: the focus-pull's slight zoom must not cause a horizontal scrollbar */}
      <main ref={mainRef} id="main" tabIndex={-1} className="flex-1 overflow-x-clip focus:outline-none">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <Footer />
      <WuphfToasts items={wuphfs} onDismiss={dismissWuphf} onDismissAll={() => setWuphfs([])} />
      {parkour && <ParkourShout />}
      <p role="status" className="sr-only">
        {parkour ? 'Parkour!' : ''}
      </p>
      <ViewfinderOverlay>
        <OfficeSyncIndicator />
      </ViewfinderOverlay>
      <ScrollRestoration />
    </div>
  )
}
