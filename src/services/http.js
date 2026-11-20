/**
 * Low-level HTTP helper shared by every API client.
 * Adds a timeout, readable error messages and retries for rate limits (HTTP 429).
 */

/** Error type the UI understands: `status` is the HTTP status (0 for network/timeouts). */
export class ApiError extends Error {
  constructor(message, { status = 0, kind = 'http', url = '', cause } = {}) {
    super(message, { cause })
    this.name = 'ApiError'
    this.status = status
    this.kind = kind // 'http' | 'network' | 'timeout' | 'parse'
    this.url = url
  }

  get isNotFound() {
    return this.status === 404
  }
}

/** True when an error only means "the caller cancelled", which the UI should ignore. */
export function isAbortError(error) {
  return error?.name === 'AbortError'
}

function createAbortError() {
  return new DOMException('The request was cancelled.', 'AbortError')
}

/** Human-readable messages for common failure types. */
function messageForStatus(status) {
  if (status === 400 || status === 404) return 'This tape could not be found in the archive.'
  if (status === 429) return 'Too many requests: the archive asked us to slow down.'
  if (status >= 500) return 'The archive server is out of toner (server error).'
  return `The archive answered with an unexpected status (${status}).`
}

/** Resolves after `ms`, or rejects early if `signal` aborts. */
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError())
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(createAbortError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/** Combines several AbortSignals into one (uses AbortSignal.any when available). */
function anySignal(signals) {
  const active = signals.filter(Boolean)
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(active)
  const controller = new AbortController()
  for (const signal of active) {
    if (signal.aborted) {
      controller.abort(signal.reason)
      break
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true })
  }
  return controller.signal
}

/** Parses a Retry-After header (seconds or HTTP date) into milliseconds. */
function parseRetryAfter(value) {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now())
}

/** Exponential backoff with a little jitter so parallel clients do not retry in lockstep. */
function backoffDelay(attempt, base) {
  return base * 2 ** attempt + Math.round(Math.random() * 250)
}

/**
 * Fetches a URL and parses JSON.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]   cancels the request (e.g. component unmount)
 * @param {number} [options.timeout]       milliseconds before giving up on one attempt
 * @param {number} [options.retries]       extra attempts after a 429 (or a network error, see below)
 * @param {number} [options.backoffBase]   base delay for exponential backoff
 * @param {boolean} [options.retryOnNetworkError] also retry "Failed to fetch" errors. Useful behind
 *   Cloudflare, whose 429 pages carry no CORS header and therefore look like network errors.
 * @param {RequestInit} [options.init]     extra fetch options (e.g. { cache: 'no-store' })
 */
export async function fetchJson(url, options = {}) {
  const {
    signal,
    timeout = 10_000,
    retries = 2,
    backoffBase = 1_000,
    retryOnNetworkError = false,
    init = {},
  } = options

  for (let attempt = 0; ; attempt += 1) {
    if (signal?.aborted) throw createAbortError()

    const timeoutController = new AbortController()
    const timer = setTimeout(() => timeoutController.abort(), timeout)
    const canRetry = attempt < retries

    let response
    try {
      response = await fetch(url, {
        ...init,
        headers: { Accept: 'application/json', ...init.headers },
        signal: anySignal([signal, timeoutController.signal]),
      })
    } catch (error) {
      clearTimeout(timer)
      if (signal?.aborted) throw createAbortError()
      if (timeoutController.signal.aborted) {
        // No automatic retry here: the user gets a Retry button instead of a long wait.
        throw new ApiError('The camera timed out waiting for the archive. Please try again.', {
          kind: 'timeout',
          url,
          cause: error,
        })
      }
      if (retryOnNetworkError && canRetry) {
        await sleep(backoffDelay(attempt, backoffBase), signal)
        continue
      }
      throw new ApiError('Could not reach the archive. Check your internet connection.', {
        kind: 'network',
        url,
        cause: error,
      })
    }
    clearTimeout(timer)

    if (response.status === 429 && canRetry) {
      const wait = parseRetryAfter(response.headers.get('Retry-After')) ?? backoffDelay(attempt, backoffBase)
      await sleep(wait, signal)
      continue
    }

    if (!response.ok) {
      throw new ApiError(messageForStatus(response.status), { status: response.status, url })
    }

    try {
      return await response.json()
    } catch (error) {
      if (signal?.aborted) throw createAbortError()
      throw new ApiError('The tape is damaged: the archive sent unreadable data.', {
        status: response.status,
        kind: 'parse',
        url,
        cause: error,
      })
    }
  }
}
