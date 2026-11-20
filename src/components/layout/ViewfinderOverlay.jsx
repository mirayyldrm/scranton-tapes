import { useEffect, useState } from 'react'
import { useHalloween } from '../../hooks/useHalloween'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { formatTimecode } from '../../utils/format'
import HalloweenDecorations from './HalloweenDecorations'

const FPS = 24

/** Running camcorder timecode. Only this small component re-renders while it ticks. */
function Timecode() {
  const reducedMotion = useReducedMotion()
  const [frames, setFrames] = useState(0)

  useEffect(() => {
    // Reduced motion: update once per second instead of twelve times per second.
    const framesPerTick = reducedMotion ? FPS : 2
    const id = setInterval(() => setFrames((value) => value + framesPerTick), (1000 / FPS) * framesPerTick)
    return () => clearInterval(id)
  }, [reducedMotion])

  return <span className="tabular-nums">TC {formatTimecode(frames, FPS)}</span>
}

function BatteryIndicator() {
  return (
    <span className="flex items-center gap-1.5">
      <span className="flex h-3 w-6 items-stretch gap-px rounded-[2px] border border-current p-px">
        <span className="flex-1 bg-current" />
        <span className="flex-1 bg-current" />
        <span className="flex-1 bg-current opacity-40" />
      </span>
      <span className="-ml-1.5 h-1.5 w-0.5 rounded-r-sm bg-current" />
    </span>
  )
}

const cornerBase = 'absolute h-7 w-7 border-viewfinder/60 sm:h-10 sm:w-10'

/**
 * Camera viewfinder drawn over every page: corner brackets, blinking REC, running timecode,
 * battery and a light film grain. It is purely decorative: aria-hidden and pointer-events-none,
 * so it never blocks clicks, text selection or screen readers.
 */
export default function ViewfinderOverlay({ children }) {
  const { isHalloween } = useHalloween()

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Film grain (static when reduced motion is on) */}
      <div className="film-grain absolute -inset-[10%] opacity-[0.06] motion-safe:animate-grain" />

      {/* Halloween: the viewfinder glows red and the corners collect cobwebs */}
      {isHalloween && <div className="absolute inset-0 shadow-[inset_0_0_140px_rgba(255,59,31,0.28)]" />}
      {isHalloween && <HalloweenDecorations />}

      {/* Corner brackets */}
      <span className={`${cornerBase} left-2 top-2 border-l-2 border-t-2 sm:left-3 sm:top-3`} />
      <span className={`${cornerBase} right-2 top-2 border-r-2 border-t-2 sm:right-3 sm:top-3`} />
      <span className={`${cornerBase} bottom-2 left-2 border-b-2 border-l-2 sm:bottom-3 sm:left-3`} />
      <span className={`${cornerBase} bottom-2 right-2 border-b-2 border-r-2 sm:bottom-3 sm:right-3`} />

      {/* Bottom-left: REC + timecode (+ optional status lines passed as children) */}
      <div className="absolute bottom-4 left-4 flex flex-col items-start gap-1 font-mono text-[11px] font-medium uppercase tracking-wider sm:bottom-6 sm:left-7 sm:text-xs">
        {children}
        <div className="flex items-center gap-2 rounded-sm bg-ink/80 px-2 py-1 text-paper">
          <span className="flex items-center gap-1.5 text-rec-on-ink">
            <span className="h-2.5 w-2.5 rounded-full bg-rec-on-ink motion-safe:animate-rec-blink" />
            Rec
          </span>
          <Timecode />
        </div>
      </div>

      {/* Bottom-right: camera id + battery */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-sm bg-ink/80 px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-paper sm:bottom-6 sm:right-7 sm:text-xs">
        <span className="hidden sm:inline">Cam B</span>
        <BatteryIndicator />
      </div>
    </div>
  )
}
