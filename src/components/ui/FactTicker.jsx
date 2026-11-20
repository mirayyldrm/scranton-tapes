import { useEffect, useState } from 'react'
import { getSnapshot } from '../../services/officeSeasonStore'
import { peekShowData } from '../../services/tvmaze'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { buildArchiveFacts, GENERAL_FACTS } from '../../utils/facts'

const ROTATE_MS = 3500

/** Facts from data that is already cached (real numbers) first, then the general ones. */
function collectFacts() {
  return [...buildArchiveFacts({ ...peekShowData(), officeBySeason: getSnapshot().bySeason }), ...GENERAL_FACTS]
}

/**
 * Dwight-style "FACT:" lines shown while content loads, e.g. "FACT: The archive holds 202 episodes."
 * Facts rotate every few seconds (slower when reduced motion is on). Decorative: the
 * surrounding LoadingState already announces "Loading…" to screen readers.
 */
export default function FactTicker() {
  const reducedMotion = useReducedMotion()
  const [facts] = useState(collectFacts) // read once, when the loading state appears
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIndex((value) => (value + 1) % facts.length), reducedMotion ? ROTATE_MS * 2 : ROTATE_MS)
    return () => clearInterval(id)
  }, [facts.length, reducedMotion])

  return (
    <p aria-hidden="true" className="mb-4 min-h-8 font-hand text-2xl leading-tight text-ink-soft">
      <span key={index} className="inline-block motion-safe:animate-reveal">
        {facts[index]}
      </span>
    </p>
  )
}
