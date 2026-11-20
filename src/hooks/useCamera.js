import { useCallback, useEffect, useRef, useState } from 'react'
import { describeMediaError, isCameraSupported } from '../utils/media'

const CONSTRAINTS = {
  audio: false,
  video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
}

/**
 * Front camera for the Fire Drill. The camera is only requested when start() is called
 * (from a button click), never when the page opens. stop(), and unmounting the component,
 * stop every track so the camera light goes off.
 *
 * Attach `videoRef` to a <video muted playsInline autoPlay> element. It must stay rendered
 * (not display:none) or iOS Safari delivers no frames.
 *
 * @returns {{ videoRef: import('react').RefObject<HTMLVideoElement>,
 *            status: 'idle'|'requesting'|'active'|'denied'|'missing'|'busy'|'unsupported'|'error',
 *            message: string|null, start: () => Promise<boolean>, stop: () => void }}
 */
export function useCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const requestRef = useRef(0) // bumps on stop, so a late permission answer is thrown away
  const [status, setStatus] = useState(() => (isCameraSupported() ? 'idle' : 'unsupported'))
  const [message, setMessage] = useState(null)

  const release = useCallback(() => {
    requestRef.current += 1
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const stop = useCallback(() => {
    release()
    setStatus((current) => (current === 'active' || current === 'requesting' ? 'idle' : current))
  }, [release])

  const start = useCallback(async () => {
    if (!isCameraSupported()) {
      setStatus('unsupported')
      setMessage(describeMediaError(null).message)
      return false
    }
    const request = ++requestRef.current
    setStatus('requesting')
    setMessage(null)
    try {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia(CONSTRAINTS)
      } catch (error) {
        if (error?.name !== 'OverconstrainedError') throw error
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true }) // any camera will do
      }
      if (request !== requestRef.current || !videoRef.current) {
        stream.getTracks().forEach((track) => track.stop()) // stopped or closed while asking
        return false
      }
      streamRef.current = stream
      // The one unavoidable DOM property: a MediaStream can only be attached through srcObject.
      videoRef.current.srcObject = stream
      await videoRef.current.play().catch(() => {}) // autoPlay usually starts it already
      setStatus('active')
      return true
    } catch (error) {
      if (request !== requestRef.current) return false
      const described = describeMediaError(error)
      setStatus(described.kind)
      setMessage(described.message)
      return false
    }
  }, [])

  useEffect(() => release, [release]) // leaving the page or closing the drill: camera off

  return { videoRef, status, message, start, stop }
}
