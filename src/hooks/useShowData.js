import { useMemo } from 'react'
import { getCast, getEpisodes, getSeasons, getShow } from '../services/tvmaze'
import { mergeOfficeData } from '../utils/matching'
import { useFetch } from './useFetch'
import { useOfficeSeasons } from './useOfficeSeasons'

/*
 * Named hooks for the show-wide TVMaze resources. Many pages need the same lists;
 * the cache layer makes sure each one is downloaded only once.
 */

export const useShow = () => useFetch('tvmaze:show', ({ signal }) => getShow({ signal }))
export const useEpisodes = () => useFetch('tvmaze:episodes', ({ signal }) => getEpisodes({ signal }))
export const useSeasons = () => useFetch('tvmaze:seasons', ({ signal }) => getSeasons({ signal }))
export const useCast = () => useFetch('tvmaze:cast', ({ signal }) => getCast({ signal }))

/**
 * TVMaze episodes enriched with Office API data (`episode.office`), progressively:
 * episodes render as soon as TVMaze answers; IMDb fields appear as seasons arrive.
 * If the Office API is unreachable, `office` stays null and the page keeps working.
 *
 * @param {number[]} [officeSeasons] Office seasons to load (default: all)
 */
export function useEpisodeArchive(officeSeasons) {
  const episodes = useEpisodes()
  const office = useOfficeSeasons(officeSeasons)

  const data = useMemo(
    () => (episodes.data ? mergeOfficeData(episodes.data, office.bySeason) : undefined),
    [episodes.data, office.bySeason],
  )

  return { ...episodes, data, office }
}
