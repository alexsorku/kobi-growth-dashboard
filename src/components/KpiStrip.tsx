import type { PlatformName } from '../types.ts'
import type { KpiModel, ViewModel } from '../lib/view.ts'
import { SourceTip } from './SourceTip.tsx'

function dimmed(filter: PlatformName, tile: PlatformName | 'both'): boolean {
  if (filter === 'All platforms' || tile === 'both') return false
  return filter !== tile
}

function Tile({ kpi, dim }: { kpi: KpiModel; dim: boolean }) {
  const tone = kpi.paceOk === null ? 'neutral' : kpi.paceOk ? 'good' : 'warn'
  return (
    <article className={dim ? `tile tone-${tone} dim` : `tile tone-${tone}`} title={dim ? 'Outside the platform filter. The reading is still shown.' : undefined}>
      <div className="tile-top">
        <h3>{kpi.label}</h3>
        <SourceTip text={kpi.detail} />
      </div>
      <div className="tile-mid">
        <div className="tile-value">{kpi.value}</div>
        <div className="tile-pct">{kpi.pctLabel ? `${kpi.pctLabel} of ${kpi.targetLabel}` : kpi.targetLabel}</div>
      </div>
      {kpi.bar === null ? <div className="tile-bar empty-bar" /> : (
        <div className="tile-bar" aria-hidden="true">
          <span style={{ width: `${kpi.bar}%` }} />
        </div>
      )}
      <div className={`pill pill-${tone}`}>{kpi.paceWord}</div>
      <p className="tile-sub">{kpi.paceDetail}</p>
      <p className="tile-src" title={kpi.source}>{kpi.source}</p>
    </article>
  )
}

export function KpiStrip({ view, platform }: { view: ViewModel; platform: PlatformName }) {
  return (
    <section className="kpis" aria-label="KPI targets">
      {view.kpis.map((kpi) => (
        <Tile key={kpi.id} kpi={kpi} dim={dimmed(platform, kpi.platform)} />
      ))}
      <article className="tile tone-neutral">
        <div className="tile-top">
          <h3>Long term · {view.longTerm.byLabel}</h3>
          <SourceTip text={view.longTerm.detail} />
        </div>
        <div className="long-grid">
          <div>
            <div className="tile-value sm">{view.longTerm.tiktok.current}</div>
            <div className="tile-pct">TikTok / {view.longTerm.tiktok.target}</div>
            <div className="pill pill-neutral">{view.longTerm.tiktok.pct}</div>
          </div>
          <div>
            <div className="tile-value sm">{view.longTerm.linkedin.current}</div>
            <div className="tile-pct">LinkedIn / {view.longTerm.linkedin.target}</div>
            <div className="pill pill-neutral">{view.longTerm.linkedin.pct}</div>
          </div>
        </div>
        <p className="tile-src" title={`${view.longTerm.tiktok.source} ${view.longTerm.linkedin.source}`}>
          5,000 TikTok and 1,500 LinkedIn. No monthly pace line is defined for March.
        </p>
      </article>
    </section>
  )
}

export function QualityStrip({ view, platform }: { view: ViewModel; platform: PlatformName }) {
  const stats = platform === 'All platforms' ? view.quality.filter((item) => item.platform !== 'LinkedIn') : view.quality.filter((item) => item.platform === platform)
  if (stats.length === 0) return null
  return (
    <section className="quality" aria-label="Quality metrics">
      {stats.map((stat) => (
        <div className="q-item" key={stat.id} title={stat.detail}>
          <span>{stat.label}</span>
          <strong>{stat.value}</strong>
        </div>
      ))}
    </section>
  )
}
