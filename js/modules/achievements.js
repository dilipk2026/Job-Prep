/**
 * js/modules/achievements.js — Real-Data Gamification, 10-Level Progression,
 * 14 Progress-Tracked Badges, Daily/Weekly Challenges & Milestone Sharing.
 * Strictly computed from actual student activity — zero fake XP or fake leaderboards.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const LEVELS = [
    { lvl: 1, name: "Beginner", min: 0 },
    { lvl: 2, name: "Learner", min: 150 },
    { lvl: 3, name: "Explorer", min: 350 },
    { lvl: 4, name: "Dedicated Student", min: 650 },
    { lvl: 5, name: "Skilled Aspirant", min: 1050 },
    { lvl: 6, name: "Advanced Learner", min: 1550 },
    { lvl: 7, name: "Exam Champion", min: 2200 },
    { lvl: 8, name: "Master Aspirant", min: 3000 },
    { lvl: 9, name: "Elite Scholar", min: 4000 },
    { lvl: 10, name: "Job-Prep Legend", min: 5200 },
  ];

  const achievements = {
    computeRealMetrics() {
      const cons = JobPrep.modules.consistencyEngine?.computeReport() || { currentStreak: 0, longestStreak: 0, weeklyMins: 0, monthlyMins: 0, weeklyFrequency: 0, activeDays30: 0 };
      const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { mastered: 0, total: 0 };
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []) || [];
      const mockEngine = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
      const totalMocks = mocks.length + mockEngine.length;
      const pyqs = storage.getJSON(STORAGE_KEYS.pyqBank, []) || [];
      const attemptedPyqs = pyqs.filter((q) => q && q.lastAttempt).length;
      const videos = storage.getJSON(STORAGE_KEYS.courseVideos, []) || [];
      const completedCourses = videos.filter((v) => v && v.status === "Completed").length;
      const focusHist = (storage.getJSON(STORAGE_KEYS.focusHistory, []) || []).length;
      let totalFocusMins = 0;
      let bestFocus = 0;
      storage.keysWithPrefix(STORAGE_KEYS.focusPrefix).forEach((k) => {
        const v = Math.max(0, Number(storage.get(k, "0")) || 0);
        totalFocusMins += v;
        if (v > bestFocus) bestFocus = v;
      });
      let doneTasksAll = 0;
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => {
        const list = storage.getJSON(k, []);
        if (Array.isArray(list)) doneTasksAll += list.filter((t) => t && t.completed).length;
      });

      const todayISO = utils.date.formatDateISO(new Date());
      const todayMins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${todayISO}`, "0")) || 0);
      const todayTasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []) || [];
      const todayDoneTasks = Array.isArray(todayTasks) ? todayTasks.filter((t) => t && t.completed).length : 0;
      const todayPyqs = pyqs.filter((q) => q && q.lastAttempt && String(q.lastAttempt.at || "").startsWith(todayISO)).length;

      let bestMockPct = 0;
      mocks.forEach((m) => {
        const p = Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100);
        if (p > bestMockPct) bestMockPct = p;
      });
      mockEngine.forEach((m) => {
        const p = Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100);
        if (p > bestMockPct) bestMockPct = p;
      });

      // Transparent XP breakdown (derived strictly from real activity, zero duplicate rewards)
      const xpBreakdown = [
        { label: "Completed Tasks (×20 XP)", xp: doneTasksAll * 20 },
        { label: "Focus Minutes (×2 XP)", xp: totalFocusMins * 2 },
        { label: "Mock Tests (×30 XP)", xp: totalMocks * 30 },
        { label: "Attempted PYQs (×2 XP)", xp: attemptedPyqs * 2 },
        { label: "Completed Courses (×15 XP)", xp: completedCourses * 15 },
        { label: "Mastered SRS Cards (×15 XP)", xp: (rev.mastered || 0) * 15 },
        { label: "7-Day Streak Bonus", xp: cons.longestStreak >= 7 ? 50 : 0 },
      ];
      const totalXp = xpBreakdown.reduce((s, r) => s + r.xp, 0);

      let level = LEVELS[0];
      let nextLevel = LEVELS[1];
      for (let i = 0; i < LEVELS.length; i += 1) {
        if (totalXp >= LEVELS[i].min) {
          level = LEVELS[i];
          nextLevel = LEVELS[i + 1] || null;
        }
      }
      const levelPct = nextLevel
        ? Math.min(100, Math.round(((totalXp - level.min) / Math.max(1, nextLevel.min - level.min)) * 100))
        : 100;

      return {
        cons, rev, totalMocks, attemptedPyqs, completedCourses, focusHist, totalFocusMins,
        bestFocus, doneTasksAll, todayMins, todayDoneTasks, todayPyqs, bestMockPct,
        xpBreakdown, totalXp, level, nextLevel, levelPct,
      };
    },

    evaluate(m = null) {
      const d = m || this.computeRealMetrics();
      const totalHours = Math.floor(d.totalFocusMins / 60);
      return [
        { icon: "⚡", title: "First Study Session", desc: "Log 1 focus session or study minute", cur: d.focusHist || (d.totalFocusMins > 0 ? 1 : 0), target: 1 },
        { icon: "🔥", title: "3-Day Streak", desc: "Stay active 3 days in a row", cur: d.cons.longestStreak, target: 3 },
        { icon: "🛡️", title: "7-Day Streak", desc: "Maintain a 7-day study streak", cur: d.cons.longestStreak, target: 7 },
        { icon: "👑", title: "30-Day Streak", desc: "Maintain a 30-day study streak", cur: d.cons.longestStreak, target: 30 },
        { icon: "⏳", title: "100 Study Hours", desc: "Accumulate 100 hours of focus time", cur: totalHours, target: 100 },
        { icon: "📝", title: "First 100 Questions", desc: "Attempt 100 PYQ questions", cur: d.attemptedPyqs, target: 100 },
        { icon: "🎯", title: "First Mock Test", desc: "Complete 1 full mock test", cur: d.totalMocks, target: 1 },
        { icon: "🥉", title: "Five Mock Tests", desc: "Complete 5 mock tests", cur: d.totalMocks, target: 5 },
        { icon: "🏆", title: "Ten Mock Tests", desc: "Complete 10 mock tests", cur: d.totalMocks, target: 10 },
        { icon: "💯", title: "90% Score Club", desc: "Score 90%+ in any mock test", cur: d.bestMockPct, target: 90 },
        { icon: "▶️", title: "First Course Done", desc: "Complete 1 Free Course", cur: d.completedCourses, target: 1 },
        { icon: "🎓", title: "Five Courses Done", desc: "Complete 5 Free Courses", cur: d.completedCourses, target: 5 },
        { icon: "🧠", title: "Memory Master", desc: "Master 5 SRS cards (21d stage)", cur: d.rev.mastered || 0, target: 5 },
        { icon: "📅", title: "Consistency Champion", desc: "Study 15+ days in last 30 days", cur: d.cons.activeDays30 || 0, target: 15 },
      ].map((b) => ({ ...b, unlocked: b.cur >= b.target, pct: Math.min(100, Math.round((b.cur / Math.max(1, b.target)) * 100)) }));
    },

    render() {
      const el = document.getElementById("achievementsGrid");
      if (!el) return;
      const d = this.computeRealMetrics();
      const badges = this.evaluate(d);
      const earned = badges.filter((b) => b.unlocked).length;

      const summaryEl = document.getElementById("gamificationSummary");
      if (summaryEl) {
        const challenges = [
          { label: "Daily: Study 60 minutes", cur: d.todayMins, target: 60, unit: "m" },
          { label: "Daily: Complete 3 tasks", cur: d.todayDoneTasks, target: 3, unit: "" },
          { label: "Daily: Attempt 10 PYQs", cur: d.todayPyqs, target: 10, unit: " Q" },
          { label: "Weekly: Study 5 different days", cur: d.cons.weeklyFrequency || 0, target: 5, unit: "d" },
        ];
        summaryEl.innerHTML = `
          <div class="grid-4" style="margin-bottom:14px;">
            <div class="glass-sub" style="padding:12px;"><div class="field-label">Total Real XP</div><strong style="font-size:1.3rem;">${d.totalXp} XP</strong><div class="field-hint">${earned}/${badges.length} badges earned</div></div>
            <div class="glass-sub" style="padding:12px;"><div class="field-label">Level ${d.level.lvl}</div><strong style="font-size:1.1rem;">${esc(d.level.name)}</strong><div class="exam-progress-track" style="margin-top:6px;"><div class="exam-progress-fill" style="width:${d.levelPct}%;"></div></div><div class="field-hint">${d.nextLevel ? `${d.nextLevel.min - d.totalXp} XP to ${esc(d.nextLevel.name)}` : "Max Level Reached!"}</div></div>
            <div class="glass-sub" style="padding:12px;"><div class="field-label">Current / Best Streak</div><strong style="font-size:1.25rem;">${d.cons.currentStreak}d / ${d.cons.longestStreak}d</strong><div class="field-hint">Consistent study days</div></div>
            <div class="glass-sub" style="padding:12px;"><div class="field-label">Weekly Focus</div><strong style="font-size:1.25rem;">${(d.cons.weeklyMins / 60).toFixed(1)}h</strong><div class="field-hint">${d.cons.weeklyFrequency || 0}/7 active days</div></div>
          </div>
          <div class="grid-2" style="margin-bottom:14px;">
            <div class="glass-sub" style="padding:12px;">
              <strong style="display:block;font-size:0.86rem;margin-bottom:8px;">Daily &amp; Weekly Challenges</strong>
              ${challenges.map((ch) => {
                const cp = Math.min(100, Math.round((ch.cur / Math.max(1, ch.target)) * 100));
                return `<div style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:3px;"><span>${esc(ch.label)}</span><span class="badge ${cp >= 100 ? "badge-emerald" : "badge-slate"}">${ch.cur}/${ch.target}${ch.unit}</span></div><div class="exam-progress-track"><div class="exam-progress-fill" style="width:${cp}%;"></div></div></div>`;
              }).join("")}
            </div>
            <div class="glass-sub" style="padding:12px;">
              <strong style="display:block;font-size:0.86rem;margin-bottom:8px;">Transparent XP Breakdown</strong>
              ${d.xpBreakdown.map((row) => `<div style="display:flex;justify-content:space-between;font-size:0.78rem;padding:3px 0;border-bottom:1px solid var(--border-subtle);"><span>${esc(row.label)}</span><strong>+${row.xp} XP</strong></div>`).join("")}
              <p class="field-hint" style="margin-top:8px;">Global multi-user leaderboards &amp; server-authoritative anti-cheat XP require a connected backend (<code>supabase/schema.sql</code>); no fake student rankings are shown here.</p>
            </div>
          </div>`;
      }

      el.innerHTML = badges
        .map(
          (b) => `
          <div class="badge-card${b.unlocked ? " is-unlocked" : ""}">
            <div class="badge-icon">${esc(b.icon)}</div>
            <strong style="font-size:0.86rem;">${esc(b.title)}</strong>
            <span class="field-hint">${esc(b.desc)}</span>
            <div class="exam-progress-track" style="margin:4px 0;"><div class="exam-progress-fill" style="width:${b.pct}%;"></div></div>
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
              <span class="badge ${b.unlocked ? "badge-emerald" : "badge-slate"}">${b.unlocked ? "Unlocked" : `${b.cur}/${b.target}`}</span>
              <span class="field-hint">${b.pct}%</span>
            </div>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();
      document.getElementById("shareAchievementBtn")?.addEventListener("click", () => {
        const d = this.computeRealMetrics();
        const badges = this.evaluate(d).filter((b) => b.unlocked).length;
        const msg = `Job-Prep Milestone: Level ${d.level.lvl} (${d.level.name}) • ${d.totalXp} XP • ${d.cons.currentStreak}-day streak • ${badges}/14 badges earned!`;
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(msg).then(() => JobPrep.components.showToast("Achievement summary copied to clipboard!", "success")).catch(() => {});
        } else {
          JobPrep.components.showToast(msg, "info");
        }
      });

      document.getElementById("downloadCertBtn")?.addEventListener("click", () => {
        const d = this.computeRealMetrics();
        const badges = this.evaluate(d).filter((b) => b.unlocked).length;
        if (d.totalXp <= 0) {
          JobPrep.components.showToast("Earn real study XP first to generate a milestone certificate.", "warn");
          return;
        }
        const profile = storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever" });
        const certId = `JP-MS-${Date.now().toString(36).toUpperCase()}`;
        const dateStr = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
        const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Job-Prep Learning Milestone Certificate</title><style>body{margin:0;padding:32px;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;display:grid;place-items:center;min-height:100vh;box-sizing:border-box}.cert{max-width:760px;width:100%;background:#fff;border:6px double #635bff;border-radius:16px;padding:42px 36px;text-align:center}.k{font-size:0.8rem;letter-spacing:0.14em;text-transform:uppercase;color:#635bff;font-weight:700}.n{font-size:2.1rem;margin:14px 0 8px}.s{font-size:1rem;color:#475569;line-height:1.6}.grid{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;margin:22px 0}.pill{background:#f1f5f9;border-radius:10px;padding:10px 16px;font-weight:600}.ft{font-size:0.74rem;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px}</style></head><body><main class="cert"><div class="k">Job-Prep • Learning Milestone Certificate</div><h1 class="n">${esc(profile.name || "Achiever")}</h1><p class="s">Recognized for consistent self-directed government exam preparation recorded on Job-Prep.</p><div class="grid"><div class="pill">Level ${d.level.lvl}: ${esc(d.level.name)}</div><div class="pill">${d.totalXp} Real XP</div><div class="pill">${badges}/14 Badges</div><div class="pill">Best Streak: ${d.cons.longestStreak}d</div></div><p class="s">Issued: ${esc(dateStr)} • Local Reference ID: <code>${esc(certId)}</code></p><div class="ft">Note: This is a self-directed platform learning milestone summary generated from local browser records — NOT a government qualification, official credential, or accredited certification.</div></main></body></html>`;
        utils.downloadFile(`job-prep-milestone-${certId.toLowerCase()}.html`, html, "text/html;charset=utf-8");
        JobPrep.components.showToast("Learning milestone certificate downloaded!", "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.achievements = achievements;
})();
