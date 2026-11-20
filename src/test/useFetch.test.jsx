// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFetch } from '../hooks/useFetch'
import { fetchJson } from '../services/http'

/** A fake fetch Response with a JSON body. */
function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const URL = 'https://api.example.test/shows/526'
const fetchShow = ({ signal }) => fetchJson(URL, { signal, retries: 0 })

describe('useFetch with a mocked fetch', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('starts in the loading state, then returns the data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ name: 'The Office' }))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useFetch('show', fetchShow))
    expect(result.current).toMatchObject({ loading: true, data: undefined, error: null })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toEqual({ name: 'The Office' })
    expect(result.current.error).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports a readable error, then recovers after retry()', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'down' }, 500))
      .mockResolvedValueOnce(jsonResponse({ name: 'The Office' }))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useFetch('show', fetchShow))
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.loading).toBe(false)
    expect(result.current.error.status).toBe(500)
    expect(result.current.error.message).toMatch(/server/i)

    act(() => result.current.retry())
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.data).toEqual({ name: 'The Office' }))
    expect(result.current.error).toBeNull()
  })

  it('turns a network failure into a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const { result } = renderHook(() => useFetch('show', fetchShow))
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.error.kind).toBe('network')
  })

  it('does not fetch while the key is null', () => {
    const fetcher = vi.fn()
    const { result } = renderHook(() => useFetch(null, fetcher))
    expect(fetcher).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
  })

  it('never shows stale data from a previous key', async () => {
    const fetcher = vi.fn(({ signal }) => (signal.aborted ? Promise.reject(new Error('aborted')) : Promise.resolve('value')))
    const { result, rerender } = renderHook(({ key }) => useFetch(key, fetcher), { initialProps: { key: 'a' } })
    await waitFor(() => expect(result.current.data).toBe('value'))

    rerender({ key: 'b' })
    expect(result.current).toMatchObject({ loading: true, data: undefined })
    await waitFor(() => expect(result.current.loading).toBe(false))
  })
})
