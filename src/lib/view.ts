import type { DashboardData, FormatName, Kind, PlatformName, Post, RangeKey } from '../types.ts'
import { ALL_SHOES } from '../types.ts'
import {
  dayNumber,
  formatDay,
  formatInt,
  formatMaybe,
  formatPctOf,
  formatRange,
  formatShare,
  parseCount,
  signed,
} from './format.ts'
import {
  aggregate,
  audienceMix,
  lineValue,
  paceStatus,
  priorWindow,
  rangeBounds,
  seriesEnd,
  seriesSum,
  snapAt,
  typeWord,
  type Agg,
  type MixRow,
} from './metrics.ts'

export interface Filters {
  rangeKey: RangeKey
  platform: PlatformName
  kind: Kind
  format: FormatName
  shoe: string
}

export function defaultFilters(): Filters {
  return { rangeKey: 'KPI window', platform: 'All platforms', kind: 'Organic', format: 'All formats', shoe: ALL_SHOES }
}

export interface KpiModel {
  id: string
  label: string
  platform: PlatformName | 'both'
  value: string
  pctLabel: string | null
  targetLabel: string
  bar: number | null
  paceWord: string
  paceOk: boolean | null
  paceDetail: string
  source: string
  detail: string
}

export interface QualityStat {
  id: string
  label: string
  value: string
  platform: PlatformName
  detail: string
}

export interface FPoint {
  label: string
  iso: string
  actual: number | null
  pace: number
  note: string
}

export interface ViewsPoint {
  label: string
  name: string
  shoe: string
  dateLabel: string
  organic: number
  paid: number
  kindLabel: string
  unreliable: boolean
  views: number
}

export interface HoldPoint {
  label: string
  name: string
  dateLabel: string
  hold: number | null
  completion: number | null
  unreliable: boolean
  curve: string[] | null
}

export interface GPoint {
  label: string
  full: string
  clicks: number
  impressions: number
}

export interface RankRow {
  label: string
  value: number
  display: string
  highlight?: boolean
  title?: string
}

export interface TestRow {
  name: string
  dateLabel: string
  hold: number
  completion: number
  follows: number
  views: number
}

export interface ViewModel {
  rangeLabel: string
  priorLabel: string
  rangeNote: string
  from: string
  to: string
  shoe: string
  format: FormatName
  posts: Post[]
  organicCount: number
  paidCount: number
  shoes: string[]
  kpis: KpiModel[]
  longTerm: {
    byLabel: string
    tiktok: { current: string; target: string; pct: string; source: string }
    linkedin: { current: string; target: string; pct: string; source: string }
    detail: string
  }
  quality: QualityStat[]
  followers: {
    tiktok: FPoint[]
    linkedin: FPoint[]
    ttDomain: [number, number]
    liDomain: [number, number]
    source: string
  }
  views: ViewsPoint[]
  hold: HoldPoint[]
  audience: { used: number; caption: string; traffic: MixRow[]; countries: MixRow[]; age: MixRow[]; gender: MixRow[] }
  gsc: {
    points: GPoint[]
    clicks: number | null
    impressions: number | null
    days: number
    ctr: string | null
    priorClicks: number | null
    priorImpressions: number | null
    seriesStart: string
    seriesEnd: string
    source: string
  }
  benchmark: { byPct: RankRow[]; byViews: RankRow[]; linkedin: RankRow[]; source: string; readLabel: string }
  tests: { medianHold: number; medianCompletion: number; medianFollows: number; rows: TestRow[]; pending: string; source: string }
  linkedinBars: RankRow[]
  gscRanks: Record<string, { queries: RankRow[]; pages: RankRow[]; countries: RankRow[]; devices: RankRow[] }>
}

function text(value: string | null | undefined): string {
  return value ?? ''
}

function matches(post: Post, from: string, to: string, kind: Kind, format: FormatName, shoe: string): boolean {
  if (post.date < from || post.date > to) return false
  if (kind === 'Organic' && post.paid) return false
  if (kind === 'Paid' && !post.paid) return false
  if (format !== 'All formats' && post.fmt !== format) return false
  if (shoe !== ALL_SHOES && text(post.shoe) !== shoe) return false
  return true
}

