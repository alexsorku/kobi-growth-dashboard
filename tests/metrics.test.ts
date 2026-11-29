import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validate } from '../src/data/load.ts'
import { derivedPaid } from '../src/lib/metrics.ts'
import { buildView } from '../src/lib/view.ts'
import { RANGE_KEYS, type Kind, type RangeKey } from '../src/types.ts'

const data = validate(JSON.parse(readFileSync(new URL('../public/data/dashboard-data.json', import.meta.url), 'utf8')))

function view(rangeKey: RangeKey = 'KPI window', kind: Kind = 'Organic', format: 'All formats' | 'Video' = 'All formats', shoe = 'All shoes') {
  return buildView(data, { rangeKey, platform: 'All platforms', kind, format, shoe })
}

describe('data file', () => {
  it('keeps the 29 Nov extract intact', () => {
    expect(data.posts).toHaveLength(30)
    expect(data.posts.filter((post) => post.paid)).toHaveLength(10)
    expect(data.benchmark.accounts).toHaveLength(29)
    expect(data.audience).toHaveProperty('7710167159288335639')
    expect(Object.keys(data.audience)).toHaveLength(27)
    expect(data.searchConsole.clicks).toHaveLength(90)
    expect(data.searchConsole.impressions).toHaveLength(90)
    expect(data.weekly).toHaveLength(1)
    const f1 = data.posts.find((post) => post.code === 'F1')
    expect(f1?.views).toBe(1799)
    expect(f1?.follows).toBe(29)
    expect(f1?.paid).toBe(true)
    expect(data.snapshots.tiktokFollowers.at(-1)?.v).toBe(40)
    expect(data.snapshots.linkedinFollowers.at(-1)?.v).toBe(657)
    expect(data.snapshots.linkedinPosts.at(-1)?.v).toBe(2)
    expect(data.snapshots.inquiries.at(-1)?.v).toBe(0)
    expect(data.linkedin.account.postImpressions).toBe(790)
    expect(data.linkedin.windowPosts[0]?.impressions).toBe(671)
    expect(data.paid.sep2025.spend).toBe(172.75)
    expect(data.tests.baseline.median_ret3s).toBe(52.5)
    expect(data.weekly[0]?.kpis[0]?.[4]).toContain('21% of target')
  })
})

describe('KPI window, organic', () => {
  const model = view()

  it('scores the north-star tiles from the source figures', () => {
    expect(model.posts).toHaveLength(11)
    expect(model.posts.every((post) => !post.paid)).toBe(true)
    expect(model.organicCount).toBe(11)
    expect(model.paidCount).toBe(1)
    expect(model.kpis.map((kpi) => kpi.value)).toEqual(['125', '40', '2', '657', '0'])
    expect(model.kpis.map((kpi) => kpi.pctLabel)).toEqual(['20.8%', '13.3%', '28.6%', '87.6%', null])
    expect(model.kpis.map((kpi) => kpi.paceWord)).toEqual(['Behind pace', 'Behind pace', 'Behind pace', 'Behind pace', 'Tracking only'])
    expect(model.kpis[0]?.paceDetail).toBe('vs 16 Dec: expected 314 by 29 Nov')
    expect(model.kpis[1]?.paceDetail).toBe('vs 16 Dec: expected 129 by 29 Nov, needs +15.3 a day')
    expect(model.kpis[2]?.paceDetail).toBe('vs 16 Dec: expected 3 by 29 Nov')
    expect(model.kpis[3]?.paceDetail).toBe('vs 16 Dec: expected 692 by 29 Nov, needs +5.5 a day')
    expect(model.longTerm.tiktok.pct).toBe('0.8%')
    expect(model.longTerm.linkedin.pct).toBe('43.8%')
  })

  it('keeps F1 visible on the views chart and out of the organic median', () => {
    expect(model.views.some((row) => row.kindLabel === 'Paid boost' && row.paid === 1799)).toBe(true)
    expect(model.views.filter((row) => row.paid > 0)).toHaveLength(1)
  })

  it('weights hold, completion and search the same way as the previous dashboard', () => {
    const byId = Object.fromEntries(model.quality.map((item) => [item.id, item.value]))
    expect(byId.hook).toBe('39.6%')
    expect(byId.completion).toBe('7.0%')
    expect(byId.watch).toBe('4.11s')
    expect(byId.eng).toBe('5.71%')
    expect(byId.f1k).toBe('0.7')
    expect(byId.clicks).toBe('151')
    expect(byId.ctr).toBe('3.42%')
    expect(model.gsc.impressions).toBe(4414)
    expect(model.gsc.days).toBe(11)
    expect(model.gsc.points.reduce((sum, point) => sum + point.clicks, 0)).toBe(151)
    expect(model.gsc.points.reduce((sum, point) => sum + point.impressions, 0)).toBe(4414)
    expect(model.audience.used).toBe(8)
  })
})

describe('filters', () => {
  it('changes the median when the cut changes and still separates paid', () => {
    expect(view('7D').kpis[0]?.value).toBe('103')
    expect(view('7D').posts).toHaveLength(5)
    expect(view('KPI window', 'Organic', 'Video').posts).toHaveLength(8)
    expect(view('KPI window', 'Organic', 'Video').kpis[0]?.value).toBe('125')
    expect(view('KPI window', 'Paid').kpis[0]?.value).toBe('1,799')
    expect(view('KPI window', 'Organic', 'All formats', 'Bird heels').posts).toHaveLength(1)
    expect(view('All time', 'Paid').views.every((row) => row.paid > 0)).toBe(true)
    expect(view('All time', 'Paid').views).toHaveLength(10)
  })

  it('builds every preset without throwing', () => {
    for (const rangeKey of RANGE_KEYS) {
      for (const kind of ['Organic', 'Paid', 'All'] as const) view(rangeKey, kind)
    }
  })
})

describe('paid reference math', () => {
  it('divides the September lifetime totals and labels them as computed', () => {
    const costs = derivedPaid(data.paid.sep2025)
    expect(costs.perFollower.toFixed(2)).toBe('43.19')
    expect(costs.per1k.toFixed(2)).toBe('2.81')
    expect(costs.perClick.toFixed(2)).toBe('0.49')
    expect(costs.perProfileVisit.toFixed(2)).toBe('1.19')
  })
})
