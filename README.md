# The Scranton Tapes

An unofficial wiki for **The Office (US)**, presented as the documentary crew's footage archive
from Dunder Mifflin Paper Company, Scranton branch. Built with React, React Router and Tailwind CSS
for the SE 3355 Web Programming midterm project.

**Live site:** https://scranton-tapes.vercel.app

## Concept

For nine years a documentary crew filmed the Scranton office. This site is their archive. Every
page sits under a camera viewfinder (blinking REC, running timecode, battery, corner brackets, film
grain), pages "pull focus" from blurry to sharp when they open, and each section of the site is a
room in the office:

| Room | Section |
| --- | --- |
| Reception | Visitors Log: every guest star, written in the guest book |
| Warehouse | Footage Archive: every episode as a labelled VHS tape |
| Annex | Employees: ID badges for the main cast and recurring characters |
| Records Room | Fiscal Years: one report per season |
| Michael's Office | The Dundies: awards decided by the data |
| Conference Room | Quarterly Report: charts and statistics |
| Break Room | Office Olympics: two trivia games |

All content (episodes, people, photos, ratings, quotes) is loaded live from two public APIs.
There is no hard-coded content; the only fixed values are configuration such as the show id or
the room names (`src/utils/constants.js`).

## Features

**Listing pages and search**

- **Footage Archive** (`/episodes`): 202 episodes. Debounced search over titles *and* summaries;
  filters for season, era (Michael Era: seasons 1–7 / After Michael) and collections
  (Halloween, Christmas, detected from titles and summaries); sorting by air date, TVMaze rating or
  IMDb rating; "Load more" (24 at a time). Every filter is stored in the URL, so a filtered view can
  be bookmarked, shared and restored with the back button.
- **Employees** (`/employees`): the 25 main-cast members plus recurring characters. Recurring
  characters are computed from the guest cast of all nine seasons: people outside the main cast
  seen in at least 3 episodes. Includes a Main/Recurring filter and name search.
- **Visitors Log** (`/visitors`): 482 guest stars collected from every season's guest cast, with
  number of visits and first appearance. Includes search and sorting, and shows progress while the
  nine seasons load ("Reviewing tapes 3/9").
- **Fiscal Years** (`/seasons`): every season with its dates, episode count and average ratings.

**Detail pages (dynamic routes)**

- `/episodes/:id`: still frame, summary, air date, runtime, TVMaze and IMDb rating with vote
  count, director, writers, guest cast, previous/next episode.
- `/people/:id`: one personnel file for employees and visitors alike, framed like a documentary
  "talking head" with a lower-third caption. Shows the episodes the person appears in and the
  actor's other shows.
- `/seasons/:number`: averages, best episode, the season's writers and directors, a hand-drawn
  ratings chart and the episode list.

**Creative extras**

- **The Dundies** (`/dundies`): five awards (Best Episode, Fan Favorite, Most Visitors, Best Writer
  and Best Director, the last two with a 3-episode minimum). Envelopes open one by one; ties are
  announced as ties ("It's a tie!": *Finale* and *Goodbye, Michael* both score 9.8 on IMDb).
- **Quarterly Report** (`/report`): "The Michael Effect" line chart with a marker where Michael
  leaves, a column chart drawn as stacked crumpled paper balls, writer and director leaderboards,
  and a TVMaze vs IMDb scatter plot with the Pearson correlation coefficient (r ≈ 0.79). Every chart
  is a hand-written SVG component with tooltips, arrow-key inspection and a data table.
- **Office Olympics** (`/olympics`): *Who Said It?* (a real quote, four first names) and *Guess the
  Episode* (a summary with the title redacted, four titles from the same season). The current
  streak and the best streak are saved in localStorage.
- **Home** (`/`): a short introduction, a blueprint floor plan used as the main navigation
  ("Filmed here" notes link to episodes), a random talking-head quote with a "New take" button, and
  the show's case file.
- **Easter eggs:**
  - A stapler suspended in Jell-O on the Employees page: click it and the Jell-O wobbles, then the
    hidden credits roll.
  - The **WUPHF!** button sends a notification through every channel at once.
- **Halloween mode** (🎃 in the navbar, remembered in localStorage): orange and purple palette,
  cobwebs, a dangling spider, a red-glowing viewfinder and a Halloween shelf in the Footage Archive.
- **Loading and errors:** skeletons with Dwight-style lines such as "FACT: The archive holds 202
  episodes." (the numbers come from data that is already cached). Errors show "Failed to load data"
  with a Retry button. Unknown ids and routes show "This tape has been shredded."

## Data sources and attribution

