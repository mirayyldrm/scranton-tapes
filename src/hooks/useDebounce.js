import { useEffect, useState } from 'react'

/**
 * Returns `value` only after it stopped changing for `delay` ms.
 * Used so search fields filter (and update the URL) once the user pauses typing.
 */
export function useDebounce(value, delay = 250) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
