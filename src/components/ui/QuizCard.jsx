import { useEffect, useId, useRef } from 'react'
import { buttonStyles } from '../../utils/styles'
import ErrorState from './ErrorState'
import { Skeleton } from './Skeleton'

/**
 * Shared frame for an Office Olympics game: title, score + best score, the question,
 * four answer buttons, feedback and "Next round". After answering, keyboard focus moves
 * to "Next round" so the game can be played with the keyboard alone.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.description
 * @param {{ score: number, best: number }} props.stats
 * @param {'idle'|'loading'|'error'|'ready'} props.status
 * @param {Error|null} [props.error]
 * @param {() => void} [props.onRetry]
 * @param {() => void} props.onStart
 * @param {() => void} props.onNext
 * @param {import('react').ReactNode} [props.prompt] the question (quote or clue)
 * @param {Array<{ id: string|number, label: string }>} [props.options]
 * @param {string|number|null} props.selectedId the chosen option (null before answering)
 * @param {string|number} [props.correctId]
 * @param {(id: string|number) => void} props.onSelect
 * @param {import('react').ReactNode} [props.reveal] extra content shown after answering
 */
export default function QuizCard({
  title,
  description,
  stats,
  status,
  error,
  onRetry,
  onStart,
  onNext,
  prompt,
  options = [],
  selectedId,
  correctId,
  onSelect,
  reveal,
}) {
  const nextButtonRef = useRef(null)
  const headingId = useId()
  const answered = selectedId !== null && selectedId !== undefined
  const isCorrect = answered && selectedId === correctId

  useEffect(() => {
    if (answered) nextButtonRef.current?.focus()
  }, [answered])

  function optionClass(id) {
    const base = 'w-full rounded-sm border px-3 py-2 text-left font-medium transition-colors'
    if (!answered) return `${base} border-rule bg-paper text-ink hover:border-corporate hover:bg-fluorescent`
    if (id === correctId) return `${base} border-corporate bg-corporate text-on-corporate`
    if (id === selectedId) return `${base} border-rec bg-rec/10 text-ink line-through`
    return `${base} border-rule bg-paper text-ink-soft`
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-md border border-rule bg-paper-dim p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="text-2xl font-bold text-ink">
            {title}
          </h2>
          <p className="text-sm text-ink-soft">{description}</p>
        </div>
        <dl className="flex gap-4 font-mono text-xs uppercase tracking-wider">
          <div>
            <dt className="text-ink-soft">Streak</dt>
            <dd className="text-2xl font-semibold text-ink">{stats.score}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Best</dt>
            <dd className="text-2xl font-semibold text-corporate">{stats.best}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex-1">
        {status === 'idle' && (
          <button type="button" onClick={onStart} className={buttonStyles.primary}>
            Start the event
          </button>
        )}

        {status === 'loading' && (
          <div role="status" className="space-y-3">
            <span className="sr-only">Loading the next question…</span>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {status === 'error' && <ErrorState compact error={error} onRetry={onRetry} />}

        {status === 'ready' && (
          <>
            <div className="rounded-sm border border-rule bg-paper p-4">{prompt}</div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {options.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    disabled={answered}
                    onClick={() => onSelect(option.id)}
                    className={optionClass(option.id)}
                  >
                    {answered && option.id === correctId && <span aria-hidden="true">✓ </span>}
                    {answered && option.id === selectedId && option.id !== correctId && <span aria-hidden="true">✗ </span>}
                    {option.label}
                  </button>
                </li>
              ))}
            </ul>

            <div aria-live="polite" className="mt-4">
              {answered && (
                <div className="space-y-3">
                  <p className={`font-semibold ${isCorrect ? 'text-corporate' : 'text-rec'}`}>
                    {isCorrect ? 'Correct! The streak lives on.' : 'Wrong. The streak goes back to zero.'}
                  </p>
                  {reveal}
                  <button ref={nextButtonRef} type="button" onClick={onNext} className={buttonStyles.secondary}>
                    Next round →
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
