# Doinondin Khoroch

<p align="center">
  <img src="public/icons/icon-192.png" alt="Doinondin Khoroch logo" width="96" height="96" />
</p>

**Doinondin Khoroch** is an offline-first daily expense tracker built for **Bangladeshi Taka (BDT / `৳`)**, engineered for Android smartphones, tablets, and the web. Track everyday spending, monitor monthly budgets, browse expenses by calendar, and export backups—completely offline and privately on your own device.

---

## Features

- **Monthly Overview & Budget Tracking** — View total monthly spend, remaining BDT budget, utilization bar, daily averages, highest-spend day, and top category at a glance.
- **Interactive Expense Calendar** — Navigate month-by-month, inspect daily spending totals, and log or edit entries for any date.
- **Searchable Expense Ledger** — Record items with category, quantity, unit price (exact paisa arithmetic), date, and notes; search, filter, and sort effortlessly.
- **Spending Reports & Trends** — Analyze category breakdowns, daily cumulative spending curves, and 6-month spending trends.
- **Midnight Mint & Daylight Mint Themes** — Adaptive dark and light themes with locally bundled Space Grotesk typography for crisp readability offline.
- **100% Offline & Private** — No accounts, no servers, and no tracking. All records are stored locally on your device using IndexedDB.
- **CSV Export & JSON Backup/Restore** — Export monthly or all-time spreadsheets (UTF-8 BOM for Excel) and download or restore validated full JSON backups before switching devices or uninstalling.

> **Important Local Storage Note:** Closing the app, restarting your phone, or updating the app preserves your data—however, **uninstalling the app or clearing app storage permanently deletes local data**. Download a JSON backup from **Settings** before uninstalling or changing devices.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Storage:** IndexedDB (`DoinondinKhorochDB`) with atomic transactions
- **Mobile / Android:** Capacitor 7 (`com.doinondinkhoroch.app`)

---

## Getting Started (Web)

### Prerequisites
- **Node.js 22 LTS** (recommended, `>= 20.19`)

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Build, Typecheck & Test
```bash
npm run lint
npm test
npm run build
```

---

## Building for Android & Google Play Store

The Capacitor Android project is pre-configured in `/android` (`targetSdkVersion = 35`, `minSdkVersion = 24`, adaptive launcher icons, splash screen, and release signing support).

```bash
npm run android:sync
npm run android:open
```

For step-by-step instructions on running on a physical Android phone, generating a debug `.apk`, creating a keystore, and building a signed `.aab` for Google Play, see **[ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md](./ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md)**.

---

## Project Structure

```text
├── src/
│   ├── components/     # Overview, Calendar, Expenses, Reports, Settings, Modals & Navigation
│   ├── db/             # Offline IndexedDB repository (DoinondinKhorochDB)
│   ├── services/       # Native Android Capacitor bridge (status bar, back button, splash)
│   ├── types/          # TypeScript models for expenses, budgets, settings & backups
│   └── utils/          # Pure BDT finance logic, CSV/JSON serialization & unit tests
├── public/             # Web manifest, icons, and logo assets
├── android/            # Native Android Capacitor project
└── ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md
```