function changeLine(current: number | null, previous: number | null, digits: number, suffix: string, priorLabel: string): string {
  if (current === null || previous === null) return `Change vs prior period (${priorLabel}): no prior data`
  return `Change vs prior period (${priorLabel}): ${signed(current - previous, digits, suffix)}`
}

function goal(args: {
  id: string
  label: string
  platform: PlatformName
  current: number | null
  previous: number | null
  base: number
  target: number
  targetLabel: string
  perDay: boolean
  asOf: string
  winStart: string
  winEnd: string
  source: string
  extra: string
  priorLabel: string
}): KpiModel {
  if (args.current === null) {
    return {
      id: args.id,
      label: args.label,
      platform: args.platform,
      value: 'no data yet',
      pctLabel: null,
      targetLabel: args.targetLabel,
      bar: null,
      paceWord: 'No reading',
      paceOk: null,
      paceDetail: '',
      source: args.source,
      detail: `No reading on or before ${formatDay(args.asOf)}.\n${args.source}\n${args.extra}`,
    }
  }
  const pace = paceStatus(args.current, args.base, args.target, args.asOf, args.winStart, args.winEnd, args.perDay, formatInt, formatDay)
  const pct = formatPctOf(args.current, args.target)
  const gap = pace.gapClosed === null ? '' : `From the baseline of ${formatInt(args.base)}, ${pace.gapClosed.toFixed(1)}% of the gap to target is closed.`
  return {
    id: args.id,
    label: args.label,
    platform: args.platform,
    value: formatInt(args.current),
    pctLabel: pct,
    targetLabel: args.targetLabel,
    bar: Math.max(0, Math.min(100, (args.current / args.target) * 100)),
    paceWord: pace.word,
    paceOk: pace.ok,
    paceDetail: pace.text,
    source: args.source,
    detail: [
      `${pct} of target ${args.targetLabel}.`,
      pace.text,
      changeLine(args.current, args.previous, 0, '', args.priorLabel),
      gap,
      args.extra,
      args.source,
    ]
      .filter(Boolean)
      .join('\n'),
  }
}

function followerSeries(
  snaps: DashboardData['snapshots']['tiktokFollowers'],
  base: number,
  target: number,
  winStart: string,
  winEnd: string,
  to: string,
): FPoint[] {
  const points: FPoint[] = snaps
    .filter((snap) => snap.date <= to)
    .map((snap) => ({
      label: formatDay(snap.date),
      iso: snap.date,
      actual: snap.v,
      pace: lineValue(base, target, snap.date, winStart, winEnd),
      note: snap.note,
    }))
  if (winEnd > to) {
    points.push({
      label: formatDay(winEnd),
      iso: winEnd,
      actual: null,
      pace: target,
      note: 'Target date on the straight-line pace. Not a reading.',
    })
  }
  return points
}

function tightDomain(points: FPoint[]): [number, number] {
  const values = points.flatMap((point) => (point.actual === null ? [point.pace] : [point.actual, point.pace]))
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(8, (max - min) * 0.25)
  return [Math.floor(min - pad), Math.ceil(max + pad)]
}

function ranksFromPairs(rows: string[][], labelIndex: number, valueIndex: number): RankRow[] {
  return rows.map((row) => ({
    label: row[labelIndex] ?? '',
    value: parseCount(row[valueIndex] ?? '0'),
    display: row[valueIndex] ?? '',
    title: row.join(' · '),
  }))
}

