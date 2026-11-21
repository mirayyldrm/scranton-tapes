import { useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { markSecretFound } from '../../services/secretsStore'
import { SHOW_ID } from '../../utils/constants'
import { textLinkStyles } from '../../utils/styles'
import Modal from './Modal'

const BUILT_WITH = [
  ['React 19', 'function components and hooks'],
  ['React Router', 'client-side routing'],
  ['Tailwind CSS v4', 'every pixel of styling'],
  ['Vite', 'dev server and build'],
  ['fetch', 'with a home-made cache, queue and retry layer'],
  ['Hand-drawn SVG', 'every chart, no chart library'],
  ['IBM Plex & Caveat', 'typefaces from Google Fonts'],
]

/** The hidden credits screen behind the Jell-O. */
function Credits() {
  return (
    <div className="space-y-6 text-center motion-safe:animate-reveal">
      <div>
        <p className="font-hand text-4xl text-ink">The Scranton Tapes</p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.3em] text-ink-soft">End credits</p>
      </div>

      <section>
        <h3 className="font-mono text-[11px] uppercase tracking-[0.3em] text-ink-soft">Footage &amp; data</h3>
        <p className="mt-2">
          <a href={`https://www.tvmaze.com/shows/${SHOW_ID}/the-office`} target="_blank" rel="noreferrer" className={textLinkStyles}>
            TVMaze
          </a>{' '}
          · shows, episodes, people ·{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className={textLinkStyles}>
            CC BY-SA 4.0
          </a>
        </p>
        <p className="mt-1">
          <a href="https://officeapi.akashrajpurohit.com" target="_blank" rel="noreferrer" className={textLinkStyles}>
            The Office API
          </a>{' '}
          by Akash Rajpurohit · quotes, IMDb ratings, credits
        </p>
      </section>

      <section>
        <h3 className="font-mono text-[11px] uppercase tracking-[0.3em] text-ink-soft">Built with</h3>
        <dl className="mt-2 space-y-1">
          {BUILT_WITH.map(([tool, role]) => (
            <div key={tool}>
              <dt className="inline font-semibold">{tool}</dt>
              <dd className="inline text-ink-soft"> · {role}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="font-mono text-[11px] uppercase tracking-[0.3em] text-ink-soft">Directed, written &amp; coded by</h3>
        <p className="mt-2 text-xl font-bold">Miray Yıldırım</p>
        <p className="text-sm text-ink-soft">SE 3355 Web Programming · Midterm Project · 2026</p>
      </section>

      <p className="text-sm italic text-ink-soft">
        No staplers were harmed in the making of this archive. One was mildly inconvenienced.
      </p>
    </div>
  )
}

/**
 * Easter egg: a stapler suspended in a block of Jell-O. Clicking it makes the Jell-O wobble,
 * then opens the hidden credits screen. With reduced motion the credits open right away.
 */
export default function JelloStapler() {
  const reducedMotion = useReducedMotion()
  const [wobbling, setWobbling] = useState(false)
  const [creditsOpen, setCreditsOpen] = useState(false)

  function openCredits() {
    setCreditsOpen(true)
    markSecretFound('jello')
  }

  function handleClick() {
    if (reducedMotion) openCredits()
    else setWobbling(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        onAnimationEnd={() => {
          setWobbling(false)
          openCredits()
        }}
        title="Is that… a stapler?"
        aria-label="Inspect the Jell-O on Dwight's desk"
        className={`group relative h-14 w-20 origin-bottom rounded-[10px] border-2 border-postit bg-postit/60 shadow-[inset_0_6px_10px_rgba(255,255,255,0.55),0_6px_10px_-6px_rgba(0,0,0,0.4)] ${
          wobbling ? 'animate-jelly' : 'hover:-rotate-2'
        }`}
      >
        {/* The stapler, suspended mid-block */}
        <svg aria-hidden="true" viewBox="0 0 60 30" className="absolute left-1/2 top-1/2 w-12 -translate-x-1/2 -translate-y-1/2 opacity-80">
          <rect x="6" y="20" width="48" height="5" rx="2" fill="#3b3f45" />
          <path d="M8 18 L50 12 Q54 12 54 15 L54 18 Z" fill="#c4473a" />
          <circle cx="10" cy="19" r="2.5" fill="#3b3f45" />
        </svg>
        <span aria-hidden="true" className="absolute left-2 top-1.5 h-2 w-6 rounded-full bg-white/60" />
      </button>

      <Modal open={creditsOpen} onClose={() => setCreditsOpen(false)} title="Credits">
        <Credits />
      </Modal>
    </>
  )
}
