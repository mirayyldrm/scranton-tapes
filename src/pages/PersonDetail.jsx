import { useState } from 'react'
import { Link, useParams } from 'react-router'
import EpisodeCodeLink from '../components/ui/EpisodeCodeLink'
import ErrorState from '../components/ui/ErrorState'
import { ProgressTape } from '../components/ui/ListControls'
import LowerThird from '../components/ui/LowerThird'
import Photo from '../components/ui/Photo'
import ShreddedNotice from '../components/ui/ShreddedNotice'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFetch } from '../hooks/useFetch'
import { useGuestIndex } from '../hooks/useGuestIndex'
import { useCast } from '../hooks/useShowData'
import { getPerson, getPersonCredits } from '../services/tvmaze'
import { RECURRING_MIN_EPISODES, SHOW_ID } from '../utils/constants'
import { parsePositiveInt } from '../utils/filters'
import { formatDate, pluralize, yearOf } from '../utils/format'
import { buttonStyles, sectionTitleStyles, textLinkStyles } from '../utils/styles'

const OTHER_SHOWS_PREVIEW = 8

/** Role in the archive, derived from the cast list and the guest index. */
function describeRole(mainCredit, guestEntry) {
  if (mainCredit) return 'Series regular'
  if (!guestEntry) return 'Not on the Scranton tapes'
  return guestEntry.episodes.length >= RECURRING_MIN_EPISODES ? 'Recurring visitor' : 'Visitor'
}

/** Age in whole years at `endDate` (or today). */
function ageOn(birthday, endDate) {
  if (!birthday) return null
  const end = endDate ? new Date(endDate) : new Date()
  const birth = new Date(birthday)
  let age = end.getFullYear() - birth.getFullYear()
  const beforeBirthday =
    end.getMonth() < birth.getMonth() || (end.getMonth() === birth.getMonth() && end.getDate() < birth.getDate())
  if (beforeBirthday) age -= 1
  return age
}

