import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cachedRequest, clearMemoryCache, peekCache } from '../services/cache'
import { ApiError, fetchJson } from '../services/http'
import { createRequestQueue } from '../services/requestQueue'

const flushTimers = () => new Promise((resolve) => setTimeout(resolve, 5))

describe('fetchJson', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('retries after HTTP 429 and then succeeds', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('slow down', { status: 429, headers: { 'Retry-After': '0' } }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchJson('https://api.example.test/x', { retries: 1 })).resolves.toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('throws an ApiError with a friendly message on 404', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })))
    const error = await fetchJson('https://api.example.test/missing', { retries: 0 }).catch((caught) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.isNotFound).toBe(true)
    expect(error.message).toMatch(/could not be found/)
  })

  it('reports invalid JSON as a damaged tape', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })))
    await expect(fetchJson('https://api.example.test/html', { retries: 0 })).rejects.toMatchObject({ kind: 'parse' })
  })
})

describe('cachedRequest', () => {
  beforeEach(() => clearMemoryCache())

  it('merges identical requests that are in flight at the same time', async () => {
    const loader = vi.fn(() => Promise.resolve(['episodes']))
    const [first, second] = await Promise.all([
      cachedRequest('dedupe', loader, { ttl: 1000 }),
      cachedRequest('dedupe', loader, { ttl: 1000 }),
    ])
    expect(loader).toHaveBeenCalledTimes(1)
    expect(first).toBe(second)
    expect(peekCache('dedupe')).toEqual(['episodes'])
  })

  it('survives a StrictMode-style unmount/remount without aborting or refetching', async () => {
    let loaderSignal
    let finish
    const loader = vi.fn((signal) => {
      loaderSignal = signal
      return new Promise((resolve) => (finish = resolve))
    })

    const firstMount = new AbortController()
    cachedRequest('strict', loader, { ttl: 1000, signal: firstMount.signal }).catch(() => {})
    firstMount.abort() // cleanup of the first effect run
    const secondMount = new AbortController()
    const result = cachedRequest('strict', loader, { ttl: 1000, signal: secondMount.signal })

    await flushTimers()
    expect(loaderSignal.aborted).toBe(false)
    finish('data')
    await expect(result).resolves.toBe('data')
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('aborts the real request once every caller has left', async () => {
    let loaderSignal
    const loader = vi.fn((signal) => {
      loaderSignal = signal
      return new Promise(() => {})
    })
    const caller = new AbortController()
    cachedRequest('leave', loader, { ttl: 1000, signal: caller.signal }).catch(() => {})
    caller.abort()
    await flushTimers()
    expect(loaderSignal.aborted).toBe(true)
  })

  it('does not cache errors, so a retry runs the loader again', async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('ok')
    await expect(cachedRequest('retry', loader, { ttl: 1000 })).rejects.toThrow('boom')
    await expect(cachedRequest('retry', loader, { ttl: 1000 })).resolves.toBe('ok')
    expect(loader).toHaveBeenCalledTimes(2)
  })
})

describe('createRequestQueue', () => {
  it('never runs more tasks at once than allowed', async () => {
    const schedule = createRequestQueue({ concurrency: 2 })
    let running = 0
    let peak = 0
    const task = () =>
      new Promise((resolve) => {
        running += 1
        peak = Math.max(peak, running)
        setTimeout(() => {
          running -= 1
          resolve()
        }, 5)
      })
    await Promise.all([schedule(task), schedule(task), schedule(task), schedule(task)])
    expect(peak).toBe(2)
  })

  it('keeps the minimum gap between task starts', async () => {
    const schedule = createRequestQueue({ concurrency: 1, minInterval: 30 })
    const starts = []
    const task = () => {
      starts.push(Date.now())
      return Promise.resolve()
    }
    await Promise.all([schedule(task), schedule(task), schedule(task)])
    expect(starts[1] - starts[0]).toBeGreaterThanOrEqual(25)
    expect(starts[2] - starts[1]).toBeGreaterThanOrEqual(25)
  })

  it('drops a waiting task when its caller cancels', async () => {
    const schedule = createRequestQueue({ concurrency: 1, minInterval: 20 })
    const second = vi.fn(() => Promise.resolve())
    const controller = new AbortController()
    const first = schedule(() => Promise.resolve('first'))
    const cancelled = schedule(second, controller.signal)
    controller.abort()
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' })
    await first
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(second).not.toHaveBeenCalled()
  })
})
