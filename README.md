# BuildSignal — Construction Intelligence

**Turning public building permits into commercial insight.**

BuildSignal is an interactive construction-intelligence dashboard built on **300 real building permits** from the City of Chicago and New York City open-data portals. It normalizes messy municipal records, scores every permit for potential relevance to building-system suppliers (HVAC, fire & life safety, electrical, controls, vertical transport, energy), and lets you explore, filter and bookmark opportunities.

**[Live demo](https://avishkar-gaikwad.netlify.app/projects/buildsignal/)**

> Portfolio demonstration project. Data is a point-in-time snapshot (permits issued 2–15 Oct 2026, extracted 17 Oct 2026), not a live feed. Opportunity scores indicate *potential relevance* only. They are not verified sales opportunities.

![Dashboard](docs/screenshots/dashboard-dark.png)

## Features

| Area | What it does |
| --- | --- |
| **Executive dashboard** | KPIs (records, reported job value, high-relevance count, companies, average score), activity by area, building-system demand, categories, daily activity, score distribution, top opportunities, a lat/long permit map and latest permits. A city filter (All / Chicago / New York) updates every chart. |
| **Construction explorer** | Full-text search (address, description, company, permit #), filters for category, location (city or community area/borough), date range and score tier, sortable columns, pagination and **CSV export** of the filtered view. Filters are remembered between visits. |
| **Project detail** | Slide-over panel with the full description, dates, status, reported cost, the score breakdown with the reason for each factor, potential commercial relevance by system family, companies on the record, and links to the official source record, dataset and map. |
| **Opportunity scoring** | A documented, deterministic JavaScript function (`src/lib/scoring.ts`) built from four factors: category, building-system keywords, project scale and recency. The full rules are shown in the app under *Data & Scoring*. |
| **Company directory** | 400+ businesses and institutions taken directly from the permit records (owners, contractors, architects, expediters), with their roles, permit counts, reported value and linked projects. |
| **Saved projects** | Bookmark any permit. Bookmarks are kept in `localStorage`. |
| **Theming & responsive layout** | Dark midnight theme with cyan/blue accents and a light theme (the choice is saved). The sidebar becomes a drawer on mobile, and the table becomes cards. |

## Screenshots

| | |
| --- | --- |
| ![Explorer](docs/screenshots/explorer.png) | ![Detail](docs/screenshots/detail.png) |
| ![Light theme](docs/screenshots/dashboard-light.png) | ![Companies](docs/screenshots/companies.png) |

## Data

| City | Dataset | Records |
| --- | --- | --- |
| Chicago | [Building Permits](https://data.cityofchicago.org/d/ydr8-5enu) | 170 |
| New York | [DOB NOW: Build – Approved Permits](https://data.cityofnewyork.us/d/rbx6-tga4) | 130 |

The two samples are not directly comparable. Chicago covers October 2-15 and only jobs with a reported cost above $50,000. New York covers one day, October 15, and leaves out demolition, fencing and scaffolding permits.

`scripts/build_dataset.py` converts the raw Socrata extracts into `src/data/permits.json`:

- maps 20+ source permit and work types to 12 consistent categories
- converts Chicago community-area numbers into names and tidies addresses
- removes duplicate NYC permit rows
- **privacy:** keeps business and institutional names only. Contacts that look like private individuals are dropped and counted as "withheld". No contact details are inferred, scraped or enriched.

The raw extracts (`data/raw/`) are git-ignored because they contain personal names.

## Opportunity score (0–100)

| Factor | Points | Rule |
| --- | --- | --- |
| Category relevance | 0–30 | Weight per category (New Construction 30 … Demolition 4) |
| Building-system signals | 0–35 | +7 for each system family found in the description |
| Project scale | 0–20 | +8 for commercial or multi-unit keywords, plus reported-cost tiers |
| Recency | 0–15 | Days before the newest record in the snapshot |

Tiers: **High ≥ 60**, Medium 35–59, Low < 35.

## Architecture

```
Socrata open-data APIs ──► data/raw/*.json ──► scripts/build_dataset.py ──► src/data/permits.json
                                                                                  │ (bundled, static)
                                                                                  ▼
          React 19 + TypeScript (Vite) ── lib/scoring.ts scores each record at load
             ├─ Dashboard (Recharts)   ├─ Explorer (search / filter / sort / CSV)
             ├─ Companies (derived)    ├─ Saved (localStorage)
             └─ Project drawer         └─ Data & Scoring (methodology)
```

- **No backend, no API keys.** The app is static files and runs on any static host.
- A small History API router gives every view clean, shareable URLs (`/method`, `/explorer?p=ID`), including an open project. Old `#/` links are redirected automatically.
- Styling uses Tailwind CSS v4 with CSS-variable design tokens for the dark and light themes.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Recharts · Lucide · Python (data prep)

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
```

Regenerating the dataset (optional) requires fresh raw extracts in `data/raw/`:

```bash
python3 scripts/build_dataset.py
```

## Deploy

The app is served at the domain root by default. To host it under a sub-path, build with `BASE_PATH`, e.g. `BASE_PATH=/projects/buildsignal/ npm run build`. Clean URLs need the host to serve `index.html` for unknown paths; the Netlify, Vercel and GitHub Pages configs below already do this.

- **Netlify:** import the repo. `netlify.toml` is included (build `npm run build`, publish `dist`).
- **Vercel:** import the repo. `vercel.json` is included.
- **GitHub Pages:** in repo *Settings → Pages*, set the source to **GitHub Actions**. `.github/workflows/pages.yml` then deploys when you run it from the *Actions* tab.

---

Built by [Avishkar Gaikwad](https://avishkar-gaikwad.netlify.app/) · Data © City of Chicago and City of New York, used under their open-data terms.
