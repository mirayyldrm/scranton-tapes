import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import LowerThird from '../components/ui/LowerThird'
import PageHeader from '../components/ui/PageHeader'
import Photo from '../components/ui/Photo'
import QuizCard from '../components/ui/QuizCard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFetch } from '../hooks/useFetch'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useCast, useEpisodes } from '../hooks/useShowData'
import { getRandomQuote, resetOfficeOutage } from '../services/officeApi'
import { STORAGE_KEYS } from '../utils/constants'
import { episodeCode } from '../utils/format'
import { buildEpisodeRound, buildWhoSaidItRound } from '../utils/quiz'
import { createRng, newSeed } from '../utils/random'

const EMPTY_SCORES = { whoSaidIt: { score: 0, best: 0 }, guessEpisode: { score: 0, best: 0 } }

/**
 * Round bookkeeping shared by both games: the round number, its random seed and the answer.
 * The seed is created in the click handler (not during render), so rendering stays pure.
 */
function useRounds() {
  const [round, setRound] = useState({ number: 0, seed: 0 })
  const [answer, setAnswer] = useState({ round: 0, id: null })
  const nextRound = () => setRound((current) => ({ number: current.number + 1, seed: newSeed() }))
  const selectedId = answer.round === round.number ? answer.id : null
  const select = (id) => setAnswer({ round: round.number, id })
  return { round, nextRound, selectedId, select }
}

/** "Who Said It?": a random quote from The Office API, four first names to choose from. */
function WhoSaidIt({ stats, onResult }) {
  const cast = useCast()
  const { round, nextRound, selectedId, select } = useRounds()
  const quote = useFetch(round.number ? `office:olympics-quote:${round.number}` : null, ({ signal }) =>
    getRandomQuote({ signal, draw: `olympics-${round.number}` }),
  )

  const question = useMemo(() => {
    if (!quote.data || !cast.data) return null
    const characters = cast.data.map((credit) => credit.character.name)
    return buildWhoSaidItRound(quote.data.character, characters, createRng(round.seed ^ quote.data.id))
  }, [quote.data, cast.data, round.seed])

  const status = !round.number ? 'idle' : quote.error || cast.error ? 'error' : question ? 'ready' : 'loading'

  return (
    <QuizCard
      title="Who Said It?"
      description="A real talking-head quote. Name the employee who said it."
      stats={stats}
      status={status}
      error={quote.error ?? cast.error}
      onRetry={() => {
        resetOfficeOutage()
        quote.retry()
        cast.retry()
      }}
      onStart={nextRound}
      onNext={nextRound}
      prompt={
        question && (
          <blockquote className="text-lg font-medium leading-relaxed text-ink">“{quote.data.quote}”</blockquote>
        )
      }
      options={question?.options.map((name) => ({ id: name, label: name }))}
      selectedId={selectedId}
      correctId={question?.answer}
      onSelect={(id) => {
        select(id)
        onResult(id === question.answer)
      }}
      reveal={
        quote.data && (
          <div className="relative h-40 w-40 overflow-hidden rounded-sm bg-ink">
            <Photo src={quote.data.avatarUrl} alt={quote.data.character} className="h-full w-full" />
            <LowerThird title={quote.data.character} className="absolute bottom-2 left-0 right-2" />
          </div>
        )
      }
    />
  )
}

/** "Guess the Episode": a TVMaze summary with the title blacked out, four titles from the same season. */
function GuessTheEpisode({ stats, onResult }) {
  const episodes = useEpisodes()
  const { round, nextRound, selectedId, select } = useRounds()

  const question = useMemo(
    () => (episodes.data && round.number ? buildEpisodeRound(episodes.data, createRng(round.seed)) : null),
    [episodes.data, round.number, round.seed],
  )
  const status = !round.number ? 'idle' : episodes.error ? 'error' : question ? 'ready' : 'loading'

  return (
    <QuizCard
      title="Guess the Episode"
      description="Read the tape log. Which episode is it? (The title has been redacted.)"
      stats={stats}
      status={status}
      error={episodes.error}
      onRetry={episodes.retry}
      onStart={nextRound}
      onNext={nextRound}
      prompt={
        question && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">Season {question.episode.season} · tape log</p>
            <p className="mt-1 leading-relaxed text-ink">{question.clue}</p>
          </>
        )
      }
      options={question?.options.map((episode) => ({ id: episode.id, label: episode.name }))}
      selectedId={selectedId}
      correctId={question?.episode.id}
      onSelect={(id) => {
        select(id)
        onResult(id === question.episode.id)
      }}
      reveal={
        question && (
          <p className="text-sm text-ink">
            It was{' '}
            <Link to={`/episodes/${question.episode.id}`} className="font-semibold text-corporate underline underline-offset-2">
              {episodeCode(question.episode.season, question.episode.number)} · {question.episode.name}
            </Link>
            .
          </p>
        )
      }
    />
  )
}

/**
 * Office Olympics: two trivia events. Current streak and best streak per event are kept
 * in localStorage, so the records survive a reload.
 */
export default function Olympics() {
  useDocumentTitle('Office Olympics')
  const [scores, setScores] = useLocalStorage(STORAGE_KEYS.olympicsScores, EMPTY_SCORES)

  /** Correct answers extend the streak (and maybe the record); a miss resets it. */
  const recordResult = (game) => (correct) =>
    setScores((previous) => {
      const current = previous[game] ?? EMPTY_SCORES[game]
      const score = correct ? current.score + 1 : 0
      return { ...previous, [game]: { score, best: Math.max(current.best, score) } }
    })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 008 · Break room"
        title="Office Olympics"
        description="Two events, no paper-clip medals. Build a streak of correct answers and beat your best."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <WhoSaidIt stats={scores.whoSaidIt ?? EMPTY_SCORES.whoSaidIt} onResult={recordResult('whoSaidIt')} />
        <GuessTheEpisode stats={scores.guessEpisode ?? EMPTY_SCORES.guessEpisode} onResult={recordResult('guessEpisode')} />
      </div>
    </div>
  )
}
