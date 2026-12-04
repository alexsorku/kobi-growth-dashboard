export interface Snap {
  date: string
  v: number
  note: string
}

export interface Post {
  id: string
  date: string
  code: string
  name: string
  shoe: string
  fmt: string
  paid: boolean
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
  avgWatch: number | null
  completion: number | null
  follows: number | null
  reach: number | null
  profileViews: number | null
  ret: (number | null)[] | null
  unreliable?: boolean
  reliabilityNote?: string
}

export interface Audience {
  age: number[]
  female?: number
  male?: number
  newViewers: number
  nonFollowers: number
  countries: [string, number][]
  traffic: [string, number][]
}

export interface LiPost {
  n: number
  date: string
  dateNote: string
  title: string
  url: string
  impressions: number | null
  inNetworkPct: number | null
  outNetworkPct: number | null
  membersReached: number | null
  profileViewers: number | null
  followersGained: number | null
  socialEngagements: number | null
  engRate: number | null
  metricsNote: string
}

export interface LiAccount {
  profileViewers: number
  postImpressions: number
  source: string
}

export interface GscWindow {
  range: string
  clicks: string
  impressions: string
  ctr: string
  position: string
  queries: string[][]
  pages: string[][]
  countries: string[][]
  devices: string[][]
}

export interface PaidFact {
  item: string
  finding: string
  source: string
}

export interface Sep2025 {
  spend: number
  impressions: number
  clicks: number
  profileVisits: number
  follows: number
}

export interface BenchAccount {
  group: string
  account: string
  platform: string
  handle: string
  url: string
  followers: number | null
  likes: number | null
  posts: number | null
  posts30: number | null
  freq: string
  recentN: number | null
  medianViews: number | null
  medianPct: number | null
  topDate: string | null
  topTopic: string | null
  topViews: number | null
  topUrl: string | null
  inChart: boolean
  source: string
  notes: string
}

export interface AbTest {
  post_id: string
  date: string
  variable_changed: string
  description: string
  ret_3s: number | null
  completion: number | null
  follows: number | null
  views: number | null
  scored_at: string | null
  verdict: string
  compare_ret3s?: number
  compare_label?: string
}

export interface BaselineRow {
  id: string
  date: string
  name: string
  ret3s: number
  completion: number
  follows: number
  views: number
}

export interface WeeklyReport {
  week: string
  reportDate: string
  headline: string
  kpis: string[][]
  account: string[][]
  posts: string[][]
  weekTotals: string
  site: string[][]
  siteNotes: string
  bench: string
  recs: string[]
  sources: string
}

export interface CountTarget {
  label: string
  baseline: number
  target: number
  targetLabel: string
  by: string
  perDay: boolean
  source: string
  stretch?: boolean
  longTerm?: number
  longTermBy?: string
}

export interface DashboardData {
  schemaVersion: number
  meta: {
    brand: string
    product: string
    timezone: string
    dataThrough: string
    dataThroughLabel: string
    asOf: string
    winStart: string
    winEnd: string
    longTermBy: string
    retentionSeconds: number[]
    ageBands: string[]
    about: string
    conventions: string[]
    legacyKeys: Record<string, string>
  }
  sources: {
    dataThrough: string
    posts: string
    k12: string
    audience: string
    tiktokFollowers: string
    linkedin: string
    inquiries: string
    baselines: string
    gscDaily: string
    gscFixed: string
    paid: string
    benchmark: string
    tests: string
    weekly: string
    pacing: string
  }
  targets: {
    tiktokMedianViews: CountTarget
    tiktokFollowers: CountTarget
    linkedinPosts: CountTarget
    linkedinFollowers: CountTarget
    inquiries: { label: string; trackingOnly: boolean; target: null; source: string }
  }
  links: { title: string; site: string; date: string; href: string }[]
  posts: Post[]
  audience: Record<string, Audience>
  snapshots: {
    tiktokFollowers: Snap[]
    linkedinFollowers: Snap[]
    linkedinPosts: Snap[]
    inquiries: Snap[]
  }
  linkedin: { windowPosts: LiPost[]; account: LiAccount }
  searchConsole: {
    property: string
    start: string
    clicks: number[]
    impressions: number[]
    fixedWindows: Record<string, GscWindow>
  }
  paid: { sep2025: Sep2025; facts: PaidFact[] }
  benchmark: { readLabel: string; accounts: BenchAccount[] }
  tests: { items: AbTest[]; baseline: { source: string; rows: BaselineRow[]; median_ret3s: number; median_completion: number; median_follows: number } }
  weekly: WeeklyReport[]
}

export const RANGE_KEYS = ['7D', '14D', '30D', '60D', 'This month', 'KPI window', 'All time'] as const
export type RangeKey = (typeof RANGE_KEYS)[number]
export const PLATFORMS = ['All platforms', 'TikTok', 'LinkedIn', 'Website & Search'] as const
export type PlatformName = (typeof PLATFORMS)[number]
export const KINDS = ['Organic', 'Paid', 'All'] as const
export type Kind = (typeof KINDS)[number]
export const FORMATS = ['All formats', 'Video', 'Carousel'] as const
export type FormatName = (typeof FORMATS)[number]
export const TABS = ['Overview', 'Posts', 'Weekly', 'Benchmark', 'Search', 'LinkedIn', 'Paid', 'Tests', 'Sources'] as const
export type TabName = (typeof TABS)[number]

export const ALL_SHOES = 'All shoes'
