# Portal Tracker

Tracks every 2027 college football transfer for Power 4 and Group of 6 programs. It's a static Astro + Tailwind site on Cloudflare Pages, with data from the [CollegeFootballData.com](https://collegefootballdata.com) API that GitHub Actions refreshes automatically.

## How it works

| Piece | Where |
|---|---|
| Conferences, teams, portal dates, coaching changes, API cap | `config/portal.config.mjs` (one-line edits) |
| Data (committed to the repo) | `data/transfers.json`, `data/changelog.json`, `data/meta.json`, `data/usage.json` |
| API fetcher (call cap, retries, keeps last good data) | `scripts/fetch.mjs` + `lib/ingest.mjs` |
| Sample data generator (fictional players) | `scripts/seed.mjs` |
| Auto-update (every 2h in the portal period, daily otherwise) | `.github/workflows/update-data.yml` |
| Deploy on every push | `.github/workflows/deploy.yml` |

The updater runs on a 2-hour cron. `scripts/fetch.mjs` decides whether to spend an API call. Inside `PORTAL.activeStart`–`activeEnd` it calls every run; outside that period it calls once a day. It never goes past `API.monthlyCap` (800, below the free tier's 1,000). If a fetch fails, the script logs the error to `data/meta.json`, leaves the data untouched, and exits cleanly so the live site keeps working.

Until the API returns 2027 portal data, the site shows labeled **sample** data. The first successful real fetch replaces it and removes the banner automatically.

## Common changes

- **Realignment:** move a team name between `teams` arrays in `CONFERENCES`.
- **Portal dates:** edit `PORTAL.windowOpen` / `windowClose` (and `activeStart` / `activeEnd` for update frequency).
- **Coaching change:** add or remove a line in `COACHING_CHANGES`.
- **Force a data refresh now:** Actions → "Update transfer data" → Run workflow → check *force*.

## Local development

```sh
npm ci
npm run dev        # http://localhost:4321
npm test           # unit tests for the data pipeline
CFBD_API_KEY=... FORCE=1 npm run fetch-data
```

## Secrets and variables (GitHub → Settings → Secrets and variables → Actions)

- Secrets: `CFBD_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- Variables: `CF_PAGES_PROJECT` (Pages project name), `SITE_URL` (e.g. `https://portal-tracker.pages.dev`)

Data: CollegeFootballData.com. Not affiliated with the NCAA, any conference, or any school; team badges are generic, not official marks.
