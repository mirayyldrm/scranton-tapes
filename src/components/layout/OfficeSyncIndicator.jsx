import { useOfficeSyncStatus } from '../../hooks/useOfficeSeasons'

/**
 * Small viewfinder status line shown while IMDb data is being downloaded in the background,
 * e.g. "Syncing IMDb tapes 4/9". Hidden when nothing is loading.
 */
export default function OfficeSyncIndicator() {
  const { loaded, total, running } = useOfficeSyncStatus()
  if (!running) return null

  return (
    <div className="flex items-center gap-2 rounded-sm bg-ink/80 px-2 py-1 text-paper">
      <span className="h-2 w-2 rounded-full bg-postit motion-safe:animate-shimmer" />
      Syncing IMDb tapes {loaded}/{total}
    </div>
  )
}
