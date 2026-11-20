import { useWatched } from '../../hooks/useWatched'

/**
 * "Mark as watched" checkbox for one episode, saved in localStorage. A native checkbox, so
 * keyboard (Space) and screen readers ("checked / not checked") work without extra code.
 * @param {{ episodeId: number }} props
 */
export default function WatchedToggle({ episodeId }) {
  const { isWatched, toggleWatched } = useWatched()
  const watched = isWatched(episodeId)

  return (
    <label
      className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-sm border px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide transition-colors infinity:bevel infinity:font-sans infinity:normal-case infinity:tracking-normal ${
        watched
          ? 'border-corporate bg-corporate/10 text-ink infinity:bg-[#d4d0c8]'
          : 'border-ink text-ink hover:bg-fluorescent infinity:bg-[#d4d0c8]'
      }`}
    >
      <input
        type="checkbox"
        checked={watched}
        onChange={() => toggleWatched(episodeId)}
        className="h-4 w-4 accent-corporate"
      />
      {watched ? 'Watched' : 'Mark as watched'}
    </label>
  )
}
