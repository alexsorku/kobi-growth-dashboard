import type { DashboardData } from '../types.ts'

function fail(path: string): never {
  throw new Error(`dashboard-data.json: ${path}`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function rec(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) fail(`${path} must be an object`)
  return value
}

function arr(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(`${path} must be an array`)
  return value
}

function str(value: unknown, path: string): string {
  if (typeof value !== 'string') fail(`${path} must be a string`)
  return value
}

function num(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${path} must be a number`)
  return value
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') fail(`${path} must be a boolean`)
  return value
}

export function validate(input: unknown): DashboardData {
  const root = rec(input, 'root')
  if (root.schemaVersion !== 1) fail('schemaVersion must be 1')
  const meta = rec(root.meta, 'meta')
  const sources = rec(root.sources, 'sources')
  const targets = rec(root.targets, 'targets')
  const posts = arr(root.posts, 'posts')
  if (posts.length === 0) fail('posts is empty')
  const seconds = arr(meta.retentionSeconds, 'meta.retentionSeconds').map((value, index) => num(value, `meta.retentionSeconds[${index}]`))
  if (!seconds.includes(3)) fail('meta.retentionSeconds must include 3')
  const ageBands = arr(meta.ageBands, 'meta.ageBands').map((value, index) => str(value, `meta.ageBands[${index}]`))
  posts.forEach((item, index) => {
    const post = rec(item, `posts[${index}]`)
    str(post.id, `posts[${index}].id`)
    str(post.date, `posts[${index}].date`)
    str(post.code, `posts[${index}].code`)
    num(post.views, `posts[${index}].views`)
    bool(post.paid, `posts[${index}].paid`)
    if (post.ret !== null) {
      const ret = arr(post.ret, `posts[${index}].ret`)
      if (ret.length !== seconds.length) fail(`posts[${index}].ret must have ${seconds.length} points or be null`)
    }
  })
  const audience = rec(root.audience, 'audience')
  for (const [id, value] of Object.entries(audience)) {
    const row = rec(value, `audience.${id}`)
    const age = arr(row.age, `audience.${id}.age`)
    if (age.length !== ageBands.length) fail(`audience.${id}.age must have ${ageBands.length} bands`)
  }
  const snapshots = rec(root.snapshots, 'snapshots')
  for (const key of ['tiktokFollowers', 'linkedinFollowers', 'linkedinPosts', 'inquiries']) {
    arr(snapshots[key], `snapshots.${key}`).forEach((item, index) => {
      const snap = rec(item, `snapshots.${key}[${index}]`)
      str(snap.date, `snapshots.${key}[${index}].date`)
      num(snap.v, `snapshots.${key}[${index}].v`)
      str(snap.note, `snapshots.${key}[${index}].note`)
    })
  }
  const search = rec(root.searchConsole, 'searchConsole')
  const clicks = arr(search.clicks, 'searchConsole.clicks')
  const impressions = arr(search.impressions, 'searchConsole.impressions')
  if (clicks.length !== impressions.length) fail('searchConsole clicks and impressions must be the same length')
  if (clicks.length === 0) fail('searchConsole daily series is empty')
  const linkedin = rec(root.linkedin, 'linkedin')
  arr(linkedin.windowPosts, 'linkedin.windowPosts')
  rec(linkedin.account, 'linkedin.account')
  const paid = rec(root.paid, 'paid')
  rec(paid.sep2025, 'paid.sep2025')
  arr(paid.facts, 'paid.facts')
  const benchmark = rec(root.benchmark, 'benchmark')
  arr(benchmark.accounts, 'benchmark.accounts')
  const tests = rec(root.tests, 'tests')
  arr(tests.items, 'tests.items')
  rec(tests.baseline, 'tests.baseline')
  arr(root.weekly, 'weekly')
  arr(root.links, 'links')
  for (const key of ['tiktokMedianViews', 'tiktokFollowers', 'linkedinPosts', 'linkedinFollowers', 'inquiries']) {
    rec(targets[key], `targets.${key}`)
  }
  for (const key of ['dataThrough', 'posts', 'audience', 'baselines', 'gscDaily', 'gscFixed', 'paid', 'benchmark', 'tests', 'weekly', 'pacing']) {
    str(sources[key], `sources.${key}`)
  }
  str(meta.asOf, 'meta.asOf')
  str(meta.winStart, 'meta.winStart')
  str(meta.winEnd, 'meta.winEnd')
  str(search.start, 'searchConsole.start')
  return input as DashboardData
}
