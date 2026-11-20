import { MOTION_HEIGHT, MOTION_WIDTH } from '../../../utils/motion'

/**
 * Small window that shows what the motion detector sees: pixels marked as motion (after
 * erosion and dilation) are white, everything else is the dimmed grayscale camera image.
 * FireDrill draws into the canvas; this component only lays it out.
 *
 * @param {{ canvasRef: import('react').Ref<HTMLCanvasElement>, motionPercent: number, active: boolean }} props
 */
export default function MotionMap({ canvasRef, motionPercent, active }) {
  return (
    <figure className="w-44 rounded-md border border-white/30 bg-[#0f1318]/90 p-2 text-[#f7f4ec] shadow-lg sm:w-56">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-black">
        <canvas ref={canvasRef} width={MOTION_WIDTH} height={MOTION_HEIGHT} aria-hidden="true" className="h-full w-full [image-rendering:pixelated]" />
        {!active && (
          <p className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-[#f7f4ec]/80">Waiting for the camera…</p>
        )}
      </div>
      <figcaption className="mt-1.5 flex justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
        <span>Motion map</span>
        <span>Motion {motionPercent}%</span>
      </figcaption>
      <p className="mt-1 text-[11px] leading-snug text-[#f7f4ec]/80">White = movement the detector found.</p>
    </figure>
  )
}
