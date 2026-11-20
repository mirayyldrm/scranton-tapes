import { useCallback, useEffect, useMemo, useState } from 'react'
import { isAbortError } from '../services/http'
import { getSeasonGuestCast } from '../services/tvmaze'
import { buildGuestIndex } from '../utils/people'
import { useCast, useSeasons } from './useShowData'

/**
 * Downloads the guest cast of every season (one request per season) and builds the guest index.
 * Reports progress while the "tapes" are being reviewed, e.g. { done: 3, total: 9 }.
 *
 * @returns {{ index?: { people: Map, visitorsByEpisode: Map }, loading: boolean, error: Error|null,
 *            retry: () => void, progress: { done: number, total: number } }}
 */
export function useGuestIndex() {
  const seasons = useSeasons()
  const cast = useCast()
  const [attempt, setAttempt] = useState(0)
  const [run, setRun] = useState({ key: null, results: {}, error: null })

  const seasonIdsKey = seasons.data ? seasons.data.map((season) => season.id).join(',') : null
  const runKey = seasonIdsKey ? `${seasonIdsKey}|${attempt}` : null

  useEffect(() => {
    if (!seasonIdsKey) return undefined
    const controller = new AbortController()
    const key = `${seasonIdsKey}|${attempt}`

    for (const seasonId of seasonIdsKey.split(',').map(Number)) {
      getSeasonGuestCast(seasonId, { signal: controller.signal }).then(
        (episodes) => {
          if (controller.signal.aborted) return
          setRun((previous) => {
            const results = previous.key === key ? previous.results : {}
            return { key, results: { ...results, [seasonId]: episodes }, error: previous.key === key ? previous.error : null }
          })
        },
        (error) => {
          if (controller.signal.aborted || isAbortError(error)) return
          setRun((previous) => ({ key, results: previous.key === key ? previous.results : {}, error }))
        },
      )
    }
    return () => controller.abort()
  }, [seasonIdsKey, attempt])

  const current = run.key === runKey ? run : { results: {}, error: null }
  const total = seasons.data?.length ?? 0
  const done = Object.keys(current.results).length
  const complete = total > 0 && done === total

  const index = useMemo(() => {
    if (!complete || !cast.data || !seasons.data) return undefined
    const mainCastIds = new Set(cast.data.map((credit) => credit.person.id))
    return buildGuestIndex(
      seasons.data.map((season) => current.results[season.id]),
      mainCastIds,
    )
  }, [complete, cast.data, seasons.data, current.results])

  const error = seasons.error ?? cast.error ?? current.error
  const { retry: retrySeasons } = seasons
  const { retry: retryCast } = cast

  const retry = useCallback(() => {
    retrySeasons()
    retryCast()
    setAttempt((value) => value + 1)
  }, [retrySeasons, retryCast])

  return { index, loading: !index && !error, error, retry, progress: { done, total } }
}
