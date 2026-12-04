import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { PlatformName } from '../types.ts'
import type { FPoint, GPoint, HoldPoint, ViewModel, ViewsPoint } from '../lib/view.ts'
import { usePalette } from '../useTheme.ts'
import { RankBars } from './RankBars.tsx'
import { SourceTip } from './SourceTip.tsx'

function Card({ title, caption, source, tools, children }: { title: string; caption?: string; source: string; tools?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <header className="card-h">
        <div className="card-titles">
          <h2>{title}</h2>
          {caption ? <p className="card-cap">{caption}</p> : null}
        </div>
        <div className="card-tools">
          {tools}
          <SourceTip text={source} />
        </div>
      </header>
      <div className="card-body">{children}</div>
    </section>
  )
}

function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <span className="legend">
      {items.map((item) => (
        <span key={item.label}>
          <i style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </span>
  )
}

function TipBox({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{title}</div>
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  )
}

function followerTip(row: FPoint | undefined) {
  if (!row) return null
  const lines = [`Pace ${Math.round(row.pace).toLocaleString('en-US')}`]
  lines.push(row.actual === null ? 'No reading on this date' : `Reading ${row.actual.toLocaleString('en-US')}`)
  if (row.note) lines.push(row.note)
  return <TipBox title={row.label} lines={lines} />
}

function FollowerPane({ title, points, domain, color, note }: { title: string; points: FPoint[]; domain: [number, number]; color: string; note?: string }) {
  const palette = usePalette()
  return (
    <div className="pane">
      <div className="pane-label">
        {title}
        {note ? <span>{note}</span> : null}
      </div>
      <div className="pane-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} interval={0} />
            <YAxis domain={domain} tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              content={(props) => followerTip((props.payload?.[0] as { payload?: FPoint } | undefined)?.payload)}
            />
            <Line type="monotone" dataKey="pace" name="Pace" stroke={palette.accent} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="actual" name="Reading" stroke={color} strokeWidth={2} dot={{ r: 3, fill: color }} connectNulls={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function ViewsChart({ rows }: { rows: ViewsPoint[] }) {
  const palette = usePalette()
  if (rows.length === 0) return <p className="empty">No posts in this range.</p>
  const width = Math.max(rows.length * 42, 280)
  return (
    <div className="chart-scroll">
      <div style={{ width: rows.length > 12 ? width : '100%', height: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 4 }}>
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="label" interval={0} angle={-40} textAnchor="end" height={52} tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} width={36} />
            <Tooltip
              content={(props) => {
                const row = (props.payload?.[0] as { payload?: ViewsPoint } | undefined)?.payload
                if (!row) return null
                return (
                  <TipBox
                    title={`${row.dateLabel} · ${row.label}`}
                    lines={[row.name, row.shoe, row.kindLabel, `${row.views.toLocaleString('en-US')} views`, row.unreliable ? 'Unreliable sample' : 'TikTok Studio post read']}
                  />
                )
              }}
            />
            <Bar dataKey="organic" name="Organic" stackId="views" fill={palette.organic} isAnimationActive={false} />
            <Bar dataKey="paid" name="Paid" stackId="views" fill={palette.paid} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function HoldChart({ rows }: { rows: HoldPoint[] }) {
  const palette = usePalette()
  if (rows.length === 0) return <p className="empty">No watch-time figures in this cut.</p>
  const width = Math.max(rows.length * 48, 280)
  return (
    <div className="chart-scroll">
      <div style={{ width: rows.length > 10 ? width : '100%', height: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 4 }}>
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="label" interval={0} angle={-40} textAnchor="end" height={52} tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} width={32} unit="%" />
            <Tooltip
              content={(props) => {
                const row = (props.payload?.[0] as { payload?: HoldPoint } | undefined)?.payload
                if (!row) return null
                return (
                  <TipBox
                    title={`${row.dateLabel} · ${row.name}`}
                    lines={[
                      ...(row.curve ?? [row.hold === null ? '3s hold: no curve' : `3s hold ${row.hold}%`]),
                      row.completion === null ? 'Completion: no figure' : `Completion ${row.completion}%`,
                      row.unreliable ? 'Unreliable sample, left out of the hook average' : 'TikTok Studio',
                    ]}
                  />
                )
              }}
            />
            <Bar dataKey="hold" name="3s hold" fill={palette.organic} isAnimationActive={false} />
            <Bar dataKey="completion" name="Completion" fill={palette.accent} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function GscChart({ points }: { points: GPoint[] }) {
  const palette = usePalette()
  if (points.length === 0) return <p className="empty">No Search Console days overlap this range.</p>
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={palette.grid} vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="c" tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} width={32} />
        <YAxis yAxisId="i" orientation="right" tick={{ fontSize: 10, fill: palette.muted }} axisLine={false} tickLine={false} width={40} />
        <Tooltip
          content={(props) => {
            const row = (props.payload?.[0] as { payload?: GPoint } | undefined)?.payload
            if (!row) return null
            return <TipBox title={row.full} lines={[`${row.clicks.toLocaleString('en-US')} clicks`, `${row.impressions.toLocaleString('en-US')} impressions`]} />
          }}
        />
        <Line yAxisId="c" type="monotone" dataKey="clicks" name="Clicks" stroke={palette.accent} strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line yAxisId="i" type="monotone" dataKey="impressions" name="Impressions" stroke={palette.organic} strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function cardsFor(platform: PlatformName): string[] {
  if (platform === 'TikTok') return ['followers', 'views', 'hold', 'traffic', 'benchmark', 'tests']
  if (platform === 'LinkedIn') return ['followers', 'linkedin', 'benchmark']
  if (platform === 'Website & Search') return ['gsc', 'queries', 'pages', 'countries']
  return ['followers', 'views', 'hold', 'traffic', 'gsc', 'benchmark', 'tests']
}

export function ChartGrid({ view, platform }: { view: ViewModel; platform: PlatformName }) {
  const palette = usePalette()
  const [mix, setMix] = useState<'traffic' | 'countries' | 'age' | 'gender'>('traffic')
  const [bench, setBench] = useState<'pct' | 'views'>('pct')
  const [windowName, setWindowName] = useState('Last 28 days')
  const ids = cardsFor(platform)
  const layout = ids.length === 7 ? 'n7' : `n${ids.length}`
  const spans = ['span 4', 'span 5', 'span 3', 'span 3', 'span 3', 'span 3', 'span 3']
  const windowRows = view.gscRanks[windowName]
  const windowNames = Object.keys(view.gscRanks)

  function body(id: string): ReactNode {
    if (id === 'followers') {
      const both = platform === 'All platforms'
      return (
        <Card title="Follower trend" caption={both ? 'Dashed line is the path to 16 Dec. LinkedIn is not zero-based.' : 'Dashed line is the straight path to the 16 Dec target.'} source={view.followers.source} tools={<Legend items={[{ color: palette.organic, label: 'Reading' }, { color: palette.accent, label: 'Pace' }]} />}>
          <div className={both ? 'split-charts' : 'split-charts one'}>
            {platform !== 'LinkedIn' ? <FollowerPane title="TikTok · axis 0 to target" points={view.followers.tiktok} domain={view.followers.ttDomain} color={palette.organic} /> : null}
            {platform !== 'TikTok' ? <FollowerPane title="LinkedIn · tight axis" points={view.followers.linkedin} domain={view.followers.liDomain} color={palette.accent} note="not zero-based" /> : null}
          </div>
        </Card>
      )
    }
    if (id === 'views') {
      return (
        <Card title="Views per post" caption="Orange is paid, even in the organic view. * is unreliable." source="TikTok Studio per-post views. F1 (20 Nov 2026) is a paid boost. AD codes are the Sep 2025 Heels ads. Organic KPIs exclude them." tools={<Legend items={[{ color: palette.organic, label: 'Organic' }, { color: palette.paid, label: 'Paid' }]} />}>
          <ViewsChart rows={view.views} />
        </Card>
      )
    }
    if (id === 'hold') {
      return (
        <Card title="3s hold and completion" caption="Still watching at 3s, and watched to the end." source="TikTok Studio retention curve and completion. Unreliable posts are starred and left out of the hook average." tools={<Legend items={[{ color: palette.organic, label: '3s hold' }, { color: palette.accent, label: 'Completion' }]} />}>
          <HoldChart rows={view.hold} />
        </Card>
      )
    }
    if (id === 'traffic') {
      const rows = view.audience[mix]
      return (
        <Card
          title="Audience mix"
          caption={`${view.audience.used} posts, view-weighted. Shares need not sum to 100.`}
          source={view.audience.caption}
          tools={
            <div className="seg">
              {(['traffic', 'countries', 'age', 'gender'] as const).map((key) => (
                <button key={key} type="button" aria-pressed={mix === key} onClick={() => setMix(key)}>
                  {key}
                </button>
              ))}
            </div>
          }
        >
          <RankBars rows={rows} color={palette.organic} />
        </Card>
      )
    }
    if (id === 'gsc') {
      return (
        <Card title="Search clicks and impressions" caption={`${view.gsc.days} days in range · series ${view.gsc.seriesStart} to ${view.gsc.seriesEnd}`} source={view.gsc.source} tools={<Legend items={[{ color: palette.accent, label: 'Clicks' }, { color: palette.organic, label: 'Impressions' }]} />}>
          <GscChart points={view.gsc.points} />
        </Card>
      )
    }
    if (id === 'benchmark') {
      const linkedin = platform === 'LinkedIn'
      const rows = linkedin ? view.benchmark.linkedin : bench === 'pct' ? view.benchmark.byPct : view.benchmark.byViews
      return (
        <Card
          title={linkedin ? 'LinkedIn followers' : 'Benchmark medians'}
          caption={linkedin ? `Public pages, ${view.benchmark.readLabel}. Kobi is the account snapshot.` : `Read ${view.benchmark.readLabel}. Median-views bars are logarithmic.`}
          source={view.benchmark.source}
          tools={
            linkedin ? null : (
              <div className="seg">
                <button type="button" aria-pressed={bench === 'pct'} onClick={() => setBench('pct')}>
                  % of followers
                </button>
                <button type="button" aria-pressed={bench === 'views'} onClick={() => setBench('views')}>
                  Median views
                </button>
              </div>
            )
          }
        >
          <RankBars rows={rows} color={palette.accent} scale={!linkedin && bench === 'views' ? 'log' : 'linear'} />
        </Card>
      )
    }
    if (id === 'tests') {
      return (
        <Card title="Tests vs baseline" caption={`Marker is the ${view.tests.medianHold}% process-opener median. K17 is not scored.`} source={`${view.tests.source} ${view.tests.pending}`}>
          <RankBars
            rows={view.tests.rows.map((row) => ({ label: row.name, value: row.hold, display: row.hold + '%', title: `${row.dateLabel} · completion ${row.completion}% · ${row.follows} follows · ${row.views} views` }))}
            color={palette.organic}
            marker={view.tests.medianHold}
          />
        </Card>
      )
    }
    if (id === 'linkedin') {
      return (
        <Card title="LinkedIn impressions by post" caption="Post-level reads in the selected dates. Account impressions are a separate snapshot." source={view.quality.find((item) => item.id === 'li-account-impr')?.detail ?? ''}>
          <RankBars rows={view.linkedinBars} color={palette.accent} />
        </Card>
      )
    }
    const rankKey = id === 'queries' ? 'queries' : id === 'pages' ? 'pages' : 'countries'
    const title = id === 'queries' ? 'Top queries by clicks' : id === 'pages' ? 'Top pages by clicks' : 'Countries by clicks'
    return (
      <Card
        title={title}
        caption={windowName + ' fixed window. Not cut by the date filter.'}
        source={view.gsc.source}
        tools={
          <div className="seg">
            {windowNames.map((name) => (
              <button key={name} type="button" aria-pressed={windowName === name} onClick={() => setWindowName(name)}>
                {name.replace('Last ', '')}
              </button>
            ))}
          </div>
        }
      >
        <RankBars rows={windowRows ? windowRows[rankKey] : []} color={palette.accent} />
      </Card>
    )
  }

  return (
    <div className={`charts ${layout}`}>
      {ids.map((id, index) => (
        <div key={id} style={layout === 'n7' ? { gridColumn: spans[index] } : undefined}>
          {body(id)}
        </div>
      ))}
    </div>
  )
}
