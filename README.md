# GhostGrid

GhostGrid is a live, automated news watch with a dark cyberpunk look. Every topic stays on the grid.

Live site: https://laytonbell13.github.io · Archive: https://laytonbell13.github.io/archive.html

GhostGrid is an automated news summary, not an official alert service. For emergencies, follow official alerts and local authorities.

## How it works

- GhostGrid's scheduled agents write reports into the GhostGrid app's database. The **Earth** agent copies each new report into `data/` here every hour.
- On every push, GitHub Actions (`.github/workflows/pages.yml`) runs `scripts/build-feed.mjs`, which builds `data/feed.json` (the last 7 days, read by the live page) and `data/archive/` (every report ever saved, by US Central day), then publishes the site.
- Report files are never deleted: this repository is GhostGrid's long-term archive.

## Data files (same format as the app database)

| File | Comes from |
| --- | --- |
| `data/reports/<doc_id>.json` | `reports/<doc_id>`, one file per report, never edited after it is written |
| `data/trackers.json` | `trackers/main` |
| `data/brief.json` | `brief/latest` |
| `data/alarm.json` | `health/alarm` |
| `data/audit.json` | `audits/latest` |

`data/feed.json` and `data/archive/` are generated; never edit them by hand. Private collections (`agentlog`, `locations`, `local`, `scouting`) are never copied here.
