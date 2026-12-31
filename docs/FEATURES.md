# Feature Reference (`v27`)

All metrics in Job-Prep come strictly from your saved `localStorage` records or verified official RSS feeds. No fabricated statistics, news, PYQ questions, or fake AI replies are included.

## Status Summary

| Feature | Status | Key Storage / Module |
| :--- | :---: | :--- |
| Customizable Dashboard (8 widgets) | Available | `dashboard-customizer.js`, `examTracker_dashboardLayout_v13` |
| Study Timetable & Custom Sessions | Available | `timetable.js`, `examTracker_customSlots_v7` |
| Study Planner + Monthly Calendar | Available | `study-planner.js`, `examTracker_savedPlan_v8` |
| Tasks, Habits, Top 3 & Reminders | Available | `tasks.js`, `examTracker_tasks_v1_*` |
| Focus Studio (Pomodoro, Zen, Audio) | Available | `focus-timer.js`, `examTracker_focus_v2_*` |
| Full-Screen Section-Timed Mock Engine | Available | `mock-engine.js`, `examTracker_mockSessions_v13` |
| Mock Tests Logger & Trend Charts | Available | `mock-tests.js`, `examTracker_mocks_v3` |
| PYQ Question Bank (Empty Start + CSV/JSON) | Available | `pyq-bank.js`, `examTracker_pyqBank_v13` |
| Wrong Answer Notebook (Auto-Capture) | Available | `wrong-notebook.js`, `examTracker_wrongNotebook_v13` |
| Speed Challenge (Math, Reasoning, Vocab) | Available | `speed-math.js`, `examTracker_speedMath_v9` / `speedBest_v13` |
| Current Affairs + Monthly Compilation | Available | `current-affairs.js`, `examTracker_currentAffairs_v4` |
| Flashcards (3D Flip + Voice + JSON I/O) | Available | `flashcards.js`, `examTracker_srs_v3` |
| Spaced Repetition Hub (1–3–7–21d) | Available | `revision.js`, `revision-intelligence.js` |
| Weak Areas & Error Log | Available | `weak-areas.js`, `error-log.js` |
| Analytics & Speed vs Accuracy | Available | `analytics.js`, `examTracker_mockEngineResults_v13` |
| Exam Intelligence (8 Exam Tracks) | Available | `exam-command-center.js`, `examTracker_examRecords_v13` |
| Knowledge Vault (Formulas, Vocab, Mnemonics) | Available | `study-vault.js`, `study-extras.js` |
| Rule-Based Mentor + Note Tools | Available | `study-mentor.js` |
| Optional Remote HTTPS AI Proxy | External Setup Required | `Code.gs` (`ai_assist`) + Settings endpoint |
| Google Sheets 6 AM IST RSS Automation | External Redeploy Required | `Code.gs` v7+ (live URL still `v5`) |
| Automated Live Screenshot Capture | Pending Browser Connection | `assets/screenshots/` |

## Usage Notes

- **PYQ Question Bank:** Starts empty. Add questions manually or download the **CSV Template** inside Practice Arena → PYQ Question Bank, then import your verified questions.
- **Full-Screen Mock Engine:** Pulls questions strictly from your PYQ Bank, Wrong Answer Notebook, or SRS flashcards. Auto-saves on every answer and supports **Save & Exit / Resume Saved**.
- **Exam Readiness Score:** Rule-based weighted average (`Mock 30%`, `Coverage 20%`, `Revision 20%`, `Consistency 15%`, `Accuracy Δ 15%`). Displays `"Not enough data"` until at least 2 signals exist.
- **Gamification:** XP, streaks, and badges can be hidden at any time in **Settings → Gamification**.
