import { useRef, useState } from 'react'
import { LEVER_PULL_THRESHOLD, leverProgress } from '../../utils/casino'
import { buttonStyles } from '../../utils/styles'

/** Pixels the lever knob travels from rest to fully pulled. */
const LEVER_TRAVEL = 88
/** Height of one reel symbol in rem (matches h-16). */
const SYMBOL_REM = 4
const BULBS = Array.from({ length: 14 }, (_, index) => index)

const pad = (value) => String(value ?? '?').padStart(2, '0')

/** What each of the three reels shows for an episode: season, episode number, title. */
const REELS = [
  { label: 'Season', render: (episode) => `S${pad(episode.season)}`, placeholder: 'S??', className: 'font-mono text-xl font-bold sm:text-2xl' },
  { label: 'Episode', render: (episode) => `E${pad(episode.number)}`, placeholder: 'E??', className: 'font-mono text-xl font-bold sm:text-2xl' },
  {
    label: 'Title',
    render: (episode) => episode.name,
    placeholder: 'Pull the lever!',
    className: 'line-clamp-2 px-1 font-hand text-lg leading-5 sm:px-2 sm:text-2xl sm:leading-6',
  },
]

/** Row of marquee light bulbs; every other bulb blinks out of step (still with reduced motion). */
function Bulbs() {
  return (
    <div aria-hidden="true" className="flex justify-between px-1">
      {BULBS.map((index) => (
        <span
          key={index}
          className={`h-2 w-2 rounded-full bg-[#f6d860] shadow-[0_0_6px_#f6d860] motion-safe:animate-bulbs ${
            index % 2 ? '[animation-delay:600ms]' : ''
          }`}
        />
      ))}
    </div>
  )
}

/**
 * One reel window. While spinning, its strip of symbols scrolls up (CSS animation) and stops
 * on the last symbol, which is always the winner. `key={spin.id}` restarts the animation.
 */
