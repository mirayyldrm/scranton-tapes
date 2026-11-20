import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useCamera } from '../../../hooks/useCamera'
import { useLocalStore } from '../../../hooks/useLocalStore'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { fireDrillStore } from '../../../services/fireDrillStore'
import { describeMediaError } from '../../../utils/media'
import {
  applyMotionToGrid,
  dilate,
  erode,
  frameDiff,
  mirrorX,
  MOTION_HEIGHT,
  MOTION_WIDTH,
  motionRatio,
  SENSITIVITY_THRESHOLDS,
  threshold,
  toGrayscale,
} from '../../../utils/motion'
import {
  clearAlong,
  clearCircle,
  clearedPercent,
  createSmokeGrid,
  diffuseSmoke,
  DRILL_GOAL,
  formatDrillTime,
  smokeTotal,
  updateBest,
  valueNoise,
} from '../../../utils/smoke'
import { buttonStyles } from '../../../utils/styles'
import MotionMap from './MotionMap'

const GRID_COLS = 64
const DIFFUSION_PER_SECOND = 1.2 // how fast smoke drifts back into cleared air
const BRUSH_RADIUS = 4.5 // grid cells
const BRUSH_STRENGTH = 0.35
const FAN_STEP = 2.5 // grid cells per arrow-key press
const MOTION_STRENGTH = 0.35 // density removed per processed frame at 100% motion
const PROCESS_EVERY_MS = 55 // ≈ 18 camera frames per second are analysed
const CAMERA_WARMUP_MS = 700 // ignore the first frames while the camera adjusts its exposure
const UI_EVERY_MS = 100 // React state (percent, timer) updates at most 10× per second

const MODE_LABELS = { camera: 'camera', pointer: 'mouse, finger & keyboard' }
const PRIVACY_NOTE = 'Your camera image never leaves this device. Frames are processed in this browser tab and thrown away.'

/** Grid size for a screen: 64 columns, rows following the screen's shape. */
function gridSizeFor(width, height) {
  const rows = Math.round((GRID_COLS * height) / Math.max(1, width))
  return { cols: GRID_COLS, rows: Math.min(140, Math.max(20, rows || 36)) }
}

function createSimulation({ cols, rows }) {
  const grid = createSmokeGrid(cols, rows)
  return { cols, rows, grid, spare: new Float32Array(grid.length), total: smokeTotal(grid) }
}

/** Reusable pixel buffers for the camera pipeline (no allocations per frame). */
function createCameraBuffers() {
  const size = MOTION_WIDTH * MOTION_HEIGHT
  return {
    gray: new Uint8ClampedArray(size),
    current: new Uint8ClampedArray(size),
    previous: new Uint8ClampedArray(size),
    diff: new Uint8ClampedArray(size),
    mask: new Uint8Array(size),
    eroded: new Uint8Array(size),
    opened: new Uint8Array(size),
    hasPrevious: false,
  }
}

/**
 * Dwight's Fire Drill: full-screen smoke that the visitor clears by waving at the camera
 * (hand-written frame differencing, see utils/motion.js) or by dragging with a mouse or
 * finger, or with the arrow keys. Rendered in a native <dialog> (focus stays inside,
 * Escape stops the drill). Unmounting stops the animation loop, the camera and the sound.
 *
 * @param {{ alarm: ReturnType<typeof import('../../../services/alarmSound').createAlarm>, onClose: () => void }} props
 */
