import { useEffect, useEffectEvent, useId, useMemo, useState } from 'react'
import { Link } from 'react-router'
import ErrorState from '../components/ui/ErrorState'
import { FilterChips, MultiFilterChips } from '../components/ui/FormControls'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import PageHeader from '../components/ui/PageHeader'
import Photo from '../components/ui/Photo'
import RatingBadge from '../components/ui/RatingBadge'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import SlotMachine from '../components/ui/SlotMachine'
import WatchedToggle from '../components/ui/WatchedToggle'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useEpisodeArchive } from '../hooks/useShowData'
import { useWatched } from '../hooks/useWatched'
import { markSecretFound } from '../services/secretsStore'
import { buildReelStrip, casinoPool, pickEpisode } from '../utils/casino'
import { COLLECTIONS, ERAS } from '../utils/constants'
import { episodeCode, formatDate, formatRating } from '../utils/format'
import { createRng, newSeed } from '../utils/random'
import { countWatched } from '../utils/watched'
import { buttonStyles, labelStyles, sectionTitleStyles, textLinkStyles } from '../utils/styles'

const NO_FILTERS = { seasons: [], minImdb: null, era: '', collection: '', unwatchedOnly: false }
const STRIP_LENGTHS = [14, 18, 22] // later reels scroll further, so they stop later

/** Lowest and highest IMDb rating in the loaded data, for the slider range. */
function imdbBounds(episodes) {
  const ratings = (episodes ?? []).map((episode) => episode.office?.imdbRating).filter((value) => typeof value === 'number')
  if (ratings.length === 0) return null
  return { min: Math.floor(Math.min(...ratings) * 10) / 10, max: Math.max(...ratings) }
}

/** Space anywhere on the page spins, except when the key belongs to a control or a dialog. */
function isTypingTarget(target) {
  return Boolean(target?.closest?.('input, select, textarea, button, a, summary, [contenteditable="true"], dialog'))
}

/** "Table rules": the filters that decide which tapes go into the pool. */
function TableRules({ filters, setFilters, seasonNumbers, office, bounds, watchedCount }) {
  const imdbId = useId()
  const update = (changes) => setFilters((current) => ({ ...current, ...changes }))

  return (
    <div className="space-y-5 rounded-sm border border-rule bg-paper-dim p-4">
      <div>
        <p className={labelStyles}>Seasons</p>
        <MultiFilterChips
          label="Seasons"
          allLabel="All seasons"
          values={filters.seasons.map(String)}
          onChange={(values) => update({ seasons: values.map(Number) })}
          options={seasonNumbers.map((season) => ({ value: String(season), label: `S${season}` }))}
        />
      </div>

      <div>
        {bounds && !office.unavailable ? (
          <>
            <label htmlFor={imdbId} className={labelStyles}>
              Minimum IMDb rating:{' '}
              <output htmlFor={imdbId} className="text-ink">
                {filters.minImdb == null ? 'Any' : `${formatRating(filters.minImdb)}+`}
              </output>
            </label>
            <input
              id={imdbId}
              type="range"
              min={bounds.min}
              max={bounds.max}
              step={0.1}
              value={filters.minImdb ?? bounds.min}
              aria-valuetext={filters.minImdb == null ? 'Any rating' : `${formatRating(filters.minImdb)} or higher`}
              onChange={(event) => {
                const value = Math.round(Number(event.target.value) * 10) / 10
                update({ minImdb: value <= bounds.min ? null : value })
              }}
              className="w-full accent-corporate"
            />
          </>
        ) : (
          <p className={labelStyles}>Minimum IMDb rating</p>
        )}
        <OfficeStatusNote office={office} />
      </div>

      <div>
        <p className={labelStyles}>Era</p>
        <FilterChips
          label="Era"
          value={filters.era}
          onChange={(value) => update({ era: value })}
          options={[{ value: '', label: 'All eras' }, ...Object.entries(ERAS).map(([value, era]) => ({ value, label: era.label }))]}
        />
      </div>

      <div>
        <p className={labelStyles}>Collection</p>
        <FilterChips
          label="Collection"
          value={filters.collection}
          onChange={(value) => update({ collection: value })}
          options={[
            { value: '', label: 'Any tape' },
            ...Object.entries(COLLECTIONS).map(([value, item]) => ({ value, label: item.label, emoji: item.emoji })),
          ]}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-ink">
        <input
          type="checkbox"
          checked={filters.unwatchedOnly}
          onChange={(event) => update({ unwatchedOnly: event.target.checked })}
          className="h-4 w-4 accent-corporate"
        />
        Unwatched only
        <span className="text-sm text-ink-soft">({watchedCount} marked as watched)</span>
      </label>

      <button type="button" onClick={() => setFilters(NO_FILTERS)} className={buttonStyles.ghost}>
        Reset the table
      </button>
    </div>
  )
}

