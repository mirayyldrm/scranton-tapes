import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import HalloweenProvider from './components/layout/HalloweenProvider'
import Layout from './components/layout/Layout'
import ComingSoon from './components/ui/ComingSoon'
import Employees from './pages/Employees'
import EpisodeDetail from './pages/EpisodeDetail'
import Episodes from './pages/Episodes'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import PersonDetail from './pages/PersonDetail'
import RouteError from './pages/RouteError'
import SeasonDetail from './pages/SeasonDetail'
import Seasons from './pages/Seasons'
import Visitors from './pages/Visitors'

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
          { path: 'episodes', element: <Episodes /> },
          { path: 'episodes/:id', element: <EpisodeDetail /> },
          { path: 'employees', element: <Employees /> },
          { path: 'people/:id', element: <PersonDetail /> },
          { path: 'seasons', element: <Seasons /> },
          { path: 'seasons/:number', element: <SeasonDetail /> },
          { path: 'visitors', element: <Visitors /> },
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