export default function FireDrill({ alarm, onClose }) {
  const dialogRef = useRef(null)
  const areaRef = useRef(null)
  const smokeCanvasRef = useRef(null)
  const textureRef = useRef(null)
  const frameCanvasRef = useRef(null)
  const motionMapRef = useRef(null)
  const firstChoiceRef = useRef(null)
  const sim = useRef(null)
  const buffers = useRef(null)
  const loop = useRef({ lastProcess: 0, lastUi: 0, startedAt: null, cameraSince: 0, finished: false, lastPoint: null })

  const camera = useCamera()
  const reducedMotion = useReducedMotion()
  const best = useLocalStore(fireDrillStore)

  const [gridSize, setGridSize] = useState(() => gridSizeFor(window.innerWidth, window.innerHeight))
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight })
  const [phase, setPhase] = useState('choose') // choose | running | done
  const [mode, setMode] = useState(null) // 'pointer' | 'camera'
  const [progress, setProgress] = useState({ percent: 0, elapsed: 0 })
  const [motionPercent, setMotionPercent] = useState(0)
  const [result, setResult] = useState(null)
  const [cameraNote, setCameraNote] = useState(null)
  const [muted, setMuted] = useState(false)
  const [showMap, setShowMap] = useState(true)
  const [sensitivity, setSensitivity] = useState('normal')
  const [fan, setFan] = useState(null) // keyboard fan position in grid cells

  // Open as a modal (top layer: above the viewfinder, unaffected by page transitions).
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    firstChoiceRef.current?.focus() // start keyboard users on the always-available option
  }, [])

  // Keep the canvas the size of the screen (rotation, window resize).
  useEffect(() => {
    const area = areaRef.current
    if (!area) return undefined
    const observer = new ResizeObserver(([entry]) =>
      setViewport({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }),
    )
    observer.observe(area)
    return () => observer.disconnect()
  }, [])

  // The alarm sound belongs to this drill: silence it when the drill closes.
  useEffect(() => () => alarm?.close(), [alarm])

  /** Fresh smoke for a new run. */
  function refillSmoke() {
    const rect = areaRef.current?.getBoundingClientRect()
    const size = gridSizeFor(rect?.width || window.innerWidth, rect?.height || window.innerHeight)
    sim.current = createSimulation(size)
    setGridSize(size)
    setProgress({ percent: 0, elapsed: 0 })
    setFan({ x: size.cols / 2, y: size.rows / 2 })
  }

  function startTimer() {
    Object.assign(loop.current, { startedAt: performance.now(), finished: false, lastUi: 0 })
  }

  async function startRun(nextMode) {
    refillSmoke()
    setResult(null)
    setCameraNote(null)
    setMode(nextMode)
    setPhase('running')
    loop.current.startedAt = null
    loop.current.finished = false

    if (nextMode === 'pointer') {
      camera.stop()
      startTimer()
      setTimeout(() => areaRef.current?.focus(), 0) // after re-render: arrow keys work right away
      return
    }
    if (camera.status === 'active') {
      startTimer()
      return
    }
    const ok = await camera.start() // the permission prompt time is not counted
    if (ok) {
      buffers.current = createCameraBuffers()
      loop.current.cameraSince = performance.now()
      refillSmoke()
      startTimer()
    } else {
      // Denied, missing or busy camera: explain, then carry on with mouse and keyboard.
      setCameraNote(true)
      setMode('pointer')
      startTimer()
      areaRef.current?.focus()
    }
  }

  function finish(elapsed) {
    loop.current.finished = true
    camera.stop()
    alarm?.ding()
    const { best: nextBest, isRecord } = updateBest(best, mode, elapsed)
    if (isRecord) fireDrillStore.set(nextBest)
    setResult({ ms: elapsed, mode, isRecord, best: nextBest[mode] })
    setProgress((current) => ({ ...current, percent: Math.max(current.percent, DRILL_GOAL), elapsed }))
    setPhase('done')
  }

  function close() {
    camera.stop()
    dialogRef.current?.close()
    onClose()
  }

  /** Runs the camera pipeline on one frame (see utils/motion.js for each step). */
  function analyseCameraFrame(now, state) {
    const video = camera.videoRef.current
    const canvas = frameCanvasRef.current
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return
    buffers.current ??= createCameraBuffers()
    const b = buffers.current
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.drawImage(video, 0, 0, MOTION_WIDTH, MOTION_HEIGHT)
    const { data } = context.getImageData(0, 0, MOTION_WIDTH, MOTION_HEIGHT)

    toGrayscale(data, MOTION_WIDTH, MOTION_HEIGHT, b.gray)
    mirrorX(b.gray, MOTION_WIDTH, MOTION_HEIGHT, b.current)
    if (b.hasPrevious && now - loop.current.cameraSince > CAMERA_WARMUP_MS) {
      frameDiff(b.previous, b.current, b.diff)
      threshold(b.diff, SENSITIVITY_THRESHOLDS[sensitivity], b.mask)
      erode(b.mask, MOTION_WIDTH, MOTION_HEIGHT, b.eroded)
      dilate(b.eroded, MOTION_WIDTH, MOTION_HEIGHT, b.opened)
      const next = applyMotionToGrid(state.grid, state.cols, state.rows, b.opened, MOTION_WIDTH, MOTION_HEIGHT, MOTION_STRENGTH, state.spare)
      state.spare = state.grid
      state.grid = next
      if (showMap) drawMotionMap(b.current, b.opened)
      loop.current.motion = Math.round(motionRatio(b.opened) * 100)
    }
    // The current frame becomes the previous one (swap buffers instead of copying).
    ;[b.previous, b.current] = [b.current, b.previous]
    b.hasPrevious = true
  }

  function drawMotionMap(gray, mask) {
    const canvas = motionMapRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    const image = context.createImageData(MOTION_WIDTH, MOTION_HEIGHT)
    for (let pixel = 0, byte = 0; pixel < mask.length; pixel += 1, byte += 4) {
      const value = mask[pixel] ? 255 : gray[pixel] * 0.35
      image.data[byte] = value
      image.data[byte + 1] = value
      image.data[byte + 2] = value
      image.data[byte + 3] = 255
    }
    context.putImageData(image, 0, 0)
  }

  /** Paints the density grid as soft, slowly billowing smoke. */
  function drawSmoke(now, state) {
    const canvas = smokeCanvasRef.current
    const texture = textureRef.current
    if (!canvas || !texture || texture.width !== state.cols || texture.height !== state.rows) return
    const textureContext = texture.getContext('2d')
    const image = textureContext.createImageData(state.cols, state.rows)
    const t = reducedMotion ? 0 : now / 1000
    for (let y = 0; y < state.rows; y += 1) {
      for (let x = 0; x < state.cols; x += 1) {
        const cell = y * state.cols + x
        const noise = 0.65 * valueNoise(x * 0.16 + t * 0.22, y * 0.16 - t * 0.38) + 0.35 * valueNoise(x * 0.4 - t * 0.3, y * 0.4 + t * 0.1)
        const shade = 120 + noise * 95
        const alpha = Math.min(1, state.grid[cell] * (0.9 + 0.4 * noise))
        const byte = cell * 4
        image.data[byte] = shade
        image.data[byte + 1] = shade
        image.data[byte + 2] = shade + 6
        image.data[byte + 3] = alpha * 255
      }
    }
    textureContext.putImageData(image, 0, 0)
    const context = canvas.getContext('2d')
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(texture, 0, 0, canvas.width, canvas.height) // the small grid stretched = soft edges
  }

  /** One animation frame: drift, camera analysis, drawing, progress. */
  const onFrame = useEffectEvent((now, seconds) => {
    sim.current ??= createSimulation(gridSize)
    const state = sim.current
    const next = diffuseSmoke(state.grid, state.cols, state.rows, Math.min(1, DIFFUSION_PER_SECOND * seconds), state.spare)
    state.spare = state.grid
    state.grid = next

    const timer = loop.current
    if (phase === 'running' && mode === 'camera' && camera.status === 'active' && now - timer.lastProcess >= PROCESS_EVERY_MS) {
      timer.lastProcess = now
      analyseCameraFrame(now, state)
    }
    drawSmoke(now, state)

    if (phase !== 'running' || timer.startedAt == null || timer.finished || now - timer.lastUi < UI_EVERY_MS) return
    timer.lastUi = now
    const elapsed = Math.round(now - timer.startedAt)
    const percent = clearedPercent(state.grid, state.total)
    setProgress({ percent: Math.floor(percent), elapsed })
    setMotionPercent(timer.motion ?? 0)
    if (percent >= DRILL_GOAL) finish(elapsed)
  })

  // requestAnimationFrame loop for as long as the drill is open; cancelled on unmount.
  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      onFrame(now, seconds)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const canWipe = phase === 'running' && mode === 'pointer'

  function toGridPoint(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const state = sim.current
    return {
      x: ((event.clientX - rect.left) / rect.width) * state.cols,
      y: ((event.clientY - rect.top) / rect.height) * state.rows,
    }
  }

  function handlePointerDown(event) {
    if (!canWipe || !sim.current) return
    event.currentTarget.setPointerCapture?.(event.pointerId) // keep the stroke when leaving the area
    const point = toGridPoint(event)
    const state = sim.current
    state.grid = clearCircle(state.grid, state.cols, state.rows, point.x, point.y, BRUSH_RADIUS, BRUSH_STRENGTH)
    loop.current.lastPoint = point
  }

  function handlePointerMove(event) {
    const from = loop.current.lastPoint
    if (!canWipe || !from || !sim.current) return
    const to = toGridPoint(event)
    const state = sim.current
    state.grid = clearAlong(state.grid, state.cols, state.rows, from, to, BRUSH_RADIUS, BRUSH_STRENGTH)
    loop.current.lastPoint = to
  }

  const endStroke = () => {
    loop.current.lastPoint = null
  }

  /** Keyboard: arrows move the fan (clearing as it goes), Space blows a wider gust. */
  function handleKeyDown(event) {
    if (!canWipe || !sim.current || !fan) return
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const state = sim.current
    if (moves[event.key]) {
      event.preventDefault()
      const [dx, dy] = moves[event.key]
      const to = {
        x: Math.min(state.cols, Math.max(0, fan.x + dx * FAN_STEP)),
        y: Math.min(state.rows, Math.max(0, fan.y + dy * FAN_STEP)),
      }
      state.grid = clearAlong(state.grid, state.cols, state.rows, fan, to, BRUSH_RADIUS, BRUSH_STRENGTH * 1.5)
      setFan(to)
    } else if (event.key === ' ') {
      event.preventDefault()
      state.grid = clearCircle(state.grid, state.cols, state.rows, fan.x, fan.y, BRUSH_RADIUS * 2, BRUSH_STRENGTH * 2)
    }
  }

  function toggleMute() {
    alarm?.setMuted(!muted)
    setMuted(!muted)
  }

  const decade = Math.floor(progress.percent / 10) * 10
  const cameraUnsupported = camera.status === 'unsupported'
  const waitingForCamera = phase === 'running' && mode === 'camera' && camera.status === 'requesting'
  const barButtonShape = 'rounded-sm border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider'
  const barButton = `${barButtonShape} border-[#f7f4ec]/40 text-[#f7f4ec] hover:bg-[#f7f4ec]/10`

  return (
    <dialog
      ref={dialogRef}
      aria-label="Dwight's fire drill"
      onCancel={(event) => {
        event.preventDefault() // Escape: we close it ourselves, so everything is cleaned up
        close()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-ink/10"
    >
      {/* Smoke area: drag to wipe, or focus it and use the arrow keys */}
      <div
        ref={areaRef}
        tabIndex={canWipe ? 0 : -1}
        aria-label="Smoke. Drag across it to wave it away, or move the fan with the arrow keys and press Space to blow."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onKeyDown={handleKeyDown}
        className={`absolute inset-0 touch-none select-none focus:outline-none ${canWipe ? 'cursor-crosshair' : ''}`}
      >
        {/* A light CSS blur hides the grid cells; the slight zoom hides the blurred edges */}
        <canvas
          ref={smokeCanvasRef}
          width={viewport.width}
          height={viewport.height}
          aria-hidden="true"
          className="h-full w-full scale-[1.04] blur-md"
        />
        {canWipe && fan && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-4xl drop-shadow motion-safe:animate-spin"
            style={{ left: `${(fan.x / gridSize.cols) * 100}%`, top: `${(fan.y / gridSize.rows) * 100}%` }}
          >
            🌀
          </span>
        )}
      </div>

      {/* Hidden work surfaces: the small smoke texture, the camera frame and the video itself */}
      <canvas ref={textureRef} width={gridSize.cols} height={gridSize.rows} hidden />
      <canvas ref={frameCanvasRef} width={MOTION_WIDTH} height={MOTION_HEIGHT} hidden />
      {/* Not display:none: iOS Safari only delivers frames for a rendered video element */}
      <video ref={camera.videoRef} muted playsInline autoPlay aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0" />

      {/* Slow red glow while the alarm is on (no flashing; still with reduced motion) */}
      {phase !== 'done' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_rgba(220,38,38,0.55)] motion-safe:animate-alarm-pulse" />
      )}

      {/* Top bar: progress, timer and controls */}
      <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-[#1d232b]/90 px-3 py-2 text-[#f7f4ec] sm:px-5">
        <p className="font-mono text-sm font-bold uppercase tracking-[0.2em]">
          <span aria-hidden="true">🚨 </span>Fire drill
        </p>
        {/* Phones: progress gets its own full-width row under the title and buttons */}
        <div className="order-last flex w-full items-center gap-3 sm:order-none sm:w-auto sm:min-w-40 sm:flex-1">
          <span className="whitespace-nowrap font-mono text-xs uppercase tracking-wider">Smoke cleared: {progress.percent}%</span>
          <span aria-hidden="true" className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-white/20">
            <span className="block h-full rounded-full bg-[#7ed36f]" style={{ width: `${Math.min(100, (progress.percent / DRILL_GOAL) * 100)}%` }} />
          </span>
          <span className="font-mono text-xs tabular-nums">{formatDrillTime(progress.elapsed)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={muted} onClick={toggleMute} className={barButton}>
            {muted ? 'Unmute' : 'Mute'}
          </button>
          {mode === 'camera' && phase === 'running' && (
            <button type="button" aria-pressed={showMap} onClick={() => setShowMap((value) => !value)} className={barButton}>
              Motion map
            </button>
          )}
          <button type="button" onClick={close} className={`${barButtonShape} border-[#ff6b5e] text-[#ffb3ab] hover:bg-[#ff6b5e]/15`}>
            Stop drill (Esc)
          </button>
        </div>
      </div>

      {/* Screen readers hear progress in 10% steps, not every frame */}
      <p role="status" className="sr-only">
        {phase === 'running' && decade > 0 ? `Smoke cleared: ${decade}%` : ''}
        {phase === 'done' && result ? `Fire drill complete in ${formatDrillTime(result.ms)}.` : ''}
      </p>

      {phase === 'choose' && (
        <div className="absolute inset-0 grid place-items-center p-4 pt-24">
          <div className="w-full max-w-md rounded-md border-2 border-[#c4302b] bg-paper p-5 shadow-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-rec">Emergency procedure</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">The office is filling with smoke!</h2>
            <p className="mt-2 text-ink-soft">
              Dwight has started a surprise fire drill. Clear at least {DRILL_GOAL}% of the smoke to end it.
            </p>
            <div className="mt-5 grid gap-3">
              <button type="button" onClick={() => startRun('camera')} disabled={cameraUnsupported} className={buttonStyles.primary}>
                <span aria-hidden="true">🖐</span> Wave at the camera
              </button>
              <p className="-mt-1 text-xs text-ink-soft">
                {cameraUnsupported ? describeMediaError(null).message : `🔒 ${PRIVACY_NOTE}`}
              </p>
              <button ref={firstChoiceRef} type="button" onClick={() => startRun('pointer')} className={buttonStyles.secondary}>
                <span aria-hidden="true">👆</span> Use mouse, finger or keyboard
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'running' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-3 sm:p-5">
          <div className="pointer-events-auto max-w-xl rounded-md bg-[#1d232b]/90 p-3 text-sm text-[#f7f4ec]">
            {cameraNote && <p className="mb-2 rounded-sm bg-[#7a1a14] p-2">{camera.message}</p>}
            {mode === 'camera' ? (
              <>
                <p className="font-semibold">
                  {waitingForCamera ? 'Waiting for camera permission…' : 'Wave your hands to clear the smoke.'}
                </p>
                <p className="mt-1 text-xs text-[#f7f4ec]/85">🔒 {PRIVACY_NOTE}</p>
                <div role="group" aria-label="Motion sensitivity" className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs">Sensitivity:</span>
                  {Object.keys(SENSITIVITY_THRESHOLDS).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={sensitivity === level}
                      onClick={() => setSensitivity(level)}
                      className={
                        sensitivity === level ? `${barButtonShape} border-[#f7f4ec] bg-[#f7f4ec] text-[#1d232b]` : barButton
                      }
                    >
                      {level}
                    </button>
                  ))}
                  <button type="button" onClick={() => startRun('pointer')} className={barButton}>
                    Use mouse instead
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="font-semibold">Drag across the smoke to wave it away.</p>
                <p className="mt-1 text-xs text-[#f7f4ec]/85">
                  Keyboard: the smoke has focus. Move the fan with the arrow keys and press Space to blow.
                </p>
                {!cameraUnsupported && (
                  <button type="button" onClick={() => startRun('camera')} className={`${barButton} mt-2`}>
                    Use the camera instead (restarts)
                  </button>
                )}
              </>
            )}
          </div>
          {mode === 'camera' && showMap && (
            <div className="pointer-events-auto">
              <MotionMap canvasRef={motionMapRef} motionPercent={motionPercent} active={camera.status === 'active'} />
            </div>
          )}
        </div>
      )}

      {phase === 'done' && result && (
        <div className="absolute inset-0 grid place-items-center p-4">
          <div className="w-full max-w-md rounded-md border-2 border-corporate bg-paper p-5 text-center shadow-2xl motion-safe:animate-reveal">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">All clear</p>
            <h2 className="mt-1 text-3xl font-bold text-ink">Fire drill complete</h2>
            <p className="mt-3 font-mono text-4xl font-bold tabular-nums text-ink">{formatDrillTime(result.ms)}</p>
            <p className="mt-2 text-ink-soft">
              {result.isRecord ? (
                <span className="font-semibold text-rec">New record!</span>
              ) : (
                <>Best time ({MODE_LABELS[result.mode]}): {formatDrillTime(result.best)}</>
              )}
            </p>
            <p className="mt-1 text-sm text-ink-soft">Mode: {MODE_LABELS[result.mode]}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" autoFocus onClick={() => startRun(result.mode)} className={buttonStyles.primary}>
                Run it again
              </button>
              <button type="button" onClick={close} className={buttonStyles.secondary}>
                Back to the office
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
