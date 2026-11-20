import { useId } from 'react'
import { buttonStyles } from '../../utils/styles'
import FactTicker from './FactTicker'

/**
 * "Load more" button with a live count ("Showing 24 of 202 tapes").
 * Hidden once everything is visible.
 * @param {{ shown: number, total: number, onLoadMore: () => void, noun?: string }} props
 */
export function LoadMoreButton({ shown, total, onLoadMore, noun = 'items' }) {
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">
        Showing {Math.min(shown, total)} of {total} {noun}
      </p>
      {shown < total && (
        <button type="button" onClick={onLoadMore} className={buttonStyles.secondary}>
          Load more
        </button>
      )}
    </div>
  )
}

/**
 * Progress bar styled as a tape counter, e.g. "Reviewing tapes 3/9", with "FACT:" lines below.
 * @param {{ label: string, done: number, total: number }} props
 */
export function ProgressTape({ label, done, total }) {
  const labelId = useId()
  const percent = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="rounded-sm border border-rule bg-paper-dim p-4">
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-ink-soft">
        <span id={labelId}>
          <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-rec motion-safe:animate-rec-blink" />
          {label}
        </span>
        <span className="tabular-nums">
          {done}/{total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-fluorescent"
      >
        <div className="h-full rounded-full bg-corporate transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-3 [&>p]:mb-0">
        <FactTicker />
      </div>
    </div>
  )
}

/**
 * Shown when filters match nothing.
 * @param {{ title?: string, message?: string, onClear?: () => void }} props
 */
export function EmptyState({ title = 'No tapes match.', message, onClear }) {
  return (
    <div className="rounded-sm border-2 border-dashed border-rule p-8 text-center">
      <p className="text-lg font-semibold text-ink">{title}</p>
      {message && <p className="mt-1 text-ink-soft">{message}</p>}
      {onClear && (
        <button type="button" onClick={onClear} className={`mt-4 ${buttonStyles.secondary}`}>
          Clear filters
        </button>
      )}
    </div>
  )
}
