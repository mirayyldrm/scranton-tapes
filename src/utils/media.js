/**
 * Camera support checks and readable messages for getUserMedia errors.
 * Browsers report problems as DOMException names; these differ a little between Chrome,
 * Safari and Firefox, so several names map to the same message.
 */

/** True when this page may ask for a camera: the API exists and the page is HTTPS/localhost. */
export function isCameraSupported(env = globalThis) {
  return Boolean(env.navigator?.mediaDevices?.getUserMedia) && env.isSecureContext !== false
}

const FALLBACK = 'Clear the smoke with your mouse, finger or keyboard instead.'

/**
 * @param {unknown} error what getUserMedia rejected with (or null when unsupported)
 * @returns {{ kind: 'denied'|'missing'|'busy'|'unsupported'|'error', message: string }}
 */
export function describeMediaError(error) {
  const name = error?.name ?? ''
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return {
        kind: 'denied',
        message: `Camera access was blocked. You can allow it in the browser's site settings (on a Mac also in System Settings › Privacy & Security › Camera). ${FALLBACK}`,
      }
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return { kind: 'missing', message: `No camera was found on this device. ${FALLBACK}` }
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return {
        kind: 'busy',
        message: `The camera is busy, probably in another app such as a video call. Close it and try again. ${FALLBACK}`,
      }
    case 'SecurityError':
    case '':
      return {
        kind: 'unsupported',
        message: `This browser can't share a camera with this page (it needs camera support and a secure HTTPS connection). ${FALLBACK}`,
      }
    default:
      return { kind: 'error', message: `The camera could not be started. ${FALLBACK}` }
  }
}
