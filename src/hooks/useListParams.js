import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PAGE_SIZE } from '../utils/constants'
import { useDebounce } from './useDebounce'

/**
 * Shared state for listing pages, stored in the URL so filtered views can be shared,
 * bookmarked and restored with the back button:
 * - `params` / `setParam(name, value)`: URL query parameters (empty value removes it)
 * - `searchText` / `setSearchText`: the search box; written to `?q=` after a short debounce
 * - `visibleCount` / `loadMore()`: "Load more" paging, reset whenever the filters change
 * - `clearAll()`: removes every filter
 */
export function useListParams() {
  const [params, setSearchParams] = useSearchParams()
  const urlQuery = params.get('q') ?? ''

  const setParam = useCallback(
    (name, value) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (value === null || value === undefined || value === '') next.delete(name)
          else next.set(name, String(value))
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  // The input updates instantly; the URL (and therefore filtering) follows after a pause.
  const [searchText, setSearchText] = useState(urlQuery)
  const debouncedText = useDebounce(searchText.trim(), 250)
  const syncQuery = useEffectEvent((text) => {
    if (text !== urlQuery) setParam('q', text)
  })
  useEffect(() => {
    syncQuery(debouncedText)
  }, [debouncedText])

  // Paging is remembered together with the filters it belongs to, so changing a filter resets it.
  const filtersKey = params.toString()
  const [paging, setPaging] = useState({ key: filtersKey, count: PAGE_SIZE })
  const visibleCount = paging.key === filtersKey ? paging.count : PAGE_SIZE
  const loadMore = () => setPaging({ key: filtersKey, count: visibleCount + PAGE_SIZE })

  const clearAll = () => {
    setSearchText('')
    setSearchParams({}, { replace: true })
  }

  return { params, setParam, searchText, setSearchText, query: urlQuery, visibleCount, loadMore, clearAll }
}
