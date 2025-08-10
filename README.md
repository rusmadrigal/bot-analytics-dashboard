# Bot Analytics Dashboard

Interactive dashboard created by Rus Madrigal to visualize **daily bot visits** (Googlebot, Bingbot, GPTBot, AhrefsBot, etc.) parsed from server **access logs**. Built with **Next.js + @nivo/line** and styled with Tailwind.

![Preview](./public/og.png)

<p align="left">
  <a href="https://vercel.com/new/clone?repository-url=https://github.com/rusmadrigal/bot-analytics-dashboard"><img alt="Deploy with Vercel" src="https://vercel.com/button" /></a>
</p>

## Features
- Modern, dark UI with neon accents.
- Interactive **line chart** (Nivo): per-bot toggles, stacked area view, time slider + one-shot play.
- **Custom slice tooltip** (sorted desc, totals) and focus mode.
- Reads from a simple JSON: `/public/data/bot_daily.json`.

## Tech Stack
- Next.js (App Router), React (JS)
- @nivo/line for charts
- Tailwind CSS, framer-motion

## Data format
Place your file at `public/data/bot_daily.json`. Example:
```json
[
  { "date": "2025-08-01", "bot_name": "Googlebot", "visits": 18 },
  { "date": "2025-08-01", "bot_name": "Bingbot",   "visits": 7  },
  { "date": "2025-08-02", "bot_name": "Googlebot", "visits": 22 }
]