function Reel({ reel, index, spin, onStopped }) {
  const strip = spin?.strips[index]
  return (
    <div className="h-16 overflow-hidden rounded-md border-2 border-[#b8862b] bg-[#f7f4ec] text-[#1d232b] shadow-[inset_0_8px_10px_-6px_rgba(0,0,0,0.45),inset_0_-8px_10px_-6px_rgba(0,0,0,0.45)]">
      {strip ? (
        <div
          key={spin.id}
          className="animate-reel-spin"
          style={{ '--reel-end': `-${(strip.length - 1) * SYMBOL_REM}rem`, animationDuration: `${1.1 + index * 0.45}s` }}
          onAnimationEnd={(event) => event.target === event.currentTarget && onStopped?.()}
        >
          {strip.map((episode, position) => (
            <div key={position} className="grid h-16 place-items-center text-center">
              <span className={reel.className}>{reel.render(episode)}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid h-16 place-items-center text-center">
          <span className={reel.className}>{reel.placeholder}</span>
        </div>
      )}
    </div>
  )
}

/**
 * The slot machine lever. Three ways to pull it:
 * - drag the knob down with a mouse or finger: letting go past 75% of the travel spins,
 *   anything less springs back;
 * - click or tap it;
 * - focus it and press Enter or Space (it is a real button).
 */
function Lever({ disabled, onPull }) {
  const [drag, setDrag] = useState(null) // { pointerId, startY, progress } while dragging
  const [kick, setKick] = useState(0) // bumps to replay the "pulled by click" animation
  // A drag already decided whether to spin, so the click that follows it must be ignored.
  const dragMoved = useRef(false)

  function handlePointerDown(event) {
    if (disabled || event.button !== 0) return
    // Keep receiving moves when the finger leaves the button (the event API, not DOM edits).
    event.currentTarget.setPointerCapture?.(event.pointerId)
    dragMoved.current = false
    setDrag({ pointerId: event.pointerId, startY: event.clientY, progress: 0 })
  }

  function handlePointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const progress = leverProgress(drag.startY, event.clientY, LEVER_TRAVEL)
    if (progress > 0.05) dragMoved.current = true
    setDrag({ ...drag, progress })
  }

  function handlePointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    if (drag.progress >= LEVER_PULL_THRESHOLD) onPull()
    setDrag(null)
  }

  function handleClick() {
    if (dragMoved.current) {
      dragMoved.current = false
      return
    }
    if (disabled) return
    setKick((value) => value + 1)
    onPull()
  }

  return (
    <button
      type="button"
      aria-label="Pull the lever"
      aria-disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDrag(null)}
      onClick={handleClick}
      style={{ '--lever-travel': `${LEVER_TRAVEL}px` }}
      className={`relative h-[136px] w-12 shrink-0 touch-none select-none rounded-full ${
        disabled ? 'cursor-not-allowed opacity-60' : drag ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Slot the lever slides in */}
      <span aria-hidden="true" className="absolute bottom-2 left-1/2 top-4 w-2.5 -translate-x-1/2 rounded-full bg-[#0f1318] shadow-inner" />
      {/* Knob: follows the finger while dragging, springs back when released */}
      <span
        key={kick}
        aria-hidden="true"
        className={`absolute left-1/2 top-0 grid -translate-x-1/2 place-items-center ${
          kick > 0 ? 'motion-safe:animate-lever-kick' : ''
        } ${drag ? '' : 'transition-transform duration-300 ease-out'}`}
        style={drag ? { transform: `translateY(${drag.progress * LEVER_TRAVEL}px)` } : undefined}
      >
        <span className="h-10 w-10 rounded-full border-2 border-[#7a1a14] bg-[#d23a2e] shadow-[inset_-4px_-6px_0_rgba(0,0,0,0.25),inset_4px_4px_0_rgba(255,255,255,0.35)]" />
        <span className="-mt-1 h-5 w-2 rounded-b-sm bg-[#b0b4ba]" />
      </span>
    </button>
  )
}

/**
 * Casino Night slot machine: sign, three reels (season, episode, title), lever and Spin button.
 * The machine itself is a physical prop, so it keeps fixed colours in every theme.
 *
 * @param {{ spin: { id: number, strips: object[][] }|null, spinning: boolean, canSpin: boolean,
 *           poolSize: number, onSpin: () => void, onStopped: () => void,
 *           children?: import('react').ReactNode }} props  children: shown under the reels (e.g. empty-pool note)
 */
export default function SlotMachine({ spin, spinning, canSpin, poolSize, onSpin, onStopped, children }) {
  const disabled = !canSpin || spinning

  return (
    <div className="rounded-2xl border-4 border-[#b8862b] bg-[#1d232b] p-4 text-[#f7f4ec] shadow-xl sm:p-5">
      <div className="space-y-2 rounded-lg border border-[#b8862b]/60 bg-[#0f1318] px-3 py-2">
        <Bulbs />
        <p className="text-center font-mono text-xl font-bold uppercase tracking-[0.3em] text-[#f6d860] sm:text-2xl">Casino Night</p>
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.25em] text-[#f7f4ec]/80">
          Dunder Mifflin warehouse · all proceeds to charity
        </p>
        <Bulbs />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div aria-hidden="true" className="grid min-w-0 flex-1 grid-cols-[1fr_1fr_2.2fr] gap-2">
          {REELS.map((reel, index) => (
            <Reel key={reel.label} reel={reel} index={index} spin={spin} onStopped={index === REELS.length - 1 ? onStopped : undefined} />
          ))}
        </div>
        <Lever disabled={disabled} onPull={onSpin} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-wider text-[#f7f4ec]/80">
          {poolSize} {poolSize === 1 ? 'tape' : 'tapes'} in the pool
        </p>
        <button type="button" onClick={onSpin} disabled={disabled} className={buttonStyles.primary}>
          {spinning ? 'Spinning…' : 'Spin'}
        </button>
      </div>
      <p className="mt-2 text-xs text-[#f7f4ec]/80">Drag the lever down, press Spin or hit Space.</p>
      {children}
    </div>
  )
}
