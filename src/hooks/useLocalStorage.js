import { useEffect, useState } from 'react'

function readValue(key, initialValue) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? initialValue : JSON.parse(raw)
  } catch {
    return initialValue // storage blocked or corrupted value
  }
}

/**
 * useState that persists to localStorage (for small user preferences such as
 * Halloween mode or the best Olympics score).
 * @template T
 * @param {string} key
 * @param {T} initialValue
 * @returns {[T, (value: T | ((previous: T) => T)) => void]}
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => readValue(key, initialValue))

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Ignore: the preference just won't survive a reload.
    }
  }, [key, value])

  return [value, setValue]
}
