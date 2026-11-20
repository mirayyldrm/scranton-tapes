import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { isAbortError } from '../services/http'

/**
 * Runs an async request and tracks its state.
 *
 * @param {string|null} key  identifies the request; when it changes the request re-runs.
 *                           Pass null to skip fetching (e.g. while a dependency is missing).
 * @param {(ctx: { signal: AbortSignal }) => Promise<any>} fetcher
 * @returns {{ data: any, loading: boolean, error: Error|null, retry: () => void }}
 *
 * The result is stored together with the key/attempt it belongs to, so `loading` is derived
 * during render (no stale data from a previous key, no synchronous setState inside the effect).
 */
export function useFetch(key, fetcher) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ key: null, attempt: -1, data: undefined, error: null })

  // Always calls the latest fetcher without making it an effect dependency.
  const runFetcher = useEffectEvent((signal) => fetcher({ signal }))

  useEffect(() => {
    if (key == null) return undefined
    const controller = new AbortController()

    runFetcher(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, attempt, data, error: null })
      },
      (error) => {
        if (controller.signal.aborted || isAbortError(error)) return
        setResult({ key, attempt, data: undefined, error })
      },
    )

    // Unmount or key change: cancel this caller's interest in the request.
    return () => controller.abort()
  }, [key, attempt])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const settled = result.key === key && result.attempt === attempt

  return {
    data: settled ? result.data : undefined,
    error: settled ? result.error : null,
    loading: key != null && !settled,
    retry,
  }
}
