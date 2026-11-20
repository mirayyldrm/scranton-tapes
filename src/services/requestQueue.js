/**
 * A tiny request scheduler that limits how many requests run at once and how
 * soon one may start after the previous one. Used to stay under API rate limits.
 */

function createAbortError() {
  return new DOMException('The request was cancelled.', 'AbortError')
}

/**
 * @param {object} options
 * @param {number} [options.concurrency] maximum tasks running at the same time
 * @param {number} [options.minInterval] minimum milliseconds between two task starts
 * @returns {(task: () => Promise<any>, signal?: AbortSignal) => Promise<any>}
 */
export function createRequestQueue({ concurrency = 1, minInterval = 0 } = {}) {
  const waiting = []
  let running = 0
  let lastStart = 0
  let timer = null

  function startNext() {
    if (timer || running >= concurrency || waiting.length === 0) return

    const wait = lastStart + minInterval - Date.now()
    if (wait > 0) {
      timer = setTimeout(() => {
        timer = null
        startNext()
      }, wait)
      return
    }

    const job = waiting.shift()
    job.signal?.removeEventListener('abort', job.onAbort)
    running += 1
    lastStart = Date.now()
    job
      .task()
      .then(job.resolve, job.reject)
      .finally(() => {
        running -= 1
        startNext()
      })
    startNext() // fill remaining concurrency slots
  }

  return function schedule(task, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(createAbortError())
        return
      }
      const job = { task, resolve, reject, signal, onAbort: null }
      // A cancelled job that has not started yet simply leaves the line.
      job.onAbort = () => {
        const index = waiting.indexOf(job)
        if (index !== -1) waiting.splice(index, 1)
        reject(createAbortError())
      }
      signal?.addEventListener('abort', job.onAbort, { once: true })
      waiting.push(job)
      startNext()
    })
  }
}
