import { Link } from 'react-router'
import { useTheme } from '../../hooks/useTheme'
import { SHOW_ID } from '../../utils/constants'
import { textLinkStyles } from '../../utils/styles'
import { InfinityFooterBand } from './InfinityChrome'

/**
 * Site footer with the required data attributions:
 * TVMaze data is CC BY-SA licensed, and The Office API gets a thank-you link.
 * Infinity mode adds its under-construction band and visitor counter on top.
 */
export default function Footer() {
  const { isInfinity } = useTheme()
  return (
    <footer className="mt-16 border-t border-rule bg-paper-dim">
      {isInfinity && <InfinityFooterBand />}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-24 pt-10 text-sm text-ink-soft sm:px-6 md:grid-cols-3">
        <section aria-labelledby="footer-archive">
          <h2 id="footer-archive" className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            The Scranton Tapes
          </h2>
          <p className="mt-3 max-w-xs">
            An unofficial fan wiki for <em>The Office</em> (US), presented as the documentary crew&apos;s footage
            archive from Dunder Mifflin Paper Company, Scranton branch.
          </p>
          <p className="mt-3">
            <Link to="/episodes" className={textLinkStyles}>
              Browse the footage
            </Link>
          </p>
        </section>

        <section aria-labelledby="footer-sources">
          <h2 id="footer-sources" className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            Sources &amp; credits
          </h2>
          <ul className="mt-3 space-y-2">
            <li>
              Show, episode and people data from{' '}
              <a href={`https://www.tvmaze.com/shows/${SHOW_ID}/the-office`} className={textLinkStyles} target="_blank" rel="noreferrer">
                TVMaze
              </a>
              , licensed under{' '}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" className={textLinkStyles} target="_blank" rel="noreferrer">
                CC BY-SA 4.0
              </a>
              .
            </li>
            <li>
              Quotes, IMDb ratings and episode credits: thank you,{' '}
              <a href="https://officeapi.akashrajpurohit.com" className={textLinkStyles} target="_blank" rel="noreferrer">
                The Office API
              </a>{' '}
              by Akash Rajpurohit.
            </li>
          </ul>
        </section>

        <section aria-labelledby="footer-about">
          <h2 id="footer-about" className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-ink">
            About
          </h2>
          <p className="mt-3">
            Made by <span className="font-semibold text-ink">Miray Yıldırım</span> for SE 3355 Web Programming.
          </p>
          <p className="mt-2 text-xs">
            Not affiliated with NBC or the show&apos;s producers. All photos are provided by the APIs above.
          </p>
        </section>
      </div>
    </footer>
  )
}
