import { useMemo } from 'react'
import ErrorState from '../components/ui/ErrorState'
import { FilterChips, SearchInput } from '../components/ui/FormControls'
import IdBadge from '../components/ui/IdBadge'
import JelloStapler from '../components/ui/JelloStapler'
import { EmptyState, LoadMoreButton, ProgressTape } from '../components/ui/ListControls'
import PageHeader from '../components/ui/PageHeader'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useGuestIndex } from '../hooks/useGuestIndex'
import { useListParams } from '../hooks/useListParams'
import { useCast } from '../hooks/useShowData'
import { RECURRING_MIN_EPISODES } from '../utils/constants'
import { matchesQuery } from '../utils/filters'
import { pluralize } from '../utils/format'
import { recurringFrom } from '../utils/people'

const badgeGrid = 'grid gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5'

const TYPE_OPTIONS = [
  { value: '', label: 'Everyone' },
  { value: 'main', label: 'Main cast' },
  { value: 'recurring', label: 'Recurring' },
]

/** Converts a main-cast credit into a badge entry. */
function fromCastCredit({ person, character }) {
  return {
    id: `main-${person.id}`,
    personId: person.id,
    name: character.name,
    actor: person.name,
    image: character.image ?? person.image,
    type: 'main',
    tag: 'Main cast',
    badgeNumber: character.id,
  }
}

/** Converts a recurring guest-index entry into a badge entry. */
function fromGuestEntry(entry) {
  return {
    id: `recurring-${entry.person.id}`,
    personId: entry.person.id,
    name: entry.character ?? entry.person.name,
    actor: entry.person.name,
    image: entry.characterImage ?? entry.person.image,
    type: 'recurring',
    tag: `Recurring · ${pluralize(entry.episodes.length, 'episode')}`,
    badgeNumber: entry.person.id,
  }
}

/**
 * Employees: the main cast from TVMaze plus recurring characters computed from the guest
 * cast of every season (non-main-cast people seen in at least RECURRING_MIN_EPISODES episodes).
 * Main cast appears immediately; recurring characters join once the tapes are reviewed.
 */
export default function Employees() {
  useDocumentTitle('Employees')
  const { params, setParam, searchText, setSearchText, query, visibleCount, loadMore, clearAll } = useListParams()
  const cast = useCast()
  const guests = useGuestIndex()

  const type = ['main', 'recurring'].includes(params.get('type')) ? params.get('type') : ''

  const people = useMemo(() => {
    const main = (cast.data ?? []).map(fromCastCredit)
    const recurring = guests.index ? recurringFrom(guests.index).map(fromGuestEntry) : []
    return [...main, ...recurring]
  }, [cast.data, guests.index])

  const results = people.filter(
    (entry) => (!type || entry.type === type) && matchesQuery([entry.name, entry.actor], query),
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 003 · Personnel"
        title="Employees"
        description={`Staff ID badges for the main cast and every recurring face: anyone the guest-cast records show in ${RECURRING_MIN_EPISODES} or more episodes.`}
      >
        {/* Easter egg: something is suspended in the Jell-O on Dwight's desk */}
        <div className="mt-4 flex items-center gap-3">
          <JelloStapler />
          <p className="font-hand text-xl text-ink-soft">Dwight&apos;s desk. Nothing unusual here.</p>
        </div>
      </PageHeader>

      <div className="mb-8 grid gap-4 rounded-sm border border-rule bg-paper-dim p-4 md:grid-cols-[2fr_3fr] md:items-end">
        <SearchInput
          id="employee-search"
          label="Search character or actor"
          value={searchText}
          onChange={setSearchText}
          placeholder="e.g. Dwight, Rainn Wilson"
        />
        <FilterChips label="Employee type" value={type} onChange={(value) => setParam('type', value)} options={TYPE_OPTIONS} />
      </div>

      {cast.loading && (
        <LoadingState label="Printing ID badges…">
          <div className={badgeGrid}>
            {Array.from({ length: 10 }, (_, index) => (
              <Skeleton key={index} className="h-80" />
            ))}
          </div>
        </LoadingState>
      )}
      {cast.error && <ErrorState error={cast.error} onRetry={cast.retry} />}

      {type !== 'main' && guests.loading && (
        <div className="mb-8">
          <ProgressTape label="Reviewing tapes for recurring faces" done={guests.progress.done} total={guests.progress.total} />
        </div>
      )}
      {type !== 'main' && guests.error && (
        <div className="mb-8">
          <ErrorState compact title="Failed to load data for recurring characters" error={guests.error} onRetry={guests.retry} />
        </div>
      )}

      {cast.data && (
        <>
          <p aria-live="polite" className="mb-4 font-mono text-xs uppercase tracking-wider text-ink-soft">
            {pluralize(results.length, 'badge')} on file
          </p>
          {results.length === 0 ? (
            <EmptyState title="No badges match." message="Try another name or show everyone." onClear={clearAll} />
          ) : (
            <>
              <ul className={badgeGrid}>
                {results.slice(0, visibleCount).map((entry) => (
                  <li key={entry.id}>
                    <IdBadge
                      personId={entry.personId}
                      name={entry.name}
                      actor={entry.actor}
                      image={entry.image}
                      tag={entry.tag}
                      badgeNumber={entry.badgeNumber}
                    />
                  </li>
                ))}
              </ul>
              <LoadMoreButton shown={visibleCount} total={results.length} onLoadMore={loadMore} noun="badges" />
            </>
          )}
        </>
      )}
    </div>
  )
}
