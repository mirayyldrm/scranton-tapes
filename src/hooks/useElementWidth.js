import { useEffect, useRef, useState } from 'react'

/**
 * Measures an element's width and keeps it up to date (ResizeObserver).
 * Charts use it to draw in real pixels, so text never shrinks on small screens.
 * @returns {[import('react').RefObject<HTMLElement>, number]} ref to attach, current width
 */
export function useElementWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}
