import type { Audience, Post, Sep2025, Snap } from '../types.ts'
import { clamp, dayNumber, isoFromDay } from './format.ts'

export function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const n = sorted.length
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2
}

export function typeWord(post: Post): string {
  if (!post.paid) return 'Organic'
  return post.code.startsWith('AD') ? 'Paid ad' : 'Paid boost'
}

function weighted(posts: Post[], pick: (post: Post) => number | null, skipUnreliable: boolean): number | null {
  let weight = 0
  let total = 0
  for (const post of posts) {
    if (skipUnreliable && post.unreliable) continue
    const value = pick(post)
    if (value === null) continue
    weight += post.views
    total += value * post.views
  }
  return weight > 0 ? total / weight : null
}

export interface Agg {
  n: number
  views: number
  eng: number
  engRate: number | null
  median: number | null
  follows: number
  followsPer1k: number | null
  hook: number | null
  hookN: number
  completion: number | null
  avgWatch: number | null
}

export function aggregate(posts: Post[], holdIndex: number): Agg {
  const views = posts.reduce((sum, post) => sum + post.views, 0)
  const eng = posts.reduce((sum, post) => sum + post.likes + post.comments + post.shares + post.saves, 0)
  const follows = posts.reduce((sum, post) => sum + (post.follows ?? 0), 0)
  return {
    n: posts.length,
    views,
    eng,
    follows,
    engRate: views > 0 ? (eng / views) * 100 : null,
    median: median(posts.map((post) => post.views)),
    followsPer1k: views > 0 ? (follows / views) * 1000 : null,
    hook: weighted(posts, (post) => (post.ret && holdIndex >= 0 ? (post.ret[holdIndex] ?? null) : null), true),
    hookN: posts.filter((post) => post.ret !== null && !post.unreliable).length,
    completion: weighted(posts, (post) => post.completion, false),
    avgWatch: weighted(posts, (post) => post.avgWatch, false),
  }
}

export function snapAt(snaps: Snap[], day: string): Snap | null {
  let found: Snap | null = null
  for (const snap of snaps) {
    if (snap.date <= day && (found === null || snap.date >= found.date)) found = snap
  }
  return found
}

export function priorWindow(from: string, to: string): { from: string; to: string } {
  const fromN = dayNumber(from)
  const toN = dayNumber(to)
  const len = toN - fromN + 1
  const priorTo = fromN - 1
  return { from: isoFromDay(priorTo - len + 1), to: isoFromDay(priorTo) }
}

export function rangeBounds(key: string, asOf: string, winStart: string): { from: string; to: string } {
  const asN = dayNumber(asOf)
  if (key === '7D') return { from: isoFromDay(asN - 6), to: asOf }
  if (key === '14D') return { from: isoFromDay(asN - 13), to: asOf }
  if (key === '30D') return { from: isoFromDay(asN - 29), to: asOf }
  if (key === '60D') return { from: isoFromDay(asN - 59), to: asOf }
  if (key === 'This month') return { from: asOf.slice(0, 8) + '01', to: asOf }
  if (key === 'KPI window') return { from: winStart, to: asOf }
  return { from: '2024-04-01', to: asOf }
}

export function lineValue(base: number, target: number, date: string, winStart: string, winEnd: string): number {
  const span = dayNumber(winEnd) - dayNumber(winStart)
  const frac = span <= 0 ? 1 : clamp((dayNumber(date) - dayNumber(winStart)) / span, 0, 1)
  return base + (target - base) * frac
}

export interface Pace {
  expected: number
  ok: boolean
  word: 'On pace' | 'Behind pace'
  text: string
  daysLeft: number
  gapClosed: number | null
}

export function paceStatus(
  current: number,
  base: number,
  target: number,
  asOf: string,
  winStart: string,
  winEnd: string,
  perDay: boolean,
  formatInt: (n: number) => string,
  formatDay: (iso: string) => string,
): Pace {
  const expected = lineValue(base, target, asOf, winStart, winEnd)
  const daysLeft = dayNumber(winEnd) - dayNumber(asOf)
  const need = daysLeft > 0 ? (target - current) / daysLeft : 0
  const ok = current >= expected
  const daily = perDay && need > 0 && daysLeft > 0 ? `, needs +${need.toFixed(1)} a day` : ''
  const gapClosed = target === base ? null : ((current - base) / (target - base)) * 100
  return {
    expected,
    ok,
    word: ok ? 'On pace' : 'Behind pace',
    text: `vs ${formatDay(winEnd)}: expected ${formatInt(expected)} by ${formatDay(asOf)}${daily}`,
    daysLeft,
    gapClosed,
  }
}

export interface MixRow {
  label: string
  value: number
  display: string
}

export function audienceMix(posts: Post[], audience: Record<string, Audience>, ageBands: string[]) {
  const age = ageBands.map(() => 0)
  let ageWeight = 0
  let female = 0
  let male = 0
  let genderWeight = 0
  const countries: Record<string, number> = {}
  let countryWeight = 0
  const traffic: Record<string, number> = {}
  let trafficWeight = 0
  let used = 0
  for (const post of posts) {
    const row = audience[post.id]
    if (post.unreliable || !row) continue
    used += 1
    if (row.age.length === ageBands.length) {
      row.age.forEach((value, index) => {
        age[index] += value * post.views
      })
      ageWeight += post.views
    }
    if (row.female !== undefined && row.male !== undefined) {
      female += row.female * post.views
      male += row.male * post.views
      genderWeight += post.views
    }
    if (row.countries.length > 0) {
      for (const [name, value] of row.countries) countries[name] = (countries[name] ?? 0) + value * post.views
      countryWeight += post.views
    }
    if (row.traffic.length > 0) {
      for (const [name, value] of row.traffic) traffic[name] = (traffic[name] ?? 0) + value * post.views
      trafficWeight += post.views
    }
  }
  const top = (map: Record<string, number>, weight: number): MixRow[] =>
    Object.keys(map)
      .map((label) => ({ label, value: map[label] / weight, display: (map[label] / weight).toFixed(1) + '%' }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  return {
    used,
    age: ageWeight > 0 ? ageBands.map((label, index) => ({ label, value: age[index] / ageWeight, display: (age[index] / ageWeight).toFixed(1) + '%' })) : [],
    gender:
      genderWeight > 0
        ? [
            { label: 'Female', value: female / genderWeight, display: (female / genderWeight).toFixed(1) + '%' },
            { label: 'Male', value: male / genderWeight, display: (male / genderWeight).toFixed(1) + '%' },
          ]
        : [],
    countries: countryWeight > 0 ? top(countries, countryWeight) : [],
    traffic: trafficWeight > 0 ? top(traffic, trafficWeight) : [],
  }
}

export function seriesSum(values: number[], start: string, from: string, to: string): { total: number; days: number; dates: string[] } | null {
  const end = isoFromDay(dayNumber(start) + values.length - 1)
  const first = from > start ? from : start
  const last = to < end ? to : end
  if (first > last) return null
  let total = 0
  const dates: string[] = []
  for (let n = dayNumber(first); n <= dayNumber(last); n += 1) {
    const date = isoFromDay(n)
    total += values[n - dayNumber(start)]
    dates.push(date)
  }
  return { total, days: dates.length, dates }
}

export function seriesEnd(start: string, length: number): string {
  return isoFromDay(dayNumber(start) + length - 1)
}

export function derivedPaid(sep: Sep2025) {
  return {
    perFollower: sep.spend / sep.follows,
    per1k: (sep.spend / sep.impressions) * 1000,
    perClick: sep.spend / sep.clicks,
    perProfileVisit: sep.spend / sep.profileVisits,
  }
}
