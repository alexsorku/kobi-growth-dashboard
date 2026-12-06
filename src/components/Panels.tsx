import { useMemo, useState, type ReactNode } from 'react'
import type { DashboardData, PlatformName, Post, TabName } from '../types.ts'
import { ALL_SHOES } from '../types.ts'
import { formatDay, formatInt, money } from '../lib/format.ts'
import { aggregate, derivedPaid, typeWord } from '../lib/metrics.ts'
import type { ViewModel } from '../lib/view.ts'
import { DataTable } from './DataTable.tsx'

function missing(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'no data'
  return String(value)
}

function engRate(post: Post): string {
  if (post.views <= 0) return 'no data'
  return (((post.likes + post.comments + post.shares + post.saves) / post.views) * 100).toFixed(1) + '%'
}

function followsPer1k(post: Post): string {
  if (post.views <= 0) return 'no data'
  return (((post.follows ?? 0) / post.views) * 1000).toFixed(1)
}

function retCell(post: Post, index: number): string {
  if (!post.ret) return 'no data'
  const value = post.ret[index]
  if (typeof value !== 'number') return '–'
  return value + '%'
}

function numCell(value: number | null | undefined, format: (n: number) => string = String): string {
  if (typeof value !== 'number') return '–'
  return format(value)
}

function statusTone(text: string): string {
  const lower = text.toLowerCase()
  if (lower.startsWith('behind')) return 'pill pill-warn'
  if (lower.startsWith('on track')) return 'pill pill-good'
  return 'pill pill-neutral'
}

const SORTS = ['Date', 'Views', 'Reach', '3s hold', 'Completion', 'Avg watch', 'Follows', 'Follows / 1k'] as const
type SortName = (typeof SORTS)[number]

function sortValue(post: Post, key: SortName, holdIndex: number): number | null {
  if (key === 'Date') return Date.parse(post.date + 'T00:00:00Z')
  if (key === 'Views') return post.views
  if (key === 'Reach') return post.unreliable ? null : post.reach
  if (key === '3s hold') return post.ret ? (post.ret[holdIndex] ?? null) : null
  if (key === 'Completion') return post.completion
  if (key === 'Avg watch') return post.avgWatch
  if (key === 'Follows') return post.follows
  return post.views > 0 ? ((post.follows ?? 0) / post.views) * 1000 : null
}

function PostsPanel({ data, view }: { data: DashboardData; view: ViewModel }) {
  const holdIndex = data.meta.retentionSeconds.indexOf(3)
  const [sortKey, setSortKey] = useState<SortName>('Date')
  const [direction, setDirection] = useState<'Highest first' | 'Lowest first'>('Highest first')
  const sorted = useMemo(() => {
    return view.posts.slice().sort((a, b) => {
      const left = sortValue(a, sortKey, holdIndex)
      const right = sortValue(b, sortKey, holdIndex)
      if (left === null && right === null) return 0
      if (left === null) return 1
      if (right === null) return -1
      return direction === 'Highest first' ? right - left : left - right
    })
  }, [view.posts, sortKey, direction, holdIndex])
  const totals = aggregate(view.posts, holdIndex)
  if (view.posts.length === 0) return <p className="empty">No TikTok posts match these filters.</p>
  const rows = sorted.map((post) => ({
    id: post.id,
    className: post.paid ? 'row-paid' : post.unreliable ? 'row-flag' : undefined,
    cells: [
      formatDay(post.date),
      post.code,
      post.name,
      post.shoe || 'Unassigned',
      post.fmt,
      <span className={post.paid ? 'badge paid' : 'badge organic'} key="type">{typeWord(post)}</span>,
      numCell(post.views, formatInt),
      numCell(post.reach, formatInt),
      numCell(post.likes),
      numCell(post.comments),
      numCell(post.shares),
      numCell(post.saves),
      engRate(post),
      numCell(post.avgWatch, (n) => n.toFixed(2) + 's'),
      numCell(post.completion, (n) => n.toFixed(1) + '%'),
      retCell(post, holdIndex),
      retCell(post, 0),
      retCell(post, 1),
      retCell(post, 2),
      retCell(post, 4),
      numCell(post.follows),
      followsPer1k(post),
      numCell(post.profileViews),
      post.reliabilityNote ?? '',
    ] as ReactNode[],
  }))
  rows.push({
    id: 'total',
    className: 'row-total',
    cells: ['', 'Total', `${totals.n} posts`, '', '', '', formatInt(totals.views), '', '', '', '', '', totals.engRate === null ? 'no data' : totals.engRate.toFixed(1) + '%', totals.avgWatch === null ? 'no data' : totals.avgWatch.toFixed(2) + 's', totals.completion === null ? 'no data' : totals.completion.toFixed(1) + '%', totals.hook === null ? 'no data' : totals.hook.toFixed(1) + '%', '', '', '', '', String(totals.follows), totals.followsPer1k === null ? 'no data' : totals.followsPer1k.toFixed(1), '', ''],
  })
  return (
    <div className="panel">
      <div className="panel-bar">
        <label>
          Sort
          <select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortName)}>
            {SORTS.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div className="seg">
          {(['Highest first', 'Lowest first'] as const).map((name) => (
            <button key={name} type="button" aria-pressed={direction === name} onClick={() => setDirection(name)}>{name}</button>
          ))}
        </div>
        <p>Reach above 1,000 is rounded by Studio. Profile views exist only for the Bird post. A blank reliability note means the row was not flagged.</p>
      </div>
      <DataTable
        columns={['Date', 'Code', 'Post', 'Shoe', 'Format', 'Type', 'Views', 'Reach', 'Likes', 'Comments', 'Shares', 'Saves', 'Eng.', 'Avg watch', 'Completion', '3s', '0s', '1s', '2s', '5s', 'Follows', '/1k', 'Profile views', 'Flag']}
        numeric={[6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]}
        rows={rows}
      />
    </div>
  )
}

