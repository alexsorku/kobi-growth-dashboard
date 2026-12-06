import { useEffect, useMemo, useState } from 'react'
import { validate } from './data/load.ts'
import { ChartGrid } from './components/ChartGrid.tsx'
import { KpiStrip, QualityStrip } from './components/KpiStrip.tsx'
import { Detail } from './components/Panels.tsx'
import { ThemeProvider } from './theme.tsx'
import { useTheme } from './useTheme.ts'
import {
  ALL_SHOES,
  FORMATS,
  KINDS,
  PLATFORMS,
  RANGE_KEYS,
  TABS,
  type DashboardData,
  type TabName,
} from './types.ts'
import { buildView, defaultFilters } from './lib/view.ts'

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: DashboardData }

function Screen({ title, body }: { title: string; body: string }) {
  return (
    <main className="screen">
      <p className="eyebrow">Kobi Levi Design</p>
      <h1>{title}</h1>
      <p>{body}</p>
    </main>
  )
}

function Dashboard({ data }: { data: DashboardData }) {
  const { theme, toggle } = useTheme()
  const [filters, setFilters] = useState(defaultFilters)
  const [tab, setTab] = useState<TabName>('Overview')
  const view = useMemo(() => buildView(data, filters), [data, filters])

  function reset() {
    setFilters(defaultFilters())
    setTab('Overview')
  }

  function showPaid() {
    setFilters({ rangeKey: 'All time', platform: 'All platforms', kind: 'Paid', format: 'All formats', shoe: ALL_SHOES })
    setTab('Paid')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <p className="eyebrow">Handmade art shoes</p>
          <h1>Kobi Levi Design <span>Growth data dashboard</span></h1>
        </div>
        <div className="top-meta">
          <p>Data through {data.meta.dataThroughLabel}</p>
          <p>{data.meta.timezone} · file schema {data.schemaVersion}</p>
        </div>
        <button type="button" className="theme-btn" onClick={toggle} aria-pressed={theme === 'dark'}>
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
      </header>
      <aside className="sidebar">
        <div className="side-section">
          <h2>Date range</h2>
          {RANGE_KEYS.map((key) => (
            <button key={key} type="button" className="choice" aria-pressed={filters.rangeKey === key} onClick={() => setFilters({ ...filters, rangeKey: key })}>
              {key === 'KPI window' ? 'KPI window · 17 Nov–16 Dec' : key}
            </button>
          ))}
          <p className="side-note">{view.rangeNote}</p>
        </div>
        <FilterGroup label="Platform" value={filters.platform} options={PLATFORMS} onChange={(platform) => setFilters({ ...filters, platform })} />
        <FilterGroup label="Organic vs paid" value={filters.kind} options={KINDS} onChange={(kind) => setFilters({ ...filters, kind })} />
        <FilterGroup label="Format" value={filters.format} options={FORMATS} onChange={(format) => setFilters({ ...filters, format })} />
        <div className="side-section">
          <h2>Shoe</h2>
          <select value={filters.shoe} onChange={(event) => setFilters({ ...filters, shoe: event.target.value })}>
            {view.shoes.map((shoe) => <option key={shoe || 'unassigned'} value={shoe}>{shoe || 'Unassigned'}</option>)}
          </select>
          <p className="side-note">Archive posts with an unknown format stay under All formats.</p>
        </div>
        <div className="side-section">
          <p className="side-note">{view.organicCount} organic · {view.paidCount} paid in this range. The median uses {filters.kind.toLowerCase()} posts ({view.posts.length}).</p>
          <div className="paid-flag">
            <strong>Paid, always flagged</strong>
            <span>F1 boost · 20 Nov 2026</span>
            <span>9 Heels ads · 16–17 Sep 2025</span>
            <span>Sketch-to-shoe Promote · from 29 Nov 2026 (pending)</span>
          </div>
          <button type="button" className="text-btn" onClick={showPaid}>Show all paid posts</button>
          <button type="button" className="text-btn" onClick={reset}>Reset filters</button>
        </div>
      </aside>
      <main className="main">
        <KpiStrip view={view} platform={filters.platform} />
        <QualityStrip view={view} platform={filters.platform} />
        <div className="tabbar" role="tablist" aria-label="Dashboard sections">
          {TABS.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? 'tab on' : 'tab'} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
          <p className="tab-summary">{view.rangeLabel} · {filters.kind} · {filters.format} · {filters.shoe}</p>
        </div>
        <div className="stage">
          {tab === 'Overview' ? <ChartGrid view={view} platform={filters.platform} /> : <Detail data={data} view={view} tab={tab} platform={filters.platform} />}
        </div>
      </main>
    </div>
  )
}

function FilterGroup<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (value: T) => void }) {
  return (
    <div className="side-section">
      <h2>{label}</h2>
      {options.map((option) => (
        <button key={option} type="button" className="choice" aria-pressed={value === option} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}

function AppBody() {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  useEffect(() => {
    const url = `${import.meta.env.BASE_URL}data/dashboard-data.json?v=${Date.now()}`
    fetch(url, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load ${url} (${response.status}).`)
        return validate(await response.json())
      })
      .then((data) => setState({ status: 'ready', data }))
      .catch((error: unknown) => setState({ status: 'error', message: error instanceof Error ? error.message : String(error) }))
  }, [])
  if (state.status === 'loading') return <Screen title="Loading the data file" body="Reading public/data/dashboard-data.json." />
  if (state.status === 'error') return <Screen title="The data file could not be read" body={state.message} />
  return <Dashboard data={state.data} />
}

export default function App() {
  return (
    <ThemeProvider>
      <AppBody />
    </ThemeProvider>
  )
}
