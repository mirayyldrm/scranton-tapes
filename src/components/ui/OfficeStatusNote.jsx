/**
 * Explains the state of The Office API data on pages that use it:
 * still arriving ("IMDb ratings: 4/9 seasons"), partly or fully unavailable (with a retry link),
 * or nothing at all when everything is loaded.
 * @param {{ office: ReturnType<import('../../hooks/useOfficeSeasons').useOfficeSeasons> }} props
 */
export default function OfficeStatusNote({ office }) {
  if (office.loaded === office.total) return null

  if (!office.done) {
    return (
      <p role="status" className="font-mono text-xs uppercase tracking-wider text-ink-soft">
        <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-postit motion-safe:animate-shimmer" />
        Fetching IMDb ratings · {office.loaded}/{office.total} seasons
      </p>
    )
  }

  return (
    <p role="status" className="text-sm text-ink-soft">
      {office.unavailable
        ? 'IMDb ratings and credits are unavailable right now (The Office API did not answer).'
        : `IMDb data is missing for ${office.failed} season${office.failed === 1 ? '' : 's'}.`}{' '}
      <button type="button" onClick={office.retry} className="font-medium text-corporate underline underline-offset-2">
        Try again
      </button>
    </p>
  )
}