function WeeklyPanel({ data }: { data: DashboardData }) {
  return (
    <div className="panel stack">
      {data.weekly.map((report) => (
        <article key={report.week}>
          <h2>Week {report.week}</h2>
          <p className="lede">{report.headline}</p>
          <p className="meta-line">Report {report.reportDate}. The wording below is stored as written.</p>
          <DataTable
            columns={['KPI', 'Target', 'Current', 'Source', 'Status']}
            rows={report.kpis.map((row, index) => ({
              id: String(index),
              cells: [row[0], row[1], row[2], row[3], <span key="s" className={statusTone(row[4] ?? '')}>{row[4]}</span>],
            }))}
          />
          <h3>TikTok account, last 7 days</h3>
          <DataTable columns={['Metric', 'Value', 'vs prior 7 days']} rows={report.account.map((row, index) => ({ id: String(index), cells: row }))} />
          <h3>Posts that week</h3>
          <DataTable columns={['Date', 'Post', 'Format', 'Views', 'Avg watch', 'Watched full', 'Eng. rate', 'Saves', 'Follows', 'Note']} numeric={[3, 4, 5, 6, 7, 8]} rows={report.posts.map((row, index) => ({ id: String(index), cells: row }))} />
          <p>{report.weekTotals}</p>
          <h3>Search</h3>
          <DataTable columns={['Search week', 'Clicks', 'Impressions', 'CTR', 'Avg position']} numeric={[1, 2, 3, 4]} rows={report.site.map((row, index) => ({ id: String(index), cells: row }))} />
          <p>{report.siteNotes}</p>
          <h3>Benchmark note</h3>
          <p>{report.bench}</p>
          <h3>Recommendations</h3>
          <ol className="recs">
            {report.recs.map((rec) => <li key={rec.slice(0, 48)}>{rec}</li>)}
          </ol>
          <p className="meta-line">{report.sources}</p>
        </article>
      ))}
    </div>
  )
}

