import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import HalloweenProvider from './components/layout/HalloweenProvider'
import Layout from './components/layout/Layout'
import Dundies from './pages/Dundies'
import Employees from './pages/Employees'
import EpisodeDetail from './pages/EpisodeDetail'
import Episodes from './pages/Episodes'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import Olympics from './pages/Olympics'
import PersonDetail from './pages/PersonDetail'
import Report from './pages/Report'
import RouteError from './pages/RouteError'
import SeasonDetail from './pages/SeasonDetail'
import Seasons from './pages/Seasons'
import Visitors from './pages/Visitors'

/**
 * Route table. Every page renders inside <Layout> (navbar, footer, viewfinder).
 * The pathless child route holds the error boundary, so a crashing page keeps the navbar.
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
          { path: 'dundies', element: <Dundies /> },
          { path: 'report', element: <Report /> },
          { path: 'olympics', element: <Olympics /> },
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
