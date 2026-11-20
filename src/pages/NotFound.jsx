import ShreddedNotice from '../components/ui/ShreddedNotice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/** 404 page for unknown routes. */
export default function NotFound() {
  useDocumentTitle('Tape shredded')

  return (
    <div className="px-4 py-12 sm:px-6">
      <ShreddedNotice />
    </div>
  )
}
