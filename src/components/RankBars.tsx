import type { RankRow } from '../lib/view.ts'

export function RankBars({ rows, color, scale = 'linear', marker }: { rows: RankRow[]; color: string; scale?: 'linear' | 'log'; marker?: number }) {
  if (rows.length === 0) return <p className="empty">No figures for this cut.</p>
  const max = marker !== undefined ? 100 : Math.max(...rows.map((row) => row.value), 0.0001)
  return (
    <div className="ranks">
      {rows.map((row) => {
        const width = scale === 'log' ? `${(Math.log10(Math.max(row.value, 1)) / Math.log10(Math.max(max, 1))) * 100}%` : `${(row.value / max) * 100}%`
        return (
          <div className={row.highlight ? 'rank hi' : 'rank'} key={row.label} title={row.title ?? row.label}>
            <span className="rank-label">{row.label}</span>
            <span className={marker === undefined ? 'rank-track' : 'rank-track ref-track'}>
              <span style={{ width, background: row.highlight ? 'var(--accent)' : color }} />
              {marker !== undefined ? <i className="ref" style={{ left: `${marker}%` }} /> : null}
            </span>
            <span className="rank-val">{row.display}</span>
          </div>
        )
      })}
    </div>
  )
}