function BenchmarkPanel({ data }: { data: DashboardData }) {
  const [platform, setPlatform] = useState('TikTok')
  const [sort, setSort] = useState('Median as % of followers')
  const rows = data.benchmark.accounts.filter((row) => row.platform === platform)
  const sorted = rows.slice().sort((a, b) => {
    const value = (row: typeof a) => {
      if (sort === 'Followers') return row.followers
      if (sort === 'Median views') return row.medianViews
      if (sort === 'Posts in last 30d') return row.posts30
      if (sort === 'Account') return null
      return row.medianPct
    }
    if (sort === 'Account') return (a.account ?? '').localeCompare(b.account ?? '')
    const left = value(a)
    const right = value(b)
    if (left === null && right === null) return (a.account ?? '').localeCompare(b.account ?? '')
    if (left === null) return 1
    if (right === null) return -1
    return right - left
  })
  const num = (value: number | null) => (value === null ? 'not visible' : formatInt(value))
  const med = (value: number | null) => {
    if (value === null) return 'not visible'
    return value % 1 === 0 ? formatInt(value) : value.toLocaleString('en-US', { maximumFractionDigits: 1 })
  }
  const share = (value: number | null) => (value === null ? 'not visible' : (Math.abs(value) >= 10 ? value.toFixed(1) : value.toFixed(2)) + '%')
  return (
    <div className="panel">
      <div className="panel-bar">
        <div className="seg">
          {['TikTok', 'Instagram', 'LinkedIn'].map((name) => (
            <button key={name} type="button" aria-pressed={platform === name} onClick={() => setPlatform(name)}>{name}</button>
          ))}
        </div>
        <label>
          Sort
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {['Account', 'Followers', 'Median views', 'Median as % of followers', 'Posts in last 30d'].map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <p>Public read {data.benchmark.readLabel}. Missing figures stay "not visible" and were not estimated. {data.sources.benchmark}</p>
      </div>
      {platform === 'TikTok' ? (
        <DataTable
          columns={['Account', 'Handle', 'Followers', 'Likes', 'Videos', 'Posts in 30d', 'Median views', 'Median % of followers', 'Top post', 'Top views']}
          numeric={[2, 3, 4, 5, 6, 7, 9]}
          rows={sorted.map((row) => ({
            id: row.handle + row.account,
            className: row.account === 'Kobi Levi Design' ? 'row-total' : undefined,
            cells: [row.account, row.handle, num(row.followers), num(row.likes), num(row.posts), row.posts30 === null ? 'not visible' : String(row.posts30), med(row.medianViews), share(row.medianPct), row.topTopic ?? 'not visible', num(row.topViews)],
          }))}
        />
      ) : (
        <DataTable
          columns={['Account', 'Handle', 'Followers', 'Posts', 'Source']}
          numeric={[2, 3]}
          rows={sorted.map((row) => ({ id: row.handle + row.account, cells: [row.account, row.handle, num(row.followers), num(row.posts), row.source] }))}
        />
      )}
      <h3>Notes</h3>
      <DataTable columns={['Account', 'Handle', 'Notes']} rows={sorted.map((row) => ({ id: 'n-' + row.handle + row.account, cells: [row.account, row.handle, `${row.source}. ${row.notes}`] }))} />
    </div>
  )
}

function SearchPanel({ data, view }: { data: DashboardData; view: ViewModel }) {
  const [windowName, setWindowName] = useState('Last 28 days')
  const window = data.searchConsole.fixedWindows[windowName]
  return (
    <div className="panel stack">
      <p>
        {view.gsc.clicks === null ? 'No daily Search Console days in this range.' : `${formatInt(view.gsc.clicks)} clicks and ${formatInt(view.gsc.impressions ?? 0)} impressions across ${view.gsc.days} days (${view.gsc.ctr ?? 'no CTR'}).`}
        {' '}Series {view.gsc.seriesStart} to {view.gsc.seriesEnd}. Prior period clicks: {view.gsc.priorClicks === null ? 'no data' : formatInt(view.gsc.priorClicks)}.
      </p>
      <p className="meta-line">{view.gsc.source}</p>
      <div className="seg">
        {Object.keys(data.searchConsole.fixedWindows).map((name) => (
          <button key={name} type="button" aria-pressed={windowName === name} onClick={() => setWindowName(name)}>{name}</button>
        ))}
      </div>
      {window ? (
        <>
          <p>{window.range}: {window.clicks} clicks, {window.impressions} impressions, CTR {window.ctr}, average position {window.position}.</p>
          <div className="split-tables">
            <DataTable columns={['Query', 'Clicks', 'Impr.', 'CTR', 'Pos.']} numeric={[1, 2, 3, 4]} rows={window.queries.map((row, index) => ({ id: String(index), cells: row }))} />
            <DataTable columns={['Page', 'Clicks', 'Impr.', 'CTR', 'Pos.']} numeric={[1, 2, 3, 4]} rows={window.pages.map((row, index) => ({ id: String(index), cells: row }))} />
            <DataTable columns={['Country', 'Clicks', 'Impr.', 'CTR', 'Pos.']} numeric={[1, 2, 3, 4]} rows={window.countries.map((row, index) => ({ id: String(index), cells: row }))} />
            <DataTable columns={['Device', 'Clicks', 'Impr.', 'CTR', 'Pos.']} numeric={[1, 2, 3, 4]} rows={window.devices.map((row, index) => ({ id: String(index), cells: row }))} />
          </div>
        </>
      ) : null}
    </div>
  )
}

function LinkedInPanel({ data, view }: { data: DashboardData; view: ViewModel }) {
  const posts = data.linkedin.windowPosts.filter((post) => post.date >= view.from && post.date <= view.to)
  return (
    <div className="panel stack">
      <p>Account snapshot: {formatInt(data.linkedin.account.postImpressions)} post impressions, {formatInt(data.linkedin.account.profileViewers)} profile viewers. {data.linkedin.account.source}</p>
      {posts.length === 0 ? <p className="empty">No LinkedIn posts in this date range.</p> : (
        <DataTable
          columns={['Date', 'Post', 'Impressions', 'In / out of network', 'Members reached', 'Profile viewers', 'Followers gained', 'Engagements', 'Eng. rate', 'Notes']}
          numeric={[2, 4, 5, 6, 7, 8]}
          rows={posts.map((post) => ({
            id: String(post.n),
            cells: [
              `${formatDay(post.date)} (${post.dateNote})`,
              post.url ? <a key="u" href={post.url} target="_blank" rel="noreferrer">{post.title}</a> : post.title,
              post.impressions === null ? 'no data' : formatInt(post.impressions),
              post.inNetworkPct === null || post.outNetworkPct === null ? 'no data' : `${post.inNetworkPct}% in, ${post.outNetworkPct}% out`,
              post.membersReached === null ? 'no data' : formatInt(post.membersReached),
              missing(post.profileViewers),
              missing(post.followersGained),
              missing(post.socialEngagements),
              post.engRate === null ? 'no data' : post.engRate.toFixed(1) + '%',
              post.metricsNote,
            ],
          }))}
        />
      )}
      <p className="meta-line">Site clicks from LinkedIn: no data yet. {data.sources.linkedin}</p>
    </div>
  )
}

function PaidPanel({ data, view }: { data: DashboardData; view: ViewModel }) {
  const costs = derivedPaid(data.paid.sep2025)
  const matchesCut = (post: Post) =>
    (view.shoe === ALL_SHOES || post.shoe === view.shoe) && (view.format === 'All formats' || post.fmt === view.format)
  const visible = data.posts.filter((post) => post.paid && matchesCut(post) && post.date >= view.from && post.date <= view.to)
  const outside = data.posts.filter((post) => post.paid && matchesCut(post) && (post.date < view.from || post.date > view.to))
  return (
    <div className="panel stack">
      <p>Paid rows are listed here even when the sidebar is set to organic. The date, format and shoe filters still apply to the first table.</p>
      <DataTable
        columns={['Item', 'Finding', 'Source and date']}
        rows={[
          ...data.paid.facts.map((fact) => ({ id: fact.item, cells: [fact.item, fact.finding, fact.source] as ReactNode[] })),
          { id: 'derived', cells: ['Sep 2025 test, derived', `${money(costs.perFollower)} per follower, ${money(costs.per1k)} per 1k impressions, ${money(costs.perClick)} per click, ${money(costs.perProfileVisit)} per profile visit.`, 'Computed from the lifetime figures. Not a reported rate.'] },
        ]}
      />
      <h3>Paid posts in this date range ({visible.length})</h3>
      {visible.length === 0 ? <p className="empty">None in this date range. F1 is 20 Nov 2026. The Heels ads are 16–17 Sep 2025.</p> : (
        <DataTable
          columns={['Date', 'Code', 'Post', 'Type', 'Views', 'Reach', 'Completion', 'Avg watch', 'Follows', 'Follows / 1k']}
          numeric={[4, 5, 6, 7, 8, 9]}
          rows={visible.map((post) => ({
            id: post.id,
            className: 'row-paid',
            cells: [formatDay(post.date), post.code, post.name, typeWord(post), formatInt(post.views), post.reach === null ? 'no data' : formatInt(post.reach), post.completion === null ? 'no data' : post.completion.toFixed(1) + '%', post.avgWatch === null ? 'no data' : post.avgWatch.toFixed(2) + 's', missing(post.follows), followsPer1k(post)],
          }))}
        />
      )}
      <h3>Paid posts outside this date range ({outside.length})</h3>
      {outside.length === 0 ? <p className="meta-line">Every paid post is inside the current dates.</p> : (
        <DataTable
          columns={['Date', 'Code', 'Post', 'Type', 'Views', 'Follows']}
          numeric={[4, 5]}
          rows={outside.map((post) => ({ id: post.id, className: 'row-paid', cells: [formatDay(post.date), post.code, post.name, typeWord(post), formatInt(post.views), missing(post.follows)] }))}
        />
      )}
    </div>
  )
}

function TestsPanel({ data, view }: { data: DashboardData; view: ViewModel }) {
  const base = data.tests.baseline
  return (
    <div className="panel stack">
      <p>{base.source} {data.sources.tests}</p>
      <div className="mini-stats">
        <div><span>Median 3s hold</span><strong>{base.median_ret3s.toFixed(1)}%</strong></div>
        <div><span>Median completion</span><strong>{base.median_completion.toFixed(1)}%</strong></div>
        <div><span>Median follows</span><strong>{base.median_follows}</strong></div>
      </div>
      <DataTable
        columns={['Date', 'Post', '3s hold', 'Completion', 'Follows', 'Views']}
        numeric={[2, 3, 4, 5]}
        rows={base.rows.map((row) => ({ id: row.id, cells: [formatDay(row.date), row.name, row.ret3s + '%', row.completion.toFixed(1) + '%', String(row.follows), formatInt(row.views)] }))}
      />
      <h3>Tests</h3>
      <DataTable
        columns={['Date', 'Variable', 'Description', '3s hold', 'Compared with', 'Completion', 'Follows', 'Views', 'Scored', 'Verdict']}
        rows={data.tests.items.map((item) => ({
          id: item.post_id,
          cells: [
            formatDay(item.date),
            item.variable_changed,
            item.description,
            item.ret_3s === null ? 'no data yet' : item.ret_3s + '%',
            item.compare_label ?? `process-opener median, ${base.median_ret3s}% at 3s`,
            item.completion === null ? 'no data yet' : item.completion.toFixed(1) + '%',
            item.follows === null ? 'no data yet' : String(item.follows),
            item.views === null ? 'no data yet' : formatInt(item.views),
            item.scored_at ? formatDay(item.scored_at) : 'no data yet',
            item.verdict || 'not scored yet',
          ],
        }))}
      />
      <p className="meta-line">{view.tests.pending} EE1 and EE2 are not test slots.</p>
    </div>
  )
}

function SourcesPanel({ data }: { data: DashboardData }) {
  return (
    <div className="panel stack">
      <p>{data.meta.about}</p>
      <dl className="sources">
        {Object.entries(data.sources).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>How a number is paced</h3>
      <ul>
        {data.meta.conventions.map((line) => <li key={line}>{line}</li>)}
      </ul>
      <h3>Links</h3>
      <ul>
        {data.links.map((link) => (
          <li key={link.href}><a href={link.href} target="_blank" rel="noreferrer">{link.title}</a> · {link.site} · {link.date}</li>
        ))}
      </ul>
    </div>
  )
}

export function Detail({ data, view, tab, platform }: { data: DashboardData; view: ViewModel; tab: TabName; platform: PlatformName }) {
  if (tab === 'Posts' && platform === 'LinkedIn') return <LinkedInPanel data={data} view={view} />
  if (tab === 'Posts' && platform === 'Website & Search') return <SearchPanel data={data} view={view} />
  if (tab === 'Posts') return <PostsPanel data={data} view={view} />
  if (tab === 'Weekly') return <WeeklyPanel data={data} />
  if (tab === 'Benchmark') return <BenchmarkPanel data={data} />
  if (tab === 'Search') return platform === 'TikTok' || platform === 'LinkedIn' ? <p className="empty">Search is hidden while the platform filter is {platform}. Switch to All platforms or Website & Search.</p> : <SearchPanel data={data} view={view} />
  if (tab === 'LinkedIn') return platform === 'TikTok' || platform === 'Website & Search' ? <p className="empty">LinkedIn is hidden while the platform filter is {platform}.</p> : <LinkedInPanel data={data} view={view} />
  if (tab === 'Paid') return platform === 'LinkedIn' || platform === 'Website & Search' ? <p className="empty">Paid TikTok is hidden while the platform filter is {platform}.</p> : <PaidPanel data={data} view={view} />
  if (tab === 'Tests') return <TestsPanel data={data} view={view} />
  return <SourcesPanel data={data} />
}
