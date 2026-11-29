const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY = 86400000

export function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / DAY)
}

export function isoFromDay(n: number): string {
  return new Date(n * DAY).toISOString().slice(0, 10)
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-')
  const text = `${Number(d)} ${MON[Number(m) - 1]}`
  return y === '2026' ? text : `${text} ${y}`
}

export function formatRange(from: string, to: string): string {
  return `${formatDay(from)} to ${formatDay(to)}`
}

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

export function signed(n: number, digits: number, suffix = ''): string {
  const sign = n > 0 ? '+' : n < 0 ? '-' : ''
  return sign + Math.abs(n).toFixed(digits) + suffix
}

export function formatPctOf(current: number, target: number): string {
  return ((current / target) * 100).toFixed(1) + '%'
}

export function formatShare(n: number): string {
  return (Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(2)) + '%'
}

export function formatMaybe(n: number | null, digits: number, suffix = ''): string {
  return n === null ? 'no data yet' : n.toFixed(digits) + suffix
}

export function clamp(n: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, n))
}

export function parseCount(value: string): number {
  const n = Number(value.replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function money(n: number): string {
  return '$' + n.toFixed(2)
}
