import { useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTheme } from '../../hooks/useTheme'
import { NAV_LINKS } from '../../utils/constants'
import { infinityToggleStyles } from '../../utils/styles'
import VoiceControl, { DoParkourButton } from './VoiceControl'

const linkBase =
  'rounded-sm px-2.5 py-1.5 font-mono text-[13px] font-medium uppercase tracking-wide transition-colors xl:px-2 infinity:font-sans infinity:text-sm infinity:normal-case infinity:tracking-normal'

function navLinkClass({ isActive }) {
  return isActive
    ? `${linkBase} bg-corporate text-on-corporate`
    : `${linkBase} text-ink-soft hover:bg-fluorescent hover:text-ink infinity:text-[#0000cc] infinity:underline infinity:underline-offset-2`
}

const THEME_BUTTONS = [
  { theme: 'halloween', icon: '🎃', label: 'Halloween mode' },
  { theme: 'infinity', icon: '∞', label: 'Dunder Mifflin Infinity mode' },
]

/**
 * The theme switches. Themes exclude each other: turning one on turns the other off,
 * pressing the active one returns to the office look. aria-pressed tells screen readers
 * which one is on.
 */
function ThemeToggles({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  return (
    <div role="group" aria-label="Site theme" className={`items-center gap-2 ${className}`}>
      {THEME_BUTTONS.map((button) => {
        const active = theme === button.theme
        return (
          <button
            key={button.theme}
            type="button"
            onClick={() => toggleTheme(button.theme)}
            aria-pressed={active}
            aria-label={button.label}
            title={active ? `Turn off ${button.label}` : `Turn on ${button.label}`}
            className={`grid h-9 w-9 place-items-center rounded-full border text-lg font-bold leading-none transition ${
              active ? 'border-corporate bg-corporate/20' : 'border-rule hover:bg-fluorescent'
            } ${infinityToggleStyles}`}
          >
            <span aria-hidden="true">{button.icon}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Top navigation bar. Shows every section inline from 1280px; below that the links move
 * into a toggleable menu. The menu closes on navigation and on Escape.
 * `actions` lets the Layout add extra buttons (e.g. WUPHF) next to the theme toggles.
 * The microphone (voice commands) shows only where speech recognition exists.
 * On phones (below 640px) the theme toggles and "Do parkour" move into the menu's
 * "Office tricks" row, so the bar never needs to scroll sideways.
 */
export default function Navbar({ actions, onParkour }) {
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
            {/* From 1280px the inline links and tricks need the room (the bar is never wider than 1280px): tighter title, no subtitle */}
            <span className="block font-mono text-[13px] font-semibold uppercase leading-tight tracking-[0.08em] text-ink group-hover:text-corporate sm:whitespace-nowrap sm:text-sm sm:tracking-[0.18em] xl:tracking-[0.08em]">
              The Scranton Tapes
            </span>
            <span className="hidden text-xs text-ink-soft sm:block xl:hidden">Dunder Mifflin · Scranton Branch archive</span>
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
          <VoiceControl onParkour={onParkour} />
          <div className="hidden sm:block">
            <DoParkourButton onParkour={onParkour} />
          </div>
          <ThemeToggles className="hidden sm:flex" />
          <button
            ref={menuButtonRef}
            type="button"
            className={`grid h-9 w-9 place-items-center rounded-sm border border-rule xl:hidden ${infinityToggleStyles}`}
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
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 border-t border-dashed border-rule px-4 py-3 sm:hidden">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">Office tricks</span>
            <div className="flex items-center gap-2">
              {/* Close the menu first, so the cards doing parkour are visible */}
              <DoParkourButton
                onParkour={() => {
                  setMenuOpenFor(null)
                  onParkour()
                }}
              />
              <ThemeToggles className="flex" />
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
