/** Corner spider web: spokes from the corner plus sagging threads between them. */
function SpiderWeb({ className = '' }) {
  const spokes = [0, 18, 36, 54, 72, 90].map((degrees) => (degrees * Math.PI) / 180)
  const point = (angle, radius) => [Math.cos(angle) * radius, Math.sin(angle) * radius]
  const rings = [28, 56, 84, 112]

  return (
    <svg viewBox="0 0 130 130" className={className} fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
      {spokes.map((angle) => {
        const [x, y] = point(angle, 125)
        return <line key={angle} x1="0" y1="0" x2={x} y2={y} />
      })}
      {rings.map((radius) =>
        spokes.slice(1).map((angle, index) => {
          const [x1, y1] = point(spokes[index], radius)
          const [x2, y2] = point(angle, radius)
          // The control point sits slightly inwards, so the thread sags.
          const [cx, cy] = point((spokes[index] + angle) / 2, radius * 0.86)
          return <path key={`${radius}-${angle}`} d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} />
        }),
      )}
    </svg>
  )
}

/**
 * Halloween mode decorations, drawn inside the (decorative, click-through) viewfinder:
 * spider webs in the top corners and a spider dangling on its thread.
 */
export default function HalloweenDecorations() {
  return (
    <>
      <SpiderWeb className="absolute left-0 top-14 h-28 w-28 text-ink-soft/50 sm:h-36 sm:w-36" />
      <SpiderWeb className="absolute right-0 top-14 h-28 w-28 -scale-x-100 text-ink-soft/50 sm:h-36 sm:w-36" />
      <div className="absolute right-16 top-14 flex origin-top flex-col items-center motion-safe:animate-dangle sm:right-28">
        <span className="h-20 w-px bg-ink-soft/60" />
        <svg viewBox="0 0 24 20" className="h-5 w-6 text-ink" fill="currentColor" stroke="currentColor" strokeWidth="1.2">
          <ellipse cx="12" cy="11" rx="4" ry="5" stroke="none" />
          <circle cx="12" cy="5" r="2.5" stroke="none" />
          <path d="M8 9 L2 5 M8 11 L1 11 M8 13 L2 17 M16 9 L22 5 M16 11 L23 11 M16 13 L22 17" fill="none" />
        </svg>
      </div>
    </>
  )
}