/** The tape the reels stopped on. */
function ResultCard({ episode, onSpinAgain, canSpin }) {
  const code = episodeCode(episode.season, episode.number)
  return (
    <article aria-labelledby="casino-result" className="grid gap-4 rounded-md border-2 border-corporate bg-paper p-4 motion-safe:animate-reveal sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Photo image={episode.image} alt={`Still frame from ${episode.name}`} fallback="No still frame on file" className="aspect-video w-full rounded-sm" />
      <div className="min-w-0">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
          Tonight&apos;s tape · {code}
        </p>
        <h2 id="casino-result" className="mt-1 text-2xl font-bold text-ink">
          {episode.name}
        </h2>
        <p className="mt-1 font-mono text-xs text-ink-soft">Aired {formatDate(episode.airdate)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <RatingBadge source="TVMaze" value={episode.rating} />
          <RatingBadge source="IMDb" value={episode.office?.imdbRating} />
        </div>
        {episode.summary && <p className="mt-3 line-clamp-3 text-sm text-ink-soft">{episode.summary}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link to={`/episodes/${episode.id}`} className={buttonStyles.primary}>
            Open the tape
          </Link>
          <button type="button" onClick={onSpinAgain} disabled={!canSpin} className={buttonStyles.secondary}>
            Spin again
          </button>
          <WatchedToggle episodeId={episode.id} />
        </div>
      </div>
    </article>
  )
}

function CasinoSkeleton() {
  return (
    <LoadingState label="Setting up the tables…">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Skeleton className="h-80 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full" />
      </div>
    </LoadingState>
  )
}

/**
 * Casino Night roulette: "What should I watch tonight?" Set the table rules (filters),
 * pull the lever and three reels pick a random episode from the real archive.
 */
export default function Casino() {
  useDocumentTitle('Casino Night')
  const archive = useEpisodeArchive()
  const episodes = archive.data
  const { office } = archive
  const { watchedIds } = useWatched()
  const reducedMotion = useReducedMotion()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [spin, setSpin] = useState(null) // { id, winner, strips }
  const [stoppedId, setStoppedId] = useState(null)

  const activeFilters = useMemo(
    () => ({
      seasons: filters.seasons,
      minImdb: office.unavailable ? null : filters.minImdb, // the slider is hidden without IMDb data
      era: filters.era || null,
      collection: filters.collection || null,
      unwatchedOnly: filters.unwatchedOnly,
      watchedIds,
    }),
    [filters, office.unavailable, watchedIds],
  )
  const pool = useMemo(() => (episodes ? casinoPool(episodes, activeFilters) : []), [episodes, activeFilters])
  const seasonNumbers = useMemo(() => [...new Set((episodes ?? []).map((episode) => episode.season))], [episodes])
  const bounds = useMemo(() => imdbBounds(episodes), [episodes])
  const casinoNight = episodes?.find((episode) => episode.season === 2 && episode.number === 22)

  const spinning = Boolean(spin) && stoppedId !== spin.id
  const winner = spin && !spinning ? spin.winner : null
  const canSpin = pool.length > 0

  function spinReels() {
    if (!episodes || spinning || !canSpin) return
    const id = newSeed() // the seed doubles as the spin id
    const rng = createRng(id)
    const { episode } = pickEpisode(episodes, { ...activeFilters, avoidId: spin?.winner.id ?? null }, rng)
    if (!episode) return
    setSpin({ id, winner: episode, strips: STRIP_LENGTHS.map((length) => buildReelStrip(pool, episode, rng, length)) })
    markSecretFound('casino')
    // With reduced motion the reels do not scroll: show the result straight away.
    if (reducedMotion) setStoppedId(id)
  }

  const onKeyDown = useEffectEvent((event) => {
    if (event.key !== ' ' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
    if (isTypingTarget(event.target)) return
    event.preventDefault() // Space would otherwise scroll the page
    spinReels()
  })
  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 009 · Casino night"
        title="Casino Night"
        description="Can't decide what to watch tonight? Set the table rules, pull the lever and let the reels pick a tape from the archive."
      >
        {casinoNight && (
          <p className="mt-3 text-sm text-ink-soft">
            Inspired by{' '}
            <Link to={`/episodes/${casinoNight.id}`} className={textLinkStyles}>
              {casinoNight.name} ({episodeCode(casinoNight.season, casinoNight.number)})
            </Link>
            , the night the warehouse became a casino for charity.
          </p>
        )}
      </PageHeader>

      {archive.loading && <CasinoSkeleton />}
      {archive.error && <ErrorState error={archive.error} onRetry={archive.retry} />}

      {episodes && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="machine-title" className="min-w-0 space-y-6">
            <h2 id="machine-title" className="sr-only">
              Slot machine
            </h2>
            <SlotMachine
              spin={spin}
              spinning={spinning}
              canSpin={canSpin}
              poolSize={pool.length}
              onSpin={spinReels}
              onStopped={() => setStoppedId(spin?.id)}
            >
              {!canSpin && (
                <div className="mt-4 rounded-md border-2 border-dashed border-[#f6d860] p-4 text-center">
                  <p className="font-semibold text-[#f6d860]">The house is out of tapes.</p>
                  <p className="mt-1 text-sm text-[#f7f4ec]/90">
                    Even Kevin couldn&apos;t find a tape like that, and he searched under the M&amp;Ms. Loosen a rule.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilters(NO_FILTERS)}
                    className="mt-3 rounded-sm border border-[#f7f4ec] px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide text-[#f7f4ec] hover:bg-[#f7f4ec]/10"
                  >
                    Reset the table
                  </button>
                </div>
              )}
            </SlotMachine>

            <p role="status" className="sr-only">
              {spinning ? 'The reels are spinning…' : winner ? `The reels stopped on ${episodeCode(winner.season, winner.number)}, ${winner.name}.` : ''}
            </p>
            {winner && <ResultCard episode={winner} onSpinAgain={spinReels} canSpin={canSpin} />}
          </section>

          <section aria-labelledby="table-rules" className="min-w-0">
            <h2 id="table-rules" className={`mb-3 ${sectionTitleStyles}`}>
              Table rules
            </h2>
            <TableRules
              filters={filters}
              setFilters={setFilters}
              seasonNumbers={seasonNumbers}
              office={office}
              bounds={bounds}
              watchedCount={countWatched(watchedIds, episodes)}
            />
          </section>
        </div>
      )}
    </div>
  )
}
