import { useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useHalloween } from '../../hooks/useHalloween'
import { NAV_LINKS } from '../../utils/constants'

const linkBase =
  'rounded-sm px-2.5 py-1.5 font-mono text-[13px] font-medium uppercase tracking-wide transition-colors'

function navLinkClass({ isActive }) {
  return isActive
    ? `${linkBase} bg-corporate text-on-corporate`
    : `${linkBase} text-ink-soft hover:bg-fluorescent hover:text-ink`
}

/** Toggle for Halloween mode. aria-pressed tells screen readers whether it is on. */
function HalloweenToggle() {
  const { isHalloween, toggleHalloween } = useHalloween()
  return (
    <button
      type="button"
      onClick={toggleHalloween}
      aria-pressed={isHalloween}
      aria-label="Halloween mode"
      title={isHalloween ? 'Turn off Halloween mode' : 'Turn on Halloween mode'}
      className={`grid h-9 w-9 place-items-center rounded-full border text-lg transition ${
        isHalloween ? 'border-corporate bg-corporate/20' : 'border-rule hover:bg-fluorescent'
      }`}
    >
      <span aria-hidden="true">🎃</span>
    </button>
  )
}

/**
 * Top navigation bar. Shows every section inline from 1280px; below that the links move
 * into a toggleable menu. The menu closes on navigation and on Escape.
 * `actions` lets the Layout add extra buttons (e.g. WUPHF) next to the Halloween toggle.
 */
export default function Navbar({ actions }) {
  const { pathname } = useLocation()
  // The menu is "open for" a specific path, so navigating anywhere closes it automatically.
  const [menuOpenFor, setMenuOpenFor] = useState(null)
  const isMenuOpen = menuOpenFor === pathname
  const menuButtonRef = useRef(null)

  function closeMenu() {
    setMenuOpenFor(null)
    menuButtonRef.current?.focus()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper-dim/95 backdrop-blur supports-[backdrop-filter]:bg-paper-dim/85">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link to="/" className="group mr-auto flex min-w-0 items-center gap-2.5 rounded-sm">
          <span
            aria-hidden="true"
            className="grid h-8 w-10 shrink-0 place-items-center rounded-[3px] bg-ink font-mono text-[10px] font-semibold tracking-wider text-paper sm:w-11"
          >
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-rec" />
              VHS
            </span>
          </span>
          <span className="leading-tight">
            <span className="block font-mono text-[13px] font-semibold uppercase leading-tight tracking-[0.08em] text-ink group-hover:text-corporate sm:whitespace-nowrap sm:text-sm sm:tracking-[0.18em]">
              The Scranton Tapes
            </span>
            <span className="hidden text-xs text-ink-soft sm:block">Dunder Mifflin · Scranton Branch archive</span>
          </span>
        </Link>

        <ul className="hidden items-center gap-1 xl:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className={navLinkClass}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          {actions}
          <HalloweenToggle />
          <button
            ref={menuButtonRef}
            type="button"
            className="grid h-9 w-9 place-items-center rounded-sm border border-rule xl:hidden"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpenFor(isMenuOpen ? null : pathname)}
          >
            <span aria-hidden="true" className="flex w-4 flex-col gap-[3px]">
              <span className={`h-0.5 bg-ink transition ${isMenuOpen ? 'translate-y-[5px] rotate-45' : ''}`} />
              <span className={`h-0.5 bg-ink transition ${isMenuOpen ? 'opacity-0' : ''}`} />
              <span className={`h-0.5 bg-ink transition ${isMenuOpen ? '-translate-y-[5px] -rotate-45' : ''}`} />
            </span>
          </button>
        </div>
      </nav>

      {isMenuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-rule xl:hidden"
          onKeyDown={(event) => event.key === 'Escape' && closeMenu()}
        >
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-4 sm:px-6">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={(state) => `${navLinkClass(state)} block`}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  )
}
