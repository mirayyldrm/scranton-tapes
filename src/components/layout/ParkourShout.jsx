/**
 * The big "PARKOUR!" across the screen while the cards do their tricks.
 * Decorative (aria-hidden); the Layout announces "Parkour!" in a status region.
 * With reduced motion the text simply appears and disappears without moving.
 */
export default function ParkourShout() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] grid place-items-center overflow-hidden px-4">
      <p className="font-mono text-6xl font-black italic uppercase tracking-tight text-rec [text-shadow:4px_4px_0_var(--color-paper),8px_8px_0_rgba(0,0,0,0.25)] motion-safe:animate-parkour-shout sm:text-8xl lg:text-9xl">
        Parkour!
      </p>
    </div>
  )
}
