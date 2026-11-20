import { useMemo } from 'react'
import { Link } from 'react-router'
import EpisodeCodeLink from '../components/ui/EpisodeCodeLink'
import ErrorState from '../components/ui/ErrorState'
import { SearchInput, SelectField } from '../components/ui/FormControls'
import { EmptyState, LoadMoreButton, ProgressTape } from '../components/ui/ListControls'
import PageHeader from '../components/ui/PageHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useGuestIndex } from '../hooks/useGuestIndex'
import { useListParams } from '../hooks/useListParams'
import { matchesQuery } from '../utils/filters'
import { formatDate, pluralize } from '../utils/format'
import { visitorsFrom } from '../utils/people'

const SORTS = {
  visits: { label: 'Most visits', compare: (a, b) => b.episodes.length - a.episodes.length || a.person.name.localeCompare(b.person.name) },
  first: {
    label: 'First visit (earliest)',
    compare: (a, b) => (a.firstEpisode.airdate ?? '').localeCompare(b.firstEpisode.airdate ?? '') || a.person.name.localeCompare(b.person.name),
  },
  name: { label: 'Name (A–Z)', compare: (a, b) => a.person.name.localeCompare(b.person.name) },
}

/**
 * Visitors Log: every guest star from all seasons' guest cast (main cast excluded),
 * written into the reception guest book with their number of visits and first visit.
 */
export default function Visitors() {
  useDocumentTitle('Visitors Log')
  const { params, setParam, searchText, setSearchText, query, visibleCount, loadMore, clearAll } = useListParams()
  const guests = useGuestIndex()
  const sortKey = SORTS[params.get('sort')] ? params.get('sort') : 'visits'

  const visitors = useMemo(() => (guests.index ? visitorsFrom(guests.index) : []), [guests.index])
  const results = useMemo(
    () =>
      visitors
        .filter((entry) => matchesQuery([entry.person.name, ...entry.characters], query))
        .sort(SORTS[sortKey].compare),
    [visitors, query, sortKey],
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 005 · Reception"
        title="Visitors Log"
        description="Pam's guest book at reception: every guest star who walked into the footage, how often they came back, and when they first signed in."
      />

      <div className="mb-6 grid gap-4 rounded-sm border border-rule bg-paper-dim p-4 md:grid-cols-[2fr_1fr]">
        <SearchInput
          id="visitor-search"
          label="Search visitor or character"
          value={searchText}
          onChange={setSearchText}
          placeholder="e.g. Bob Vance, Jan, Ryan's mom"
        />
        <SelectField
          id="visitor-sort"
          label="Sort by"
          value={sortKey}
          onChange={(value) => setParam('sort', value === 'visits' ? '' : value)}
          options={Object.entries(SORTS).map(([value, item]) => ({ value, label: item.label }))}
        />
      </div>

      {guests.loading && <ProgressTape label="Reviewing tapes" done={guests.progress.done} total={guests.progress.total} />}
      {guests.error && <ErrorState error={guests.error} onRetry={guests.retry} />}

      {guests.index && (
        <>
          <p aria-live="polite" className="mb-3 font-mono text-xs uppercase tracking-wider text-ink-soft">
            {pluralize(results.length, 'signature')} in the book
          </p>
          {results.length === 0 ? (
            <EmptyState title="Nobody signed in under that name." onClear={clearAll} />
          ) : (
            <>
              {/* The guest book: ruled paper with a red margin line */}
              <div className="paper-texture relative overflow-hidden rounded-sm border border-rule bg-paper shadow-sm">
                <span aria-hidden="true" className="absolute inset-y-0 left-10 w-px bg-rec/50 sm:left-14" />
                <table className="w-full text-left">
                  <caption className="sr-only">Visitors with number of visits and first appearance</caption>
                  <thead className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                    <tr className="border-b border-rule">
                      <th scope="col" className="w-10 py-3 pl-2 text-center sm:w-14">#</th>
                      <th scope="col" className="px-3 py-3">Visitor</th>
                      <th scope="col" className="hidden px-3 py-3 md:table-cell">Visiting as</th>
                      <th scope="col" className="px-3 py-3 text-right">Visits</th>
                      <th scope="col" className="hidden px-3 py-3 lg:table-cell">First signed in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.slice(0, visibleCount).map((entry, index) => (
                      <tr key={entry.person.id} className="border-b border-rule/60 align-top last:border-b-0">
                        <td className="py-2.5 pl-2 text-center font-mono text-xs text-ink-soft">{index + 1}</td>
                        <td className="px-3 py-2">
                          <Link to={`/people/${entry.person.id}`} className="font-hand text-2xl leading-6 text-corporate hover:underline">
                            {entry.person.name}
                          </Link>
                          {/* On small screens the hidden columns move under the name */}
                          <p className="text-sm text-ink-soft md:hidden">as {entry.character}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-soft lg:hidden">
                            First: {formatDate(entry.firstEpisode.airdate)}
                          </p>
                        </td>
                        <td className="hidden px-3 py-2.5 text-ink md:table-cell">{entry.character}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-ink">{entry.episodes.length}</td>
                        <td className="hidden px-3 py-2.5 lg:table-cell">
                          <span className="block font-mono text-[11px] text-ink-soft">{formatDate(entry.firstEpisode.airdate)}</span>
                          <EpisodeCodeLink episode={entry.firstEpisode} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <LoadMoreButton shown={visibleCount} total={results.length} onLoadMore={loadMore} noun="visitors" />
            </>
          )}
        </>
      )}
    </div>
  )
}
