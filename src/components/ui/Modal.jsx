import { useEffect, useId, useRef } from 'react'

/**
 * Accessible modal built on the native <dialog> element: it traps focus, closes on Escape
 * and returns focus to the button that opened it. React decides `open`; a ref calls the
 * dialog's showModal()/close() methods (the only way to open a modal dialog).
 *
 * @param {{ open: boolean, onClose: () => void, title: string, children: import('react').ReactNode }} props
 */
export default function Modal({ open, onClose, title, children }) {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      closeButtonRef.current?.focus() // start keyboard users on the Close button
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the dimmed backdrop (outside the content box) closes the dialog.
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-md border border-rule bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[80dvh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-mono text-sm font-semibold uppercase tracking-[0.25em] text-corporate">
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-sm border border-rule hover:bg-fluorescent"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  )
}
