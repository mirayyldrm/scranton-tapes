import { formatNumber, formatRating } from '../../utils/format'

/**
 * Small rating pill, e.g. "TVMaze ★ 8.4" or "IMDb ★ 9.8 · 12,345 votes".
 * Renders nothing when the value is missing, so callers can pass optional data directly.
 * @param {{ source: 'TVMaze'|'IMDb', value?: number|null, votes?: number|null, size?: 'sm'|'lg' }} props
 */
export default function RatingBadge({ source, value, votes, size = 'sm' }) {
  if (typeof value !== 'number') return null
  const isImdb = source === 'IMDb'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border font-mono ${
        size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-1.5 py-0.5 text-[11px]'
      } ${isImdb ? 'border-postit bg-postit/25 text-ink' : 'border-corporate/40 bg-corporate/10 text-ink'}`}
    >
      <span className="uppercase tracking-wider text-ink-soft">{source}</span>
      <span className="font-semibold">
        <span aria-hidden="true">★ </span>
        {formatRating(value)}
      </span>
      {votes != null && <span className="text-ink-soft">· {formatNumber(votes)} votes</span>}
    </span>
  )
}
