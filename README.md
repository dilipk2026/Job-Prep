<div align="center">

<img src="assets/readme-hero.svg" alt="Unified Exam Study Tracker — 3D Animated Banner" width="100%" />

<h1>Unified Exam Study Tracker</h1>
<p><strong>SSC CGL &bull; Banking &bull; Railways</strong> — Personal Study Command Center with Real-Time Google Sheets Sync, Per-Task Alarm Reminders, Focus Timer, Analytics &amp; 4 Color Themes.</p>

<p>
  <a href="readme-gui.html"><strong>Open Interactive 3D Animated GUI README &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="index.html"><strong>Launch Study Tracker &rarr;</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-6366f1?style=for-the-badge" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/Sync-Google%20Sheets%20v2-10b981?style=for-the-badge" alt="Google Sheets Sync v2" />
  <img src="https://img.shields.io/badge/Themes-4%20Palettes-f59e0b?style=for-the-badge" alt="4 Themes" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-38bdf8?style=for-the-badge" alt="Zero Dependencies" />
</p>

</div>

---

## Interactive 3D GUI Documentation

Want a full interactive **3D animated visual walkthrough** with floating isometric cards, mouse-tracking tilt effects, a 3D spinning weekly timetable deck, live animated sync diagram, and a theme switcher?

> Open **[`readme-gui.html`](readme-gui.html)** directly in any browser!

---

## Project Files

| File | Purpose |
| :--- | :--- |
| [`index.html`](index.html) | Main single-page study tracker application |
| [`styles.css`](styles.css) | Responsive Grid/Flexbox UI with 4 switchable themes (`Midnight`, `Daylight`, `Ocean`, `Warm Focus`) |
| [`app.js`](app.js) | Schedule engine, To-Do reminders, timer, Web Audio alarm synthesizer, analytics & hidden `SHEET_CONFIG` real-time sync |
| [`Code.gs`](Code.gs) | Google Apps Script v4 backend (`StudyLog` + `MockScores` + `CurrentAffairs` + `Dashboard` tabs) |
| [`features.js`](features.js) | v3 modules: Mock Tracker SVG chart, D-Day Countdowns, Quick Links, 1–3–7–21 SRS Queue, Weak-Area Heatmap & PWA |
| [`current-affairs.js`](current-affairs.js) | v4 Daily Life Current Affairs tracker with search, flashcard quiz, weekly digest & real-time Sheet sync |
| [`manifest.json`](manifest.json) / [`sw.js`](sw.js) | Standalone PWA install manifest & offline service worker |
| [`readme-gui.html`](readme-gui.html) | **Interactive 3D animated GUI documentation portal** |
| [`assets/readme-hero.svg`](assets/readme-hero.svg) | Pure SVG animated 3D-perspective hero banner for Markdown viewers |

---

## Real-Time Sync Architecture

```mermaid
flowchart LR
  UI["Study Tracker App\n(index.html + app.js)"] -->|"1.5s debounce\nPOST (no-cors)"| GAS["Google Apps Script v2\n(Code.gs)"]
  UI <-->|"Auto-persist &\nOffline Retry Queue"| LS[("localStorage\nTasks • Notes • Focus")]
  GAS -->|"Upsert Row\nby Date"| LOG[("StudyLog Tab\n11 Columns")]
  GAS -->|"Auto Formulas"| DASH[("Dashboard Tab\nLive Metrics")]
  GAS -->|"GET ping / get\n(CORS + JSONP)"| UI
```

---

## Core Features

| Module | Highlights |
| :--- | :--- |
| **Unified Timetable** | Auto-detects current day (with dropdown preview & **Today** jump). **Mon–Sat (2h daily)** rotating core subjects + alternating English Vocab / Science one-liners. **Sunday (6h power)** with auto-rotating weekly mock (**SSC CGL → Banking → Railways**). |
| **Smart To-Do & Reminders** | Auto-populates daily schedule tasks, custom tasks with optional timer minutes & **reminder alarm time** (`HH:MM`), `All / Pending / Completed / With Alarm` filters, and per-task **🔔** reminder editor modal. |
| **Block Countdown Timer** | SVG circular progress ring, timestamp-accurate countdown, presets (`10m / 25m / 45m / 60m`), `-5m / +5m` adjustment, `Space` Start/Pause shortcut, focus minute logging, and optional auto-check on finish. |
| **Alarm & Notification Engine** | Browser Push Notifications, Daily Scheduled Alarm, Per-Task Reminder Alerts, **5-minute Snooze**, **Start Task Timer Now** inside the modal, and 3 Web Audio API tones (`Gentle Chime`, `Classic Beep`, `Double Bell`) with volume control. |
| **Hidden Real-Time Sheet Sync** | Web App `/exec` URL lives inside `SHEET_CONFIG` in [`app.js`](app.js) — **zero URL box displayed on the website**. Supports Auto-Sync, Offline Queue, Two-Way `Pull Sheet`, `Sync Week`, `Test Link`, and `Open Sheet ↗`. |
| **4 Color Themes** | Switch instantly between **Midnight**, **Daylight**, **Ocean**, and **Warm Focus** (persisted in `localStorage`). |
| **Analytics & Backups** | Clickable 7-day completion bar chart, consecutive-day study streak, per-day **Quick Study & Mistake Notes**, plus one-click **Export CSV** & **Export JSON**. |

---

<details>
<summary><strong>Step-by-Step Google Sheets Setup (v2 — Click to Expand)</strong></summary>

1. Create a new Google Sheet (or open your existing tracker sheet).
2. Go to **Extensions → Apps Script**.
3. Replace everything in `Code.gs` with the exact contents of [`Code.gs`](Code.gs) and save (`Ctrl + S`).
4. Deploy:
   - *New:* **Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone → Deploy**.
   - *Update existing:* **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
5. Copy the generated Web App `/exec` URL.
6. Open [`app.js`](app.js) lines **9–12** and paste your links inside `SHEET_CONFIG`:
   ```javascript
   const SHEET_CONFIG = {
     scriptUrl: "https://script.google.com/macros/s/YOUR_ID/exec",
     sheetUrl:  "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit",
   };
   ```
7. Save and refresh [`index.html`](index.html) — the URL stays hidden from the page UI, **Open Sheet ↗** activates automatically, and real-time auto-sync runs in the background.

</details>

<details>
<summary><strong>Keyboard Shortcuts &amp; Tips (Click to Expand)</strong></summary>

- **`Space`** — Start / Pause the Block Countdown Timer (when not typing in a field).
- **`Esc`** — Dismiss active Alarm, Task Reminder, or Setup Guide modals.
- **Desktop Notifications** — Work best over `http://localhost` (e.g., VS Code Live Server or `python -m http.server`) or `https://`; the on-screen modal and Web Audio alarms work everywhere including `file://`.

</details>
