/**
 * WUPHF notifications: one click sends the same message through every channel at once
 * (Ryan's start-up idea). Pure helpers used by the Layout state.
 */
const MAX_VISIBLE = 10

/** One WUPHF goes out on every channel at once. That is the whole business model. */
const CHANNELS = [
  { channel: 'Fax', icon: '📠', message: 'Incoming fax: WUPHF! (Page 1 of 1. The rest is toner.)' },
  { channel: 'Text message', icon: '💬', message: "You've been WUPHF'd. Reply STOP to be WUPHF'd again." },
  { channel: 'Email', icon: '📧', message: 'Subject: WUPHF! Body: WUPHF. Attachment: WUPHF.pdf' },
  { channel: 'Social', icon: '📣', message: '@ryan WUPHF\'d you. 0 likes, 1 very excited investor.' },
  { channel: 'Annex printer', icon: '🖨️', message: 'Printing 1 WUPHF in the annex. Toby has concerns.' },
]

let nextId = 1

/** Builds a fresh batch of notifications (called from the click handler). */
export function createWuphfBatch() {
  return CHANNELS.map((item) => ({ ...item, id: nextId++ }))
}

/** Keeps only the newest notifications so repeated clicks cannot flood the screen. */
export function addWuphfs(current, batch) {
  return [...current, ...batch].slice(-MAX_VISIBLE)
}
