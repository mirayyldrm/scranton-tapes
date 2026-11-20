import { Link, useParams } from 'react-router'
import ErrorState from '../components/ui/ErrorState'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import Photo from '../components/ui/Photo'
import RatingBadge from '../components/ui/RatingBadge'
import ShreddedNotice from '../components/ui/ShreddedNotice'
import WatchedToggle from '../components/ui/WatchedToggle'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFetch } from '../hooks/useFetch'
import { useEpisodeArchive } from '../hooks/useShowData'
import { getEpisode, getEpisodeGuestCast } from '../services/tvmaze'
import { COLLECTIONS, SHOW_ID } from '../utils/constants'
import { isInCollection, parsePositiveInt } from '../utils/filters'
import { episodeCode, formatDate, formatRuntime, initialsOf } from '../utils/format'
import { splitCredits } from '../utils/stats'
import { sectionTitleStyles, textLinkStyles } from '../utils/styles'

/** Directed by / Written by from The Office API (with loading and unavailable states). */
function CrewList({ office, officeState }) {
  if (!office) {
    if (!officeState.done) {
      return (
        <div className="space-y-2" aria-hidden="true">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-64" />
        </div>
      )
    }
    return <OfficeStatusNote office={officeState} />
  }

  const rows = [
    ['Directed by', splitCredits(office.directedBy)],
    ['Written by', splitCredits(office.writtenBy)],
  ]
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {rows.map(([label, names]) => (
        <div key={label}>
          <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{label}</dt>
          <dd className="font-medium text-ink">{names.join(', ') || 'Unknown'}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Guest stars of the episode, each linking to their personnel file. */
function GuestCast({ episodeId }) {
  const { data: guests, loading, error, retry } = useFetch(`tvmaze:episode-guests:${episodeId}`, ({ signal }) =>
    getEpisodeGuestCast(episodeId, { signal }),
  )

  if (loading) {
    return (
      <LoadingState label="Checking the visitor badges…">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-20" />
          ))}
        </div>
      </LoadingState>
    )
  }
  if (error) return <ErrorState compact error={error} onRetry={retry} />
  if (guests.length === 0) return <p className="text-ink-soft">No guest stars were logged for this episode.</p>

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {guests.map(({ person, character }) => (
        <li key={`${person.id}-${character.id}`}>
          <Link
            to={`/people/${person.id}`}
            className="group flex items-center gap-3 rounded-sm border border-rule bg-paper p-2 hover:border-corporate"
          >
            <Photo
              image={character.image ?? person.image}
              alt=""
              fallback={initialsOf(person.name)}
              className="h-14 w-14 shrink-0 rounded-sm"
            />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink group-hover:text-corporate">{character.name}</span>
              <span className="block truncate text-sm text-ink-soft">{person.name}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Previous / next episode in airing order. */
function EpisodeNavigation({ episodes, currentId }) {
  const index = episodes.findIndex((episode) => episode.id === currentId)
  if (index === -1) return null
  const previous = episodes[index - 1]
  const next = episodes[index + 1]
  const linkClass = 'group block rounded-sm border border-rule bg-paper-dim p-3 hover:border-corporate'

  return (
    <nav aria-label="Episode navigation" className="grid gap-3 sm:grid-cols-2">
      {previous ? (
        <Link to={`/episodes/${previous.id}`} className={linkClass} rel="prev">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
            ← Previous · {episodeCode(previous.season, previous.number)}
          </span>
          <span className="block font-semibold text-ink group-hover:text-corporate">{previous.name}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link to={`/episodes/${next.id}`} className={`${linkClass} sm:text-right`} rel="next">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
            Next · {episodeCode(next.season, next.number)} →
          </span>
          <span className="block font-semibold text-ink group-hover:text-corporate">{next.name}</span>
        </Link>
      )}
    </nav>
  )
}

function DetailSkeleton() {
  return (
    <LoadingState label="Loading tape…">
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <Skeleton className="aspect-video w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </LoadingState>
  )
}

/**
 * Episode detail: still frame, summary, air date, runtime, TVMaze + IMDb ratings and votes,
 * director, writers, guest cast and previous/next navigation.
 */
export default function EpisodeDetail() {
  const episodeId = parsePositiveInt(useParams().id)
  const { data: episode, loading, error, retry } = useFetch(
    episodeId ? `tvmaze:episode:${episodeId}` : null,
    ({ signal }) => getEpisode(episodeId, { signal }),
  )
  // Episode list (for previous/next) + Office data for this episode's season only.
  const archive = useEpisodeArchive(episode?.showId === SHOW_ID ? [episode.season] : [])
  const merged = archive.data?.find((item) => item.id === episodeId)
  const office = merged?.office ?? null

  const notFound = !episodeId || error?.status === 404 || (episode && episode.showId !== SHOW_ID)
  useDocumentTitle(notFound ? 'Tape shredded' : (episode?.name ?? 'Loading tape'))

  if (notFound) {
    return (
      <div className="px-4 py-12 sm:px-6">
        <ShreddedNotice
          title="This episode tape has been shredded."
          message="There is no Scranton footage with this id. Maybe it was filmed at the Stamford branch."
        />
      </div>
    )
  }

  const collections = episode ? Object.entries(COLLECTIONS).filter(([id]) => isInCollection(episode, id)) : []

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs uppercase tracking-wider text-ink-soft">
        <Link to="/episodes" className={textLinkStyles}>
          Footage archive
        </Link>
        {episode && (
          <>
            {' / '}
            <Link to={`/seasons/${episode.season}`} className={textLinkStyles}>
              Season {episode.season}
            </Link>
            {' / '}
            <span aria-current="page">{episodeCode(episode.season, episode.number)}</span>
          </>
        )}
      </nav>

      {loading && <DetailSkeleton />}
      {error && <ErrorState error={error} onRetry={retry} />}

      {episode && (
        <article className="space-y-10">
          <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
            <div className="relative overflow-hidden rounded-md bg-ink p-2 shadow-md">
              <Photo
                image={episode.image}
                size="original"
                alt={`Still frame from ${episode.name}`}
                fallback="No still frame on file for this tape"
                className="aspect-video w-full rounded-sm"
              />
            </div>

            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
                {episodeCode(episode.season, episode.number)} · Season {episode.season}
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{episode.name}</h1>
              <p className="mt-2 font-mono text-sm text-ink-soft">
                Aired {formatDate(episode.airdate)} · {formatRuntime(episode.runtime)}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <RatingBadge size="lg" source="TVMaze" value={episode.rating} />
                <RatingBadge size="lg" source="IMDb" value={office?.imdbRating} votes={office?.totalVotes} />
              </div>
              <div className="mt-4">
                <WatchedToggle episodeId={episode.id} />
              </div>
              {office?.combined && (
                <p className="mt-2 text-xs text-ink-soft">
                  IMDb lists this two-parter as a single episode, so both parts share its rating.
                </p>
              )}

              {collections.length > 0 && (
                <p className="mt-4 flex flex-wrap gap-2">
                  {collections.map(([id, item]) => (
                    <Link
                      key={id}
                      to={`/episodes?collection=${id}`}
                      className="rounded-full border border-rule px-3 py-1 font-mono text-xs uppercase tracking-wide hover:border-corporate"
                    >
                      <span aria-hidden="true">{item.emoji} </span>
                      {item.label} collection
                    </Link>
                  ))}
                </p>
              )}

              <div className="mt-6 border-t border-rule pt-4">
                <CrewList office={office} officeState={archive.office} />
              </div>
            </div>
          </div>

          <section aria-labelledby="summary-title">
            <h2 id="summary-title" className={`mb-3 ${sectionTitleStyles}`}>
              Tape log
            </h2>
            <p className="max-w-3xl text-lg leading-relaxed text-ink">
              {episode.summary || 'No summary was logged for this tape.'}
            </p>
          </section>

          <section aria-labelledby="guests-title">
            <h2 id="guests-title" className={`mb-3 ${sectionTitleStyles}`}>
              Guest stars
            </h2>
            <GuestCast episodeId={episode.id} />
          </section>

          {archive.data && <EpisodeNavigation episodes={archive.data} currentId={episode.id} />}
        </article>
      )}
    </div>
  )
}
