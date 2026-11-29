# Kobi Levi Design — Growth data dashboard

A static social and growth dashboard for the handmade art-shoe brand. One screen shows the 16 Dec 2026 KPI window: target, current reading, percent of target, pacing, and the source of every number. Charts sit in a grid. Posts, the weekly report, benchmarks, search, LinkedIn, paid, and tests open in panels instead of a long page.

The default cut is the KPI window (17 Nov–16 Dec 2026, readings through the data-through date) and organic posts only. Paid posts stay on the views chart in a separate color. F1 (20 Nov 2026 boost) and the nine Sep 2025 Heels ads are flagged everywhere they appear.

Numbers are not estimated. A null in the data file is shown as “no data”, not as zero.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

```bash
npm test
npm run lint
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`. There is no backend, no login, and no call to an external data API. The page loads `data/dashboard-data.json` from the same host.

## Deploy it, and get a shareable URL

1. Run `npm run build`.
2. Upload the `dist/` folder to any static host. Netlify Drop, Cloudflare Pages, S3, or GitHub Pages all work. The app is one page, so the host does not need a single-page-app redirect.
3. The host URL is the shareable link. Theme choice is stored in the browser.

The site has no authentication. Anyone with the URL can read the figures. Use an unlisted project or a private bucket if this should not be public.

Paths are relative (`base: './'`), so the folder can also be served from a subpath.

To keep a replaced data file from sitting in a CDN cache, serve `data/dashboard-data.json` with `Cache-Control: no-cache`. `public/_headers` does this for Netlify and Cloudflare Pages. The app also requests the file with `cache: 'no-store'`.

## Daily data refresh

Replace **one file**, then redeploy:

`public/data/dashboard-data.json`

Do not edit the React code for a routine refresh. The dashboard does not bake the figures into the JavaScript bundle. After a deploy, the browser loads that JSON at startup.

Two ways to ship the new file:

- Replace `public/data/dashboard-data.json`, run `npm run build`, and upload `dist/` again.
- On a host that is already deployed, replace only `data/dashboard-data.json` inside the published folder (the built copy of this file) and reload. No rebuild is required.

Keep `schemaVersion` at `1`. The full contract is [`public/data/dashboard-data.schema.json`](public/data/dashboard-data.schema.json). `meta.conventions` inside the JSON restates the rules a job needs if it never opens this README. `meta.legacyKeys` maps each JSON path back to the old TypeScript constant name (`POSTS`, `AUD`, `TT_FOLLOWERS`, and the rest).

### What a daily job should do

- Update the arrays and snapshots that were re-read that morning. Leave a field null when the source did not show a figure.
- Put the source and read date on every new snapshot, in `note`. Update `sources` and `meta.dataThrough` / `meta.dataThroughLabel` / `meta.asOf` to the new read.
- Append a post to `posts` instead of rewriting history. Set `paid: true` for a boost or an ad so it stays out of organic KPIs and stays orange on the chart. Codes that start with `AD` are labeled “Paid ad”; any other paid code (F1) is “Paid boost”.
- `ret` is the percent still watching at `meta.retentionSeconds` (currently 0, 1, 2, 3 and 5). Use null when Studio shows no curve. The 3-second hold is the point aligned with `3`.
- `audience` is keyed by TikTok post id. `age` follows `meta.ageBands`. Omit `female` and `male` when Studio gave no percentage.
- `searchConsole.clicks` and `searchConsole.impressions` are parallel daily integers starting on `searchConsole.start`. They must be the same length. Fixed query, page, country, and device tables are strings, as exported, and are not cut by the date filter.
- `weekly` is the Sunday report. A weekday refresh can leave it unchanged. New weeks are additional objects with the same keys. The text is shown as written.
- Do not invent a pace, a median, or a benchmark. Targets live under `targets` and are part of the file, so a target change is also a data change.

### Schema summary

| Path | What it holds |
| --- | --- |
| `meta` | Data-through date, KPI window (`winStart` 2026-11-17, `winEnd` 2026-12-16), long-term date, retention seconds, age-band labels, conventions |
| `sources` | Source and read-date text for each collection |
| `targets` | Baseline, 16 Dec target, optional long-term target, and whether pace shows a per-day need |
| `posts` | TikTok posts: views, likes, comments, shares, saves, avg watch, completion, follows, reach, profile views, retention, `paid`, optional `unreliable` |
| `audience` | Per-post age, gender, countries, traffic, new viewers, non-followers |
| `snapshots` | TikTok followers, LinkedIn followers, LinkedIn post count, inquiries. Each point is `{ date, v, note }` |
| `linkedin` | Window posts plus the account impression and profile-viewer snapshot |
| `searchConsole` | Daily clicks and impressions, plus fixed 28-day and 90-day tables |
| `paid` | Sep 2025 lifetime totals and the paid-facts rows |
| `benchmark` | Watchlist accounts. Null means the public page did not show the figure |
| `tests` | Planned tests and the process-opener baseline (median 3s hold, completion, follows) |
| `weekly` | Sunday narrative, KPI table, account, posts, site, recommendations |

Pacing, which the file does not precompute: a straight line from each target’s baseline on `winStart` to its target on `winEnd`. The tile is “On pace” when the current reading is on or above that line. Percent of target is current divided by target (125 / 600 = 20.8%). Unreliable posts stay in the view median and are excluded from the hook-rate average and the audience mix.

## Filters

Date range: 7D, 14D, 30D, 60D, This month, KPI window, All time. Every preset ends on the data-through date. The KPI window starts on 17 Nov 2026.

Platform, organic vs paid, format, and shoe narrow the post metrics. Account snapshots (followers, LinkedIn post count, inquiries) use the latest reading on or before the range end. The views chart keeps paid posts visible when the filter is organic, drawn in orange, so a boost cannot hide inside an organic bar. “Show all paid posts” jumps to All time and the Paid panel.

The theme toggle stores `light` or `dark` in `localStorage` under `kobi-dash-theme`. A link with `?theme=dark` or `?theme=light` sets the same choice.
