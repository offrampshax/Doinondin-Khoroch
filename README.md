<div align="center">
  <img src="public/icons/icon-192.png" alt="Doinondin Khoroch logo" width="96" height="96" />
  <h1>Doinondin Khoroch</h1>
  <p>
    <strong>Offline-first daily expense tracker built for Bangladeshi Taka (BDT / ৳)</strong><br />
    Engineered for Android smartphones, tablets, and the web — 100% private with zero accounts or cloud lock-in.
  </p>

  <p>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Capacitor_7-119EFF?style=for-the-badge&logo=capacitor&logoColor=white" alt="Capacitor 7" />
    <img src="https://img.shields.io/badge/Offline--First-IndexedDB-1E6B40?style=for-the-badge" alt="Offline-First IndexedDB" />
    <img src="https://img.shields.io/badge/License-MIT-B8F28B?style=for-the-badge&labelColor=101312" alt="MIT License" />
  </p>
</div>

---

## Screenshots

### Monthly Overview & Financial Reports (Desktop / Tablet)
| Monthly Overview | Spending Reports |
| :---: | :---: |
| <img src="docs/screenshots/desktop-overview.png" alt="Doinondin Khoroch Monthly Overview" /> | <img src="docs/screenshots/desktop-reports.png" alt="Doinondin Khoroch Monthly Reports" /> |

### Mobile Experience (Android / Responsive Web)
<p align="center">
  <img src="docs/screenshots/mobile-overview.png" alt="Doinondin Khoroch Mobile Overview" width="320" />
</p>

---

## Key Features

- **Monthly Overview & Budget Tracking** — Track total monthly spend in BDT (`৳`), remaining budget, utilization progress, daily average, highest-spend day, and top spending category at a glance.
- **Interactive Expense Calendar** — Browse your month day by day to inspect daily spending totals and log or edit entries directly on any date.
- **Searchable Expense Ledger** — Log items with category, quantity, unit price (exact integer paisa arithmetic to prevent rounding drift), date, and notes. Filter by month or category and sort by date, amount, or name.
- **Visual Spending Analytics** — Explore daily bar charts, category distribution donut charts, ranked category breakdowns, and 6-month trend comparisons.
- **Midnight Mint & Daylight Mint Themes** — High-contrast dark and light themes with locally bundled Space Grotesk typography for crisp offline legibility.
- **100% Offline & Private** — Works completely without internet access, sign-up, or external servers. All data stays strictly on your device in IndexedDB (`DoinondinKhorochDB`).
- **CSV Export & JSON Backup/Restore** — Export monthly or all-time spreadsheets (UTF-8 BOM formatted for Excel) and download or restore validated full JSON backups before switching devices.

> [!IMPORTANT]
> **Local Storage Notice:** Closing the app, restarting your phone, or installing an app update preserves your data. However, **uninstalling the app or clearing app storage permanently deletes all locally stored expenses**. Use **Download Full JSON Backup** in Settings regularly and before changing devices.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI & Framework** | React 19, TypeScript, Vite, Tailwind CSS v4 |
| **Charts & Icons** | Recharts, Lucide React, `@fontsource/space-grotesk` |
| **Offline Database** | IndexedDB (`DoinondinKhorochDB`) with atomic transactions |
| **Android Runtime** | Capacitor 7 (`com.doinondinkhoroch.app`, Target SDK 35, Min SDK 24) |
| **Testing** | Node built-in test runner (`node:test`) with `tsx` |

---

## Getting Started

### Prerequisites
- **Node.js 22 LTS** (`node -v` >= 20.19)

### Run Locally (Web)
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Typecheck, Test & Production Build
```bash
npm run lint
npm test
npm run build
```

---

## Building for Android & Google Play Store

The native Android Capacitor project is pre-configured inside `/android` with adaptive launcher icons, splash screen, status bar theming, hardware back-button support, and release signing support.

```bash
npm run android:sync
npm run android:open
```

For complete Windows setup, physical phone testing, debug `.apk` builds, keystore creation, and signed `.aab` Play Store release instructions, see **[ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md](./ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md)**.

---

## Project Structure

```text
├── src/
│   ├── components/     # Overview, Calendar, Expenses, Reports, Settings, Modals & Navigation
│   ├── db/             # Offline IndexedDB repository (DoinondinKhorochDB)
│   ├── services/       # Native Android Capacitor bridge (status bar, back button, splash)
│   ├── types/          # TypeScript models for expenses, budgets, settings & backups
│   └── utils/          # Pure BDT finance logic, CSV/JSON serialization & unit tests
├── public/             # Web app manifest, icons, and logo assets
├── docs/screenshots/   # README preview captures
├── android/            # Native Android Capacitor project
└── ANDROID_BUILD_AND_PLAY_STORE_GUIDE.md
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
