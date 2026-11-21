import { useMemo, useState } from 'react'
import Envelope from '../components/ui/Envelope'
import ErrorState from '../components/ui/ErrorState'
import { ProgressTape } from '../components/ui/ListControls'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import PageHeader from '../components/ui/PageHeader'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useGuestIndex } from '../hooks/useGuestIndex'
import { useCast, useEpisodeArchive } from '../hooks/useShowData'
import { markSecretFound } from '../services/secretsStore'
import { computeDundies } from '../utils/awards'
import { buttonStyles } from '../utils/styles'

/**
 * The Dundies: an award show decided by the data. Envelopes are opened one by one with
 * "Open the next envelope"; each winner links to its episode or personnel file.
 * IMDb categories wait for The Office API; "Most Visitors" waits for the guest index.
 */
export default function Dundies() {
  useDocumentTitle('The Dundies')
  const archive = useEpisodeArchive()
  const guests = useGuestIndex()
  const cast = useCast()
  const [openedCount, setOpenedCount] = useState(0)

  const awards = useMemo(
    () => (archive.data ? computeDundies({ episodes: archive.data, guestIndex: guests.index, cast: cast.data }) : []),
    [archive.data, guests.index, cast.data],
  )

  // An envelope can be opened once the data it depends on has finished loading (or failed).
  const isReady = (award) => (award.needsOffice ? archive.office.done : Boolean(guests.index || guests.error))
  const nextAward = awards[openedCount]
  const allOpened = awards.length > 0 && openedCount >= awards.length
  const lastOpened = openedCount > 0 ? awards[openedCount - 1] : null

  function openEnvelopes(count) {
    setOpenedCount(count)
    if (count >= awards.length) markSecretFound('dundies') // the last winner is out
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 006 · Awards night"
        title="The Dundies"
        description="The annual Dunder Mifflin Scranton awards. This year the host is the data: every winner is computed from the archive, no favouritism, no microphone feedback."
      />

      {archive.loading && (
        <LoadingState label="Polishing the trophies…">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-64" />
            ))}
          </div>
        </LoadingState>
      )}
      {archive.error && <ErrorState error={archive.error} onRetry={archive.retry} />}

      {archive.data && (
        <>
          <div className="mb-6 space-y-3">
            <OfficeStatusNote office={archive.office} />
            {guests.loading && <ProgressTape label="Counting the visitors" done={guests.progress.done} total={guests.progress.total} />}
          </div>

          <div className="sticky top-16 z-20 mb-6 flex flex-wrap items-center gap-3 rounded-sm border border-rule bg-paper-dim/95 p-3 backdrop-blur">
            {!allOpened ? (
              <>
                <button
                  type="button"
                  onClick={() => openEnvelopes(openedCount + 1)}
                  disabled={!nextAward || !isReady(nextAward)}
                  className={buttonStyles.primary}
                >
                  <span aria-hidden="true">✉️</span>
                  {nextAward && !isReady(nextAward) ? 'Waiting for the ballots…' : `Open envelope ${openedCount + 1}: ${nextAward?.title}`}
                </button>
                <button
                  type="button"
                  onClick={() => openEnvelopes(awards.length)}
                  disabled={!awards.every(isReady)}
                  className={buttonStyles.ghost}
                >
                  Open all
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setOpenedCount(0)} className={buttonStyles.secondary}>
                Reseal the envelopes
              </button>
            )}
            <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">
              {Math.min(openedCount, awards.length)}/{awards.length} opened
            </p>
          </div>

          {/* Announces each winner to screen readers */}
          <p aria-live="polite" className="sr-only">
            {lastOpened &&
              (lastOpened.winners.length === 0
                ? `The ${lastOpened.title} envelope got lost in the mail.`
                : `${lastOpened.winners.length > 1 ? "It's a tie! " : ''}The Dundie for ${lastOpened.title} goes to ${lastOpened.winners
                    .map((winner) => winner.name)
                    .join(' and ')}.`)}
          </p>

          <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {awards.map((award, index) => (
              <li key={award.id}>
                <Envelope award={award} number={index + 1} opened={index < openedCount} />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
