import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import HalloweenProvider from './components/layout/HalloweenProvider'
import Layout from './components/layout/Layout'
import ComingSoon from './components/ui/ComingSoon'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import RouteError from './pages/RouteError'

/**
 * Route table. Every page renders inside <Layout> (navbar, footer, viewfinder).
 * The pathless child route holds the error boundary, so a crashing page keeps the navbar.
 * Sections marked ComingSoon are built in the next phases of the project.
 */
const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Home /> },
          { path: 'episodes', element: <ComingSoon title="Footage Archive" eyebrow="Tape 002 · Listing" /> },
          { path: 'episodes/:id', element: <ComingSoon title="Episode" eyebrow="Tape 002 · Detail" /> },
          { path: 'employees', element: <ComingSoon title="Employees" eyebrow="Tape 003 · Listing" /> },
          { path: 'people/:id', element: <ComingSoon title="Personnel file" eyebrow="Tape 003 · Detail" /> },
          { path: 'seasons', element: <ComingSoon title="Fiscal Years" eyebrow="Tape 004 · Listing" /> },
          { path: 'seasons/:number', element: <ComingSoon title="Fiscal Year" eyebrow="Tape 004 · Detail" /> },
          { path: 'visitors', element: <ComingSoon title="Visitors Log" eyebrow="Tape 005 · Listing" /> },
          { path: 'dundies', element: <ComingSoon title="The Dundies" eyebrow="Tape 006 · Ceremony" /> },
          { path: 'report', element: <ComingSoon title="Quarterly Report" eyebrow="Tape 007 · Analytics" /> },
          { path: 'olympics', element: <ComingSoon title="Office Olympics" eyebrow="Tape 008 · Games" /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])

export default function App() {
  return (
    <HalloweenProvider>
      <RouterProvider router={router} />
    </HalloweenProvider>
  )
}
