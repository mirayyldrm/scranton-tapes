import { useEffect } from 'react'
import { SITE_NAME } from '../utils/constants'

/**
 * Sets the browser tab title for the current page, e.g. "Footage Archive · The Scranton Tapes".
 * @param {string} [title] page title; omit for the plain site name
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  }, [title])
}
