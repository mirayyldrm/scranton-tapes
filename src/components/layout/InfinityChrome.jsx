import { useMemo, useState, useSyncExternalStore } from 'react'
import { useLocalStore } from '../../hooks/useLocalStore'
import { useCast, useEpisodes, useSeasons } from '../../hooks/useShowData'
import { getSnapshot, subscribe } from '../../services/officeSeasonStore'
import { visitStore } from '../../services/visitCounter'
import { buildAnnouncements, formatCounter } from '../../utils/infinity'

/**
 * Scrolling news ticker under the navbar (a CSS animation, not <marquee>). The text is
 * written twice so the loop never jumps; the second copy is hidden from screen readers.
 * It pauses on hover, while it has keyboard focus and with the Pause button (WCAG 2.2.2).
 * With reduced motion it does not move at all and simply wraps as normal text.
 */
export function InfinityTicker() {
  const episodes = useEpisodes()
  const seasons = useSeasons()
  const cast = useCast()
  const { bySeason } = useSyncExternalStore(subscribe, getSnapshot)
  const [paused, setPaused] = useState(false)

  const text = useMemo(
    () =>
      buildAnnouncements({ episodes: episodes.data, seasons: seasons.data, cast: cast.data, officeBySeason: bySeason }).join(
        '  ★  ',
      ),
    [episodes.data, seasons.data, cast.data, bySeason],
  )
  // Roughly the same reading speed however long the news is.
  const duration = `${Math.max(25, Math.round(text.length / 8))}s`
  const copyClass = 'whitespace-nowrap pr-16 text-sm'

  return (
    <section aria-label="Dunder Mifflin Infinity news" className="group border-b-2 border-corporate bg-[#ffffcc] text-ink">
      <div className="mx-auto flex max-w-7xl items-stretch">
        <p className="flex shrink-0 items-center bg-rec px-2 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
          News
        </p>
        <div className="min-w-0 flex-1 overflow-hidden py-1.5">
          <div
            // The pause classes are !important: the animate- shorthand would otherwise reset them.
            className={`flex w-max motion-safe:animate-marquee group-hover:[animation-play-state:paused]! group-focus-within:[animation-play-state:paused]! motion-reduce:w-auto ${
              paused ? '[animation-play-state:paused]!' : ''
            }`}
            style={{ animationDuration: duration }}
          >
            <p className={`${copyClass} pl-3 motion-reduce:whitespace-normal motion-reduce:pr-3`}>{text}</p>
            <p aria-hidden="true" className={`${copyClass} motion-reduce:hidden`}>
              {text}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
          className="bevel m-1 shrink-0 bg-[#d4d0c8] px-2 text-xs font-bold text-[#111111] motion-reduce:hidden"
        >
          {paused ? 'Play' : 'Pause'}
          <span className="sr-only"> the news ticker</span>
        </button>
      </div>
    </section>
  )
}

/** Hit counter digits, styled like an early-2000s odometer. */
function VisitorCounter() {
  const visits = useLocalStore(visitStore)
  return (
    <p className="flex flex-wrap items-center gap-2 text-ink">
      <span>You are visitor number</span>
      <span className="sr-only">{visits}</span>
      <span aria-hidden="true" className="flex gap-0.5">
        {formatCounter(visits).map((digit, index) => (
          <span
            key={index}
            className="grid h-7 w-5 place-items-center bg-[#111111] font-mono text-base font-bold text-[#39ff14]"
          >
            {digit}
          </span>
        ))}
      </span>
    </p>
  )
}

/** Footer band in Infinity mode: under-construction tape, visitor counter, screen advice. */
export function InfinityFooterBand() {
  return (
    <div className="border-b border-rule">
      <div className="construction-stripes px-4 py-2">
        <p className="mx-auto w-fit bg-[#ffd400] px-3 py-1 text-center text-sm font-bold text-[#111111]">
          <span aria-hidden="true">🚧 </span>
          Under construction: Ryan is still adding features.
          <span aria-hidden="true"> 🚧</span>
        </p>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 text-sm sm:px-6">
        <VisitorCounter />
        <p className="text-ink-soft">Best viewed at 800x600 in any web browser.</p>
      </div>
    </div>
  )
}
