# Meridian — Web Traffic Analytics

An interactive web traffic analytics dashboard and report builder for analyzing `web_sessions.csv` and `page_views.csv` datasets, mapping visitor journeys, comparing mobile vs. desktop behavior, and exporting Google Docs–ready reports.

## Features

- **Monthly Key Metrics**: Computes unique users, total sessions, page views, average engagement time, engagement rate, and bounce rate, with explicit date range labels on every figure.
- **Top Pages & Traffic Sources**: Ranks the top 5 pages (views, share, average time on page, exit rate) and top 3 traffic sources (sessions, share, engagement rate, bounce rate, average engagement time) with expandable full tables and PNG chart exports.
- **Visitor Journey & Drop-Off Analysis**: Maps sequential funnel progression (`Home → Product Page → Cart → Checkout → Order Confirmed`), identifies the steepest drop-off step with exact session counts and Mobile vs. Desktop drop-off rates, shows immediate exit destinations, and supports customizing step URL prefixes for uploaded CSVs.
- **Mobile vs. Desktop Comparison**: Side-by-side comparison of traffic share, engagement time, engagement/bounce rates, cart-to-checkout progression, conversion rates, and step-by-step funnel retention.
- **Data-Backed Recommendations**: Generates 3 prioritized engagement recommendations tied directly to observed figures and the active reporting period, with inline editing support.
- **CSV Import & Sample Datasets**: Includes two deterministic one-month sample datasets (Google Merchandise Store and Northwind Outdoor Gear), CSV download for both `web_sessions.csv` and `page_views.csv`, and drag-and-drop CSV upload with automatic column mapping.
- **Google Docs Export & Pre-Submission Audit**: Verifies that every number includes a date range, the drop-off point is supported by figures, and each recommendation cites observed data. Copies rich formatted HTML tables directly to the clipboard for pasting into Google Docs, and supports HTML, Markdown, PNG chart, and Print/PDF exports.

## Supported CSV Schemas

The CSV importer automatically maps common column names from course files, GA4 exports, and Kaggle datasets.

### `web_sessions.csv`
| Column | Description |
| :--- | :--- |
| `session_id` | Unique session identifier |
| `user_id` | Unique visitor identifier |
| `date` / `session_start` | Session date (`YYYY-MM-DD`) or ISO timestamp |
| `device_category` | `Mobile`, `Desktop`, or `Tablet` |
| `traffic_source` | Acquisition channel (e.g., `Organic Search`, `Direct`, `Paid Social`) |
| `engagement_time_sec` | Total session engagement duration in seconds |
| `engaged_session` / `bounced` | Boolean flags indicating engagement or bounce |
| `converted` | Boolean flag indicating completed purchase/conversion |
| `landing_page` / `exit_page` | First and last page paths in the session |

### `page_views.csv`
| Column | Description |
| :--- | :--- |
| `event_id` | Unique page view identifier |
| `session_id` | Session identifier linking to `web_sessions.csv` |
| `user_id` | Visitor identifier |
| `timestamp` / `date` | Page view timestamp or date |
| `page_path` | URL path (e.g., `/`, `/products/cloud-hoodie`, `/cart`, `/checkout`) |
| `page_title` | Human-readable page title |
| `step_order` | Sequential step number within the session |
| `time_on_page_sec` | Time spent on the page in seconds |
| `device_category` | `Mobile`, `Desktop`, or `Tablet` |

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Build & Type Check

```bash
npm run lint
npm run build
```

## Exporting to Google Docs

1. Open the **Google Docs Report** tab and verify all items in the **Before You Submit Check** panel.
2. Click **Copy for Google Docs** and paste (`Ctrl+V` / `Cmd+V`) directly into a blank Google Doc.
3. Optional: Use the **Export PNG** buttons on any chart to save high-resolution chart images and insert them into your document.
4. In Google Docs, click **Share** and set general access to **Anyone with the link → Viewer**.
