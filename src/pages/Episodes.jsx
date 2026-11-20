import { useMemo } from 'react'
import { Link } from 'react-router'
import ErrorState from '../components/ui/ErrorState'
import { FilterChips, SearchInput, SelectField } from '../components/ui/FormControls'
import { EmptyState, LoadMoreButton } from '../components/ui/ListControls'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import PageHeader from '../components/ui/PageHeader'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import TapeCard from '../components/ui/TapeCard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useTheme } from '../hooks/useTheme'
import { useListParams } from '../hooks/useListParams'
import { useWatched } from '../hooks/useWatched'
import { useEpisodeArchive } from '../hooks/useShowData'
import { COLLECTIONS, ERAS } from '../utils/constants'
import { EPISODE_SORTS, filterEpisodes, isInCollection, parsePositiveInt, sortEpisodes } from '../utils/filters'
import { textLinkStyles } from '../utils/styles'
import { countWatched } from '../utils/watched'

const cardGrid = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

function EpisodeGridSkeleton() {
  return (
    <LoadingState label="Rewinding the tapes…">
      <div className={cardGrid}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="rounded-md bg-ink/10 p-2">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="mt-2 h-20 w-full" />
          </div>
        ))}
      </div>
    </LoadingState>
  )
}

/** Featured row of Halloween tapes, shown only in Halloween mode. */
function HalloweenShelf({ episodes, onShowAll }) {
  if (episodes.length === 0) return null
  return (
    <section aria-labelledby="halloween-shelf" className="mb-8 rounded-md border-2 border-dashed border-corporate p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="halloween-shelf" className="font-hand text-3xl text-corporate">
          <span aria-hidden="true">🎃 </span>The Halloween tapes
        </h2>
        <button type="button" onClick={onShowAll} className="font-mono text-xs uppercase tracking-wider text-corporate underline underline-offset-2">
          Show only these
        </button>
      </div>
      <ul className={cardGrid}>
        {episodes.map((episode) => (
          <li key={episode.id}>
            <TapeCard episode={episode} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "12/202 watched" with a thin progress bar (the numbers are the accessible part). */
function WatchProgress({ watched, total }) {
  const percent = total ? Math.round((watched / total) * 100) : 0
  return (
    <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-wider text-ink-soft">
      <span>
        <span className="font-semibold text-ink">
          {watched}/{total ?? '…'}
        </span>{' '}
        watched
      </span>
      <span aria-hidden="true" className="h-2 w-28 overflow-hidden rounded-full bg-fluorescent sm:w-40">
        <span className="block h-full rounded-full bg-corporate" style={{ width: `${percent}%` }} />
      </span>
    </p>
  )
}

/**
 * Footage Archive: every episode as a cassette card, with search (title + summary),
 * season / era / collection filters, sorting and "Load more". All filters live in the URL.
 */
export default function Episodes() {
  useDocumentTitle('Footage Archive')
  const { params, setParam, searchText, setSearchText, query, visibleCount, loadMore, clearAll } = useListParams()
  const archive = useEpisodeArchive()
  const { office } = archive
  const { isHalloween } = useTheme()
  const { watchedIds } = useWatched()

  // Read and validate the filters from the URL (unknown values are ignored).
  const season = parsePositiveInt(params.get('season'))
  const era = ERAS[params.get('era')] ? params.get('era') : null
  const collection = COLLECTIONS[params.get('collection')] ? params.get('collection') : null
  const requestedSort = EPISODE_SORTS[params.get('sort')] ? params.get('sort') : 'oldest'
  const sort = requestedSort === 'imdb' && office.unavailable ? 'oldest' : requestedSort

  const episodes = archive.data
  const seasonNumbers = useMemo(() => [...new Set((episodes ?? []).map((episode) => episode.season))], [episodes])
  const results = useMemo(
    () => (episodes ? sortEpisodes(filterEpisodes(episodes, { query, season, era, collection }), sort) : []),
    [episodes, query, season, era, collection, sort],
  )

  const collectionOptions = [
    { value: '', label: 'All tapes' },
    ...Object.entries(COLLECTIONS).map(([id, item]) => ({
      value: id,
      label: item.label,
      emoji: item.emoji,
      count: episodes?.filter((episode) => isInCollection(episode, id)).length,
    })),
  ]
  const sortOptions = Object.entries(EPISODE_SORTS)
    .filter(([, option]) => !option.needsImdb || !office.unavailable)
    .map(([value, option]) => ({ value, label: option.label }))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 002 · Footage archive"
        title="Footage Archive"
        description="Every episode the crew filmed, labelled and shelved. Search the tape labels and the logged summaries."
      >
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <WatchProgress watched={episodes ? countWatched(watchedIds, episodes) : 0} total={episodes?.length} />
          <Link to="/casino" className={`text-sm ${textLinkStyles}`}>
            <span aria-hidden="true">🎰 </span>Can&apos;t decide? Try Casino Night →
          </Link>
        </div>
      </PageHeader>

      <div className="mb-6 space-y-4 rounded-sm border border-rule bg-paper-dim p-4">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_1.4fr]">
          <SearchInput
            id="episode-search"
            label="Search title & summary"
            value={searchText}
            onChange={setSearchText}
            placeholder="e.g. dundies, fire drill, Jan"
          />
          <SelectField
            id="episode-season"
            label="Season"
            value={season ? String(season) : ''}
            onChange={(value) => setParam('season', value)}
            options={[{ value: '', label: 'All seasons' }, ...seasonNumbers.map((n) => ({ value: String(n), label: `Season ${n}` }))]}
          />
          <SelectField
            id="episode-era"
            label="Era"
            value={era ?? ''}
            onChange={(value) => setParam('era', value)}
            options={[
              { value: '', label: 'All eras' },
              ...Object.entries(ERAS).map(([value, item]) => ({ value, label: `${item.label} (${item.description})` })),
            ]}
          />
          <SelectField
            id="episode-sort"
            label="Sort by"
            value={sort}
            onChange={(value) => setParam('sort', value === 'oldest' ? '' : value)}
            options={sortOptions}
          />
        </div>
        <FilterChips
          label="Collections"
          value={collection ?? ''}
          onChange={(value) => setParam('collection', value)}
          options={collectionOptions}
        />
        <OfficeStatusNote office={office} />
        {sort === 'imdb' && !office.done && (
          <p className="text-sm text-ink-soft">IMDb ratings are still arriving, so the order may shift a little.</p>
        )}
      </div>

      {/* Halloween mode: the spooky tapes get their own shelf at the top */}
      {isHalloween && episodes && !collection && (
        <HalloweenShelf
          episodes={episodes.filter((episode) => isInCollection(episode, 'halloween'))}
          onShowAll={() => setParam('collection', 'halloween')}
        />
      )}

      {archive.loading && <EpisodeGridSkeleton />}
      {archive.error && <ErrorState error={archive.error} onRetry={archive.retry} />}

      {episodes && (
        <>
          <p aria-live="polite" className="mb-4 font-mono text-xs uppercase tracking-wider text-ink-soft">
            {results.length} {results.length === 1 ? 'tape' : 'tapes'} found
          </p>
          {results.length === 0 ? (
            <EmptyState message="Try another word or remove a filter." onClear={clearAll} />
          ) : (
            <>
              <ul className={cardGrid}>
                {results.slice(0, visibleCount).map((episode) => (
                  <li key={episode.id}>
                    <TapeCard episode={episode} />
                  </li>
                ))}
              </ul>
              <LoadMoreButton shown={visibleCount} total={results.length} onLoadMore={loadMore} noun="tapes" />
            </>
          )}
        </>
      )}
    </div>
  )
}