/** Episodes this person is credited in (guest-cast records). */
function Appearances({ guests, guestEntry, mainCredit, name }) {
  if (guests.loading) {
    return <ProgressTape label="Searching the tapes" done={guests.progress.done} total={guests.progress.total} />
  }
  if (guests.error) return <ErrorState compact error={guests.error} onRetry={guests.retry} />

  const episodes = guestEntry?.episodes ?? []
  return (
    <div>
      {mainCredit && (
        <p className="mb-3 text-ink-soft">
          As a series regular, {name} appears throughout the archive. TVMaze logs regulars per show, not per
          episode, so below are only the episodes where they were also credited as a guest.
        </p>
      )}
      {episodes.length === 0 ? (
        <p className="text-ink-soft">No episode-level credits on file.</p>
      ) : (
        <>
          <p className="mb-3 font-mono text-xs uppercase tracking-wider text-ink-soft">
            {pluralize(episodes.length, 'episode')} · first seen {formatDate(episodes[0].airdate)}
          </p>
          <ol className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {episodes.map((episode) => (
              <li key={episode.id}>
                <EpisodeCodeLink episode={episode} />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}

/** Other shows from the actor's TVMaze cast credits. */
function OtherShows({ credits }) {
  const [showAll, setShowAll] = useState(false)
  if (credits.loading) return <Skeleton className="h-32 w-full" />
  if (credits.error) return <ErrorState compact error={credits.error} onRetry={credits.retry} />

  // One entry per show (a person can have several credits on one show), newest first.
  const shows = [...new Map(credits.data.filter((show) => show.id !== SHOW_ID).map((show) => [show.id, show])).values()].sort(
    (a, b) => (b.premiered ?? '').localeCompare(a.premiered ?? ''),
  )
  if (shows.length === 0) return <p className="text-ink-soft">No other shows on file. Scranton was enough.</p>

  const visible = showAll ? shows : shows.slice(0, OTHER_SHOWS_PREVIEW)
  return (
    <>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((show) => (
          <li key={show.id} className="rounded-sm border border-rule bg-paper p-2">
            <Photo image={show.image} alt="" fallback={show.name} className="aspect-[2/3] w-full rounded-sm" />
            <a href={show.url} target="_blank" rel="noreferrer" className={`mt-2 block font-semibold ${textLinkStyles}`}>
              {show.name}
            </a>
            <p className="font-mono text-xs text-ink-soft">
              {yearOf(show.premiered) ?? '?'}–{show.ended ? yearOf(show.ended) : 'now'}
              {show.network ? ` · ${show.network}` : ''}
            </p>
          </li>
        ))}
      </ul>
      {shows.length > OTHER_SHOWS_PREVIEW && (
        <button type="button" onClick={() => setShowAll((value) => !value)} className={`mt-4 ${buttonStyles.secondary}`}>
          {showAll ? 'Show fewer' : `Show all ${shows.length} shows`}
        </button>
      )}
    </>
  )
}

/**
 * Personnel file shared by employees and visitors: a "talking head" framed photo with a
 * documentary lower third (character + actor), personal details, episodes they appear in
 * and the actor's other shows.
 */
export default function PersonDetail() {
  const personId = parsePositiveInt(useParams().id)
  const person = useFetch(personId ? `tvmaze:person:${personId}` : null, ({ signal }) => getPerson(personId, { signal }))
  const credits = useFetch(personId ? `tvmaze:person-credits:${personId}` : null, ({ signal }) =>
    getPersonCredits(personId, { signal }),
  )
  const cast = useCast()
  const guests = useGuestIndex()

  const mainCredit = cast.data?.find((credit) => credit.person.id === personId) ?? null
  const guestEntry = guests.index?.people.get(personId) ?? null
  const characterName = mainCredit?.character.name ?? guestEntry?.character ?? null
  const portrait = mainCredit?.character.image ?? guestEntry?.characterImage ?? person.data?.image ?? null

  const notFound = !personId || person.error?.status === 404
  useDocumentTitle(notFound ? 'Tape shredded' : (characterName ?? person.data?.name ?? 'Personnel file'))

  if (notFound) {
    return (
      <div className="px-4 py-12 sm:px-6">
        <ShreddedNotice
          title="This personnel file has been shredded."
          message="Toby says HR has no record of this person. Toby is usually right, which is the worst part."
        />
      </div>
    )
  }

  const profile = person.data
  const facts = profile
    ? [
        ['Played by', profile.name],
        ['Born', profile.birthday ? `${formatDate(profile.birthday)}${profile.deathday ? '' : ` (age ${ageOn(profile.birthday)})`}` : 'Unknown'],
        ...(profile.deathday ? [['Died', `${formatDate(profile.deathday)} (age ${ageOn(profile.birthday, profile.deathday)})`]] : []),
        ['Country', profile.country ?? 'Unknown'],
        ['Status', describeRole(mainCredit, guestEntry)],
      ]
    : []

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs uppercase tracking-wider text-ink-soft">
        <Link to={mainCredit ? '/employees' : '/visitors'} className={textLinkStyles}>
          {mainCredit ? 'Employees' : 'Visitors log'}
        </Link>
        {' / '}
        <span aria-current="page">Personnel file</span>
      </nav>

      {person.loading && (
        <LoadingState label="Pulling the personnel file…">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
            <Skeleton className="aspect-square w-full" />
            <div className="space-y-4">
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </LoadingState>
      )}
      {person.error && <ErrorState error={person.error} onRetry={person.retry} />}

      {profile && (
        <article className="space-y-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
            {/* Talking-head framing: square shot, corner marks, lower third */}
            <figure className="relative">
              <div className="relative aspect-square overflow-hidden rounded-sm bg-ink shadow-md">
                <Photo
                  image={portrait}
                  size="original"
                  alt={characterName ? `${characterName}, played by ${profile.name}` : profile.name}
                  className="h-full w-full"
                />
                <span aria-hidden="true" className="absolute left-3 top-3 h-6 w-6 border-l-2 border-t-2 border-paper/70" />
                <span aria-hidden="true" className="absolute right-3 top-3 h-6 w-6 border-r-2 border-t-2 border-paper/70" />
                <LowerThird
                  title={characterName ?? profile.name}
                  subtitle={characterName ? `Played by ${profile.name}` : 'Interview subject'}
                  className="absolute bottom-5 left-0 right-10"
                />
              </div>
            </figure>

            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
                Personnel file · #{profile.id}
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{characterName ?? profile.name}</h1>
              {guestEntry && guestEntry.characters.length > 1 && (
                <p className="mt-1 text-sm text-ink-soft">Also credited as: {guestEntry.characters.filter((c) => c !== characterName).join(', ')}</p>
              )}
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                {facts.map(([label, value]) => (
                  <div key={label} className="border-l-2 border-rule pl-3">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{label}</dt>
                    <dd className="font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-sm">
                <a href={profile.url} target="_blank" rel="noreferrer" className={textLinkStyles}>
                  Full profile on TVMaze
                </a>
              </p>
            </div>
          </div>

          <section aria-labelledby="appearances-title">
            <h2 id="appearances-title" className={`mb-4 ${sectionTitleStyles}`}>
              Seen on these tapes
            </h2>
            <Appearances guests={guests} guestEntry={guestEntry} mainCredit={mainCredit} name={profile.name} />
          </section>

          <section aria-labelledby="other-shows-title">
            <h2 id="other-shows-title" className={`mb-4 ${sectionTitleStyles}`}>
              Also seen in
            </h2>
            <OtherShows credits={credits} />
          </section>
        </article>
      )}
    </div>
  )
}