- **[TVMaze API](https://www.tvmaze.com/api)**: show, episodes, seasons, cast, guest cast,
  people and their other shows. Data licensed under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No API key is required.
- **[The Office API](https://officeapi.akashrajpurohit.com)** by Akash Rajpurohit: quotes with
  character avatars, and per-episode IMDb rating, vote count, director and writers.

Both are credited in the footer and in the hidden credits. All photos come from these APIs; no
logos are copied.

## Architecture

```
TVMaze API ─┐                                   ┌─> hooks (useFetch, useEpisodeArchive,
            ├─> services: fetchJson → queue →   │    useGuestIndex, useOfficeSeasons…)
Office API ─┘   cache (memory + Web Storage)  ──┘        │
                                                          └─> pages ─> components (ui / layout)
                      utils: matching, stats, filters, awards, quiz (pure functions)
```

**API layer (`src/services`)**

- `http.js`: `fetchJson` adds a timeout, readable `ApiError` messages, and retries with
  exponential backoff (honouring `Retry-After`) on HTTP 429.
- `cache.js`: an in-memory `Map` backed by sessionStorage or localStorage with a TTL.
  - Identical requests in flight are merged into one.
  - Each caller has its own `AbortSignal`. The real request is aborted only when every caller has
    left, one tick later. This way React StrictMode's double effect neither cancels the request nor
    sends it twice.
- `requestQueue.js`: limits concurrency and spaces out request starts.
- **The Office API** sits behind a Cloudflare rate limit. In my measurements, requests 1 s apart got
  HTTP 429 on the 8th call. So:
  - Its requests run one at a time, 2.2 s apart.
  - Season data (which never changes, since the show has ended) is cached in localStorage for 7
    days. `officeSeasonStore.js` prefetches it in the background, one season per idle moment, after
    the Home page loads; the viewfinder shows "Syncing IMDb tapes n/9".
  - A small circuit breaker makes later requests fail fast if the API is down.
  - The Office API is optional everywhere: if it cannot be reached, IMDb fields and the IMDb sort
    option are hidden and the rest of the site keeps working.

**Joining the two APIs (`src/utils/matching.js`)**

Episode numbers cannot be trusted. TVMaze lists 202 episodes and splits 14 two-parters into
"(1)" and "(2)"; The Office API lists 188 and keeps them as one entry, so the numbers drift (79
of the 202 episodes have a different number in each API). Episodes are therefore matched by **normalized title within the same season**:
lower case, accents and punctuation removed, `the/a/an/and` ignored, and the part number parsed
separately (`(1)`, `Part 2`, `: Part 1`). All 202 TVMaze episodes match; anything unmatched would be
reported in the console in development. IMDb statistics are computed per Office entry, so a
two-parter is counted once.

**State and React patterns**

- **Data fetching:** `useFetch(key, fetcher)` returns `{ data, loading, error, retry }`. The
  result is stored with the key it belongs to, so stale data is never shown after the key changes.
- **Filters:** `useSearchParams` (through `useListParams`) keeps them in the URL.
- **Theme:** Halloween mode lives in a context provider and is saved in localStorage.
- **Shared Office data:** read with `useSyncExternalStore`.
- **No direct DOM manipulation:** refs are used only for focus, measuring chart width and the
  native `<dialog>`. API HTML (TVMaze summaries) is converted to plain text by `htmlToText`; there
  is no `dangerouslySetInnerHTML`.

**Styling:** Tailwind CSS v4 with design tokens in `src/index.css`: office-paper white,
fluorescent beige, corporate blue, IBM Plex Mono for timecodes, Caveat for handwriting. Halloween
mode swaps the token values, and chart colours were checked for colour-blind separation in both
themes.

**Accessibility:** a skip link, visible focus rings, and focus moving to the page content after
navigation. Labels exist for every form control; `aria-live` announces results and award winners.
Charts can be read with the keyboard and have data tables, and the modal is built on the native
`<dialog>` element. Text colours pass WCAG AA. Every page sets `document.title`. With
`prefers-reduced-motion`, the grain, focus pull, zoom, blinking and wobble animations are switched
off. The layout is checked at 375 px, 768 px and 1280 px+.

## Folder structure

| Folder | What lives there |
| --- | --- |
| `src/services` | API layer: `fetchJson`, cache, request queue, TVMaze and Office API clients, the shared Office season store |
| `src/hooks` | Reusable hooks: data fetching, URL list state, debounce, localStorage, document title, reduced motion, element width |
| `src/utils` | Pure logic with no React: matching, statistics, filters, awards, quiz builders, seeded random, formatting, constants |
| `src/components/layout` | The page frame: `Layout`, `Navbar`, `Footer`, viewfinder overlay, page transition, Halloween provider and decorations, WUPHF |
| `src/components/ui` | Reusable UI pieces: tape card, ID badge, lower third, form and list controls, error/loading states, modal, quiz card, envelope… |
| `src/components/ui/charts` | Hand-drawn SVG charts: line chart, paper-ball columns and rows, scatter plot |
| `src/pages` | One component per route |
| `src/test` | Vitest unit tests and small test-only fixtures |

## Requirement checklist (SE 3355 midterm PDF)

| Requirement | Where it is met |
| --- | --- |
| React with a build tool, function components and hooks | Vite (`vite.config.js`); every component in `src/` is a function component; hooks in `src/hooks` |
| Clear code structure | `src/services`, `src/components/{ui,layout}`, `src/pages`, `src/hooks`, `src/utils` |
| Tailwind CSS styling | `src/index.css` (tokens) and Tailwind classes in every component; shared class strings in `src/utils/styles.js` |
| Public API as main data source | `src/services/tvmaze.js`, `src/services/officeApi.js` |
| Data retrieved with fetch | `src/services/http.js` (`fetchJson`) |
| Loading states | `components/ui/Skeleton.jsx` (`LoadingState`), `FactTicker.jsx`, `ListControls.jsx` (`ProgressTape`) |
| Error handling ("Failed to load data") | `components/ui/ErrorState.jsx`, `ApiError` in `services/http.js`, `OfficeStatusNote.jsx` |
| No hard-coded mock data for main content | All content comes from `src/services`; fixtures exist only in `src/test/fixtures.js` |
| Home page: introduction and navigation links | `pages/Home.jsx`, `components/ui/FloorPlan.jsx`, `components/layout/Navbar.jsx` |
| At least 3 listing pages | `pages/Episodes.jsx`, `pages/Employees.jsx`, `pages/Visitors.jsx`, `pages/Seasons.jsx` |
| Pagination / Load more | `LoadMoreButton` in `components/ui/ListControls.jsx`, paging state in `hooks/useListParams.js` |
| Detail pages with dynamic routing | Routes in `App.jsx`; `pages/EpisodeDetail.jsx`, `pages/PersonDetail.jsx`, `pages/SeasonDetail.jsx` |
| Search and filtering, reactive UI | `utils/filters.js`, `hooks/useListParams.js`, `hooks/useDebounce.js`, used by Episodes, Employees and Visitors |
| Navigation bar | `components/layout/Navbar.jsx` |
| Client-side routing library | React Router (`createBrowserRouter` in `App.jsx`) |
| Consistent visual style | Design tokens in `src/index.css`, `PageHeader`, shared styles |
| Responsive layout | Tailwind breakpoints everywhere; floor-plan grid in `src/index.css` |
| useState / useEffect for data | `hooks/useFetch.js`, `hooks/useGuestIndex.js`, page components |
| Data and callbacks via props | e.g. `QuizCard`, `FormControls`, `Envelope`, chart components |
| Separate API logic | `src/services/*` |
| UI components | `src/components/ui/*` |
| Layout components (Navbar, Footer) | `src/components/layout/*` |
| Clean code with comments | Doc comments explain each module and component; ESLint (`eslint.config.js`) passes with no warnings |
| Deployment | Vercel; `vercel.json` rewrites every route to `index.html` (SPA fallback) |
| Creativity and testing (30%) | Dundies, Quarterly Report, Office Olympics, viewfinder, Halloween mode, easter eggs; 67 unit tests in `src/test` |

## Run locally

Requires Node.js 20.19+ or 22.12+ (the versions Vite 8 supports).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests
npm run lint       # ESLint
npm run build      # production build in dist/
npm run preview    # serve the production build
```

No environment variables or API keys are needed.

## Tests

`npm test` runs 67 Vitest tests:

- title normalization and two-part matching;
- statistics: averages per Office entry, ties, the 3-episode leaderboard rule, Pearson r and the
  trend line;
- search, filters and sorting;
- HTML-to-text conversion;
- `useFetch` loading, error, retry and success states with a mocked `fetch`;
- `fetchJson` retries and error messages;
- cache deduplication and StrictMode abort handling;
- the request queue;
- the game and award logic.

## Deployment

The site is deployed on Vercel from the GitHub repository (framework preset: Vite, output:
`dist`). `vercel.json` sends every path to `index.html`, so refreshing a deep link such as
`/episodes/47640` works.

## AI assistance

This project was developed with the help of Claude (Anthropic) as an AI coding assistant. I
directed the work phase by phase, reviewed the architectural decisions (API layer, caching, episode
matching, folder structure), and read through, tested and understood the code before each step was
accepted.

---

Made by Miray Yıldırım · SE 3355 Web Programming · 2026.
Not affiliated with NBC or the show's producers.