function qualityFrom(agg: Agg, prior: Agg, priorLabel: string, source: string, hookNote: string): QualityStat[] {
  const line = (id: string, label: string, value: string, current: number | null, previous: number | null, digits: number, suffix: string, note: string): QualityStat => ({
    id,
    label,
    value,
    platform: 'TikTok',
    detail: `${note}\n${changeLine(current, previous, digits, suffix, priorLabel)}\n${source}`,
  })
  return [
    line('hook', '3s hold', formatMaybe(agg.hook, 1, '%'), agg.hook, prior.hook, 1, ' pts', hookNote),
    line('completion', 'Completion', formatMaybe(agg.completion, 1, '%'), agg.completion, prior.completion, 1, ' pts', 'View-weighted share who watched to the end.'),
    line('watch', 'Avg watch', agg.avgWatch === null ? 'no data yet' : `${agg.avgWatch.toFixed(2)}s`, agg.avgWatch, prior.avgWatch, 2, 's', 'View-weighted average watch time.'),
    line('eng', 'Eng. rate', formatMaybe(agg.engRate, 2, '%'), agg.engRate, prior.engRate, 2, ' pts', 'Likes + comments + shares + saves, divided by views.'),
  ]
}

export function buildView(data: DashboardData, filters: Filters): ViewModel {
  const bounds = rangeBounds(filters.rangeKey, data.meta.asOf, data.meta.winStart)
  const prior = priorWindow(bounds.from, bounds.to)
  const asOf = bounds.to < data.meta.asOf ? bounds.to : data.meta.asOf
  const holdIndex = data.meta.retentionSeconds.indexOf(3)
  const select = (kind: Kind, from: string, to: string) =>
    data.posts.filter((post) => matches(post, from, to, kind, filters.format, filters.shoe))
  const posts = select(filters.kind, bounds.from, bounds.to)
  const previousPosts = select(filters.kind, prior.from, prior.to)
  const organic = select('Organic', bounds.from, bounds.to)
  const organicPrev = select('Organic', prior.from, prior.to)
  const inWindow = (post: Post) => matches(post, bounds.from, bounds.to, 'All', filters.format, filters.shoe)
  const scoped = data.posts.filter(inWindow)
  const current = aggregate(posts, holdIndex)
  const previous = aggregate(previousPosts, holdIndex)
  const organicAgg = aggregate(organic, holdIndex)
  const organicPrevAgg = aggregate(organicPrev, holdIndex)
  const rangeLabel = formatRange(bounds.from, bounds.to)
  const priorLabel = formatRange(prior.from, prior.to)
  const ttNow = snapAt(data.snapshots.tiktokFollowers, asOf)
  const ttPrev = snapAt(data.snapshots.tiktokFollowers, prior.to)
  const liNow = snapAt(data.snapshots.linkedinFollowers, asOf)
  const liPrev = snapAt(data.snapshots.linkedinFollowers, prior.to)
  const liPostsNow = snapAt(data.snapshots.linkedinPosts, asOf)
  const liPostsPrev = snapAt(data.snapshots.linkedinPosts, prior.to)
  const inquiriesNow = snapAt(data.snapshots.inquiries, asOf)
  const inquiriesPrev = snapAt(data.snapshots.inquiries, prior.to)
  const medianTarget = data.targets.tiktokMedianViews
  const followerTarget = data.targets.tiktokFollowers
  const postTarget = data.targets.linkedinPosts
  const liFollowerTarget = data.targets.linkedinFollowers
  const kindWord = filters.kind.toLowerCase()
  const medianSource = `TikTok Studio · ${current.n} ${kindWord} posts · ${data.meta.dataThroughLabel}`
  const kpis: KpiModel[] = [
    goal({
      id: 'median',
      label: 'TikTok median views',
      platform: 'TikTok',
      current: current.median,
      previous: previous.median,
      base: medianTarget.baseline,
      target: medianTarget.target,
      targetLabel: medianTarget.targetLabel,
      perDay: medianTarget.perDay,
      asOf,
      winStart: data.meta.winStart,
      winEnd: data.meta.winEnd,
      source: medianSource,
      extra: `${medianTarget.source} The 600+ target is the organic median. This tile follows the organic / paid filter (${filters.kind}). Unreliable posts stay in the median. ${data.sources.pacing} ${data.sources.posts}`,
      priorLabel,
    }),
    goal({
      id: 'tt-followers',
      label: 'TikTok followers',
      platform: 'TikTok',
      current: ttNow?.v ?? null,
      previous: ttPrev?.v ?? null,
      base: followerTarget.baseline,
      target: followerTarget.target,
      targetLabel: followerTarget.targetLabel,
      perDay: followerTarget.perDay,
      asOf,
      winStart: data.meta.winStart,
      winEnd: data.meta.winEnd,
      source: ttNow?.note ?? data.sources.tiktokFollowers,
      extra: `${followerTarget.source} ${data.sources.tiktokFollowers} ${data.sources.pacing}`,
      priorLabel,
    }),
    goal({
      id: 'li-posts',
      label: 'LinkedIn posts',
      platform: 'LinkedIn',
      current: liPostsNow?.v ?? null,
      previous: liPostsPrev?.v ?? null,
      base: postTarget.baseline,
      target: postTarget.target,
      targetLabel: postTarget.targetLabel,
      perDay: postTarget.perDay,
      asOf,
      winStart: data.meta.winStart,
      winEnd: data.meta.winEnd,
      source: liPostsNow?.note ?? data.sources.linkedin,
      extra: `${postTarget.source} ${data.sources.linkedin} The weekly report can still say on track when the straight line says behind: both are shown, and neither is rewritten.`,
      priorLabel,
    }),
    goal({
      id: 'li-followers',
      label: 'LinkedIn followers',
      platform: 'LinkedIn',
      current: liNow?.v ?? null,
      previous: liPrev?.v ?? null,
      base: liFollowerTarget.baseline,
      target: liFollowerTarget.target,
      targetLabel: liFollowerTarget.targetLabel,
      perDay: liFollowerTarget.perDay,
      asOf,
      winStart: data.meta.winStart,
      winEnd: data.meta.winEnd,
      source: liNow?.note ?? data.sources.linkedin,
      extra: `${liFollowerTarget.source} ${data.sources.linkedin} ${data.sources.pacing}`,
      priorLabel,
    }),
  ]
  const inquiryValue = inquiriesNow ? String(inquiriesNow.v) : 'no data yet'
  kpis.push({
    id: 'inquiries',
    label: 'Inquiries',
    platform: 'Website & Search',
    value: inquiryValue,
    pctLabel: null,
    targetLabel: 'No target',
    bar: null,
    paceWord: 'Tracking only',
    paceOk: null,
    paceDetail: inquiriesNow && inquiriesPrev ? `Change vs prior period: ${signed(inquiriesNow.v - inquiriesPrev.v, 0)}` : 'No prior reading',
    source: inquiriesNow?.note ?? data.targets.inquiries.source,
    detail: `${data.targets.inquiries.source}\n${inquiriesNow?.note ?? ''}\n${inquiriesNow && inquiriesPrev ? changeLine(inquiriesNow.v, inquiriesPrev.v, 0, '', priorLabel) : 'Change vs prior period: no prior reading'}\n${data.sources.inquiries}`,
  })

  const gscClicks = seriesSum(data.searchConsole.clicks, data.searchConsole.start, bounds.from, bounds.to)
  const gscImpr = seriesSum(data.searchConsole.impressions, data.searchConsole.start, bounds.from, bounds.to)
  const gscClicksPrev = seriesSum(data.searchConsole.clicks, data.searchConsole.start, prior.from, prior.to)
  const gscImprPrev = seriesSum(data.searchConsole.impressions, data.searchConsole.start, prior.from, prior.to)
  const hookNote = `View-weighted. ${current.hookN} of ${current.n} posts have a retention curve and are not flagged unreliable.`
  const quality = qualityFrom(current, previous, priorLabel, data.sources.posts, hookNote)
  quality.push({
    id: 'f1k',
    label: 'Follows / 1k',
    value: formatMaybe(organicAgg.followsPer1k, 1),
    platform: 'TikTok',
    detail: `Organic only, including when the filter is paid or all. ${organicAgg.follows} follows from ${formatInt(organicAgg.views)} views across ${organicAgg.n} organic posts.\n${changeLine(organicAgg.followsPer1k, organicPrevAgg.followsPer1k, 1, '', priorLabel)}\n${data.sources.posts}`,
  })
  const ctr = gscClicks && gscImpr && gscImpr.total > 0 ? (gscClicks.total / gscImpr.total) * 100 : null
  const ctrPrev = gscClicksPrev && gscImprPrev && gscImprPrev.total > 0 ? (gscClicksPrev.total / gscImprPrev.total) * 100 : null
  quality.push({
    id: 'clicks',
    label: 'Search clicks',
    value: gscClicks ? formatInt(gscClicks.total) : 'no data yet',
    platform: 'Website & Search',
    detail: `${gscClicks ? `${gscClicks.days} days of the daily series fall in the range.` : 'No daily Search Console days in this range.'}\n${changeLine(gscClicks?.total ?? null, gscClicksPrev?.total ?? null, 0, '', priorLabel)}\n${data.sources.gscDaily}\n${data.sources.dataThrough}`,
  })
  quality.push({
    id: 'ctr',
    label: 'Search CTR',
    value: ctr === null ? 'no data yet' : ctr.toFixed(2) + '%',
    platform: 'Website & Search',
    detail: `${gscImpr ? formatInt(gscImpr.total) + ' impressions' : 'No impressions in range.'}\n${changeLine(ctr, ctrPrev, 2, ' pts', priorLabel)}\n${data.sources.gscDaily}`,
  })
  const liShown = data.linkedin.windowPosts.filter((post) => post.date >= bounds.from && post.date <= bounds.to)
  const liImpr = liShown.reduce((sum, post) => sum + (post.impressions ?? 0), 0)
  const liEng = liShown.reduce((sum, post) => sum + (post.socialEngagements ?? 0), 0)
  quality.push(
    {
      id: 'li-impr',
      label: 'LI post impr.',
      value: liShown.length ? formatInt(liImpr) : 'no data yet',
      platform: 'LinkedIn',
      detail: `Sum of post impression reads in the range (${liShown.length} posts). Account dashboard impressions are separate (${formatInt(data.linkedin.account.postImpressions)}).\n${data.linkedin.account.source}`,
    },
    {
      id: 'li-eng',
      label: 'LI engagements',
      value: liShown.length ? formatInt(liEng) : 'no data yet',
      platform: 'LinkedIn',
      detail: `Sum of social engagements on posts in the range.\n${data.sources.linkedin}`,
    },
    {
      id: 'li-account-impr',
      label: 'LI account impr.',
      value: formatInt(data.linkedin.account.postImpressions),
      platform: 'LinkedIn',
      detail: data.linkedin.account.source,
    },
    {
      id: 'li-viewers',
      label: 'LI profile viewers',
      value: formatInt(data.linkedin.account.profileViewers),
      platform: 'LinkedIn',
      detail: data.linkedin.account.source,
    },
  )

  const end = seriesEnd(data.searchConsole.start, data.searchConsole.clicks.length)
  const gscOrigin = dayNumber(data.searchConsole.start)
  const gscPoints: GPoint[] = []
  if (gscClicks && gscImpr) {
    const step = gscClicks.dates.length > 18 ? Math.ceil(gscClicks.dates.length / 6) : 1
    gscClicks.dates.forEach((date, index) => {
      const at = dayNumber(date) - gscOrigin
      gscPoints.push({
        label: index % step === 0 || index === gscClicks.dates.length - 1 ? formatDay(date) : '',
        full: formatDay(date),
        clicks: data.searchConsole.clicks[at],
        impressions: data.searchConsole.impressions[at],
      })
    })
  }

  const viewsKind: Kind = filters.kind === 'Paid' ? 'Paid' : 'All'
  const viewPosts = select(viewsKind, bounds.from, bounds.to).slice().sort((a, b) => (a.date === b.date ? text(a.code).localeCompare(text(b.code)) : a.date < b.date ? -1 : 1))
  const views: ViewsPoint[] = viewPosts.map((post) => ({
    label: post.unreliable ? text(post.code) + '*' : text(post.code),
    name: text(post.name),
    shoe: text(post.shoe) || 'Unassigned',
    dateLabel: formatDay(post.date),
    organic: post.paid ? 0 : post.views,
    paid: post.paid ? post.views : 0,
    kindLabel: typeWord(post),
    unreliable: Boolean(post.unreliable),
    views: post.views,
  }))
  const hold: HoldPoint[] = posts
    .filter((post) => post.ret !== null || post.completion !== null)
    .slice()
    .sort((a, b) => (a.date === b.date ? text(a.code).localeCompare(text(b.code)) : a.date < b.date ? -1 : 1))
    .map((post) => ({
      label: post.unreliable ? text(post.code) + '*' : text(post.code),
      name: text(post.name),
      dateLabel: formatDay(post.date),
      hold: post.ret && holdIndex >= 0 ? (post.ret[holdIndex] ?? null) : null,
      completion: post.completion,
      unreliable: Boolean(post.unreliable),
      curve: post.ret
        ? data.meta.retentionSeconds.map((second, index) => {
            const value = post.ret?.[index]
            return typeof value === 'number' ? `${second}s ${value}%` : `${second}s –`
          })
        : null,
    }))

  const mix = audienceMix(posts, data.audience, data.meta.ageBands)
  const ttPoints = followerSeries(data.snapshots.tiktokFollowers, followerTarget.baseline, followerTarget.target, data.meta.winStart, data.meta.winEnd, bounds.to)
  const liPoints = followerSeries(data.snapshots.linkedinFollowers, liFollowerTarget.baseline, liFollowerTarget.target, data.meta.winStart, data.meta.winEnd, bounds.to)
  const benchTikTok = data.benchmark.accounts.filter((row) => row.platform === 'TikTok' && row.inChart && row.medianPct !== null && row.medianViews !== null)
  const byPct = benchTikTok
    .slice()
    .sort((a, b) => (b.medianPct ?? 0) - (a.medianPct ?? 0))
    .map((row) => ({
      label: row.account,
      value: row.medianPct ?? 0,
      display: formatShare(row.medianPct ?? 0),
      highlight: row.account === 'Kobi Levi Design',
      title: `${row.source}. ${row.notes}`,
    }))
  const byViews = benchTikTok
    .slice()
    .sort((a, b) => (b.medianViews ?? 0) - (a.medianViews ?? 0))
    .map((row) => ({
      label: row.account,
      value: row.medianViews ?? 0,
      display: formatInt(row.medianViews ?? 0),
      highlight: row.account === 'Kobi Levi Design',
      title: `${row.source}. ${row.notes}`,
    }))
  const liBench = data.benchmark.accounts
    .filter((row) => row.platform === 'LinkedIn' && row.followers !== null)
    .map((row) => ({
      label: row.account,
      value: row.followers ?? 0,
      display: formatInt(row.followers ?? 0),
      title: row.source,
    }))
  if (liNow) {
    liBench.push({ label: 'Kobi Levi Design', value: liNow.v, display: formatInt(liNow.v), title: liNow.note + ' Account snapshot, not a public watchlist row.' })
  }
  liBench.sort((a, b) => b.value - a.value)
  const liBenchRank: RankRow[] = liBench.map((row) => ({ ...row, highlight: row.label === 'Kobi Levi Design' }))

  const gscRanks: ViewModel['gscRanks'] = {}
  for (const [name, window] of Object.entries(data.searchConsole.fixedWindows)) {
    gscRanks[name] = {
      queries: ranksFromPairs(window.queries, 0, 1),
      pages: ranksFromPairs(window.pages, 0, 1),
      countries: ranksFromPairs(window.countries, 0, 1),
      devices: ranksFromPairs(window.devices, 0, 1),
    }
  }

  const baseline = data.tests.baseline
  const pending = data.tests.items
    .map((item) => `${formatDay(item.date)} ${item.post_id}: ${item.variable_changed}. ${item.verdict ? item.verdict : 'Not scored yet'}. ${item.compare_label ?? 'Scored against the process-opener median.'}`)
    .join(' ')

  const shoes = [ALL_SHOES, ...Array.from(new Set(data.posts.map((post) => text(post.shoe)))).sort((a, b) => a.localeCompare(b))]
  const rangeNote =
    filters.rangeKey === 'KPI window'
      ? `KPI window is ${formatDay(data.meta.winStart)} to ${formatDay(data.meta.winEnd)}. Readings run through ${formatDay(bounds.to)}.`
      : `Showing ${rangeLabel}. Prior period ${priorLabel}.`

  const ttTarget = followerTarget.longTerm ?? 0
  const liTarget = liFollowerTarget.longTerm ?? 0
  return {
    rangeLabel,
    priorLabel,
    rangeNote,
    from: bounds.from,
    to: bounds.to,
    shoe: filters.shoe,
    format: filters.format,
    posts,
    organicCount: scoped.filter((post) => !post.paid).length,
    paidCount: scoped.filter((post) => post.paid).length,
    shoes,
    kpis,
    longTerm: {
      byLabel: formatDay(data.meta.longTermBy),
      tiktok: {
        current: ttNow ? formatInt(ttNow.v) : 'no data yet',
        target: formatInt(ttTarget),
        pct: ttNow && ttTarget ? formatPctOf(ttNow.v, ttTarget) : 'no data yet',
        source: ttNow?.note ?? data.sources.tiktokFollowers,
      },
      linkedin: {
        current: liNow ? formatInt(liNow.v) : 'no data yet',
        target: formatInt(liTarget),
        pct: liNow && liTarget ? formatPctOf(liNow.v, liTarget) : 'no data yet',
        source: liNow?.note ?? data.sources.linkedin,
      },
      detail: `Long term ${formatDay(data.meta.longTermBy)}: TikTok ${formatInt(ttTarget)}, LinkedIn ${formatInt(liTarget)}. ${followerTarget.source} ${liFollowerTarget.source}`,
    },
    quality,
    followers: {
      tiktok: ttPoints,
      linkedin: liPoints,
      ttDomain: [0, Math.ceil(followerTarget.target * 1.05)],
      liDomain: tightDomain(liPoints),
      source: `${data.sources.tiktokFollowers} ${data.sources.linkedin} Dashed line is the straight path from the baseline to the ${formatDay(data.meta.winEnd)} target. Dots are snapshot reads only.`,
    },
    views,
    hold,
    audience: {
      used: mix.used,
      caption: `View-weighted mix of ${mix.used} posts. Unreliable posts are excluded. Studio lists top countries and traffic sources, so shares need not sum to 100. The Bird post gender was only "mostly female", with no percentage, so it is left out of the gender split. ${data.sources.audience}`,
      traffic: mix.traffic,
      countries: mix.countries,
      age: mix.age,
      gender: mix.gender,
    },
    gsc: {
      points: gscPoints,
      clicks: gscClicks?.total ?? null,
      impressions: gscImpr?.total ?? null,
      days: gscClicks?.days ?? 0,
      ctr: ctr === null ? null : ctr.toFixed(2) + '%',
      priorClicks: gscClicksPrev?.total ?? null,
      priorImpressions: gscImprPrev?.total ?? null,
      seriesStart: data.searchConsole.start,
      seriesEnd: end,
      source: `${data.sources.gscDaily} ${data.sources.dataThrough} Fixed query and page tables use their own windows and are not cut by the date filter. ${data.sources.gscFixed}`,
    },
    benchmark: { byPct, byViews, linkedin: liBenchRank, source: data.sources.benchmark, readLabel: data.benchmark.readLabel },
    tests: {
      medianHold: baseline.median_ret3s,
      medianCompletion: baseline.median_completion,
      medianFollows: baseline.median_follows,
      rows: baseline.rows.map((row) => ({
        name: row.name,
        dateLabel: formatDay(row.date),
        hold: row.ret3s,
        completion: row.completion,
        follows: row.follows,
        views: row.views,
      })),
      pending,
      source: `${baseline.source} ${data.sources.tests}`,
    },
    linkedinBars: liShown.map((post) => ({
      label: text(post.title),
      value: post.impressions ?? 0,
      display: post.impressions === null ? 'no data yet' : formatInt(post.impressions),
      title: post.metricsNote,
    })),
    gscRanks,
  }
}
