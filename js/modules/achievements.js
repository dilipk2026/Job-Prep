/**
 * js/modules/achievements.js — Subtle Professional Milestones & Personal Bests
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;

  const achievements = {
    evaluate() {
      const cons = JobPrep.modules.consistencyEngine?.computeReport() || { currentStreak: 0, longestStreak: 0, weeklyMins: 0, monthlyMins: 0 };
      const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { mastered: 0, total: 0 };
      const mocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).length;
      const focusHist = (storage.getJSON(STORAGE_KEYS.focusHistory, []) || []).length;
      const bestFocus = Math.max(
        0,
        ...storage.keysWithPrefix(STORAGE_KEYS.focusPrefix).map((k) => Number(storage.get(k, "0")) || 0)
      );

      return [
        { icon: "⚡", title: "First Spark", desc: "Log 1 focus session or task", unlocked: focusHist >= 1 || cons.monthlyMins > 0 },
        { icon: "🔥", title: "3-Day Streak", desc: "Stay active 3 days in a row", unlocked: cons.longestStreak >= 3 },
        { icon: "🛡️", title: "7-Day Discipline", desc: "Reach a 7-day study streak", unlocked: cons.longestStreak >= 7 },
        { icon: "🎯", title: "Mock Contender", desc: "Complete 3 full mock tests", unlocked: mocks >= 3 },
        { icon: "🧠", title: "Memory Master", desc: "Master 5 SRS cards (21d)", unlocked: rev.mastered >= 5 },
        { icon: "⏱️", title: "Weekly 10h Goal", desc: "Log 10+ hours in 7 days", unlocked: cons.weeklyMins >= 600 },
        { icon: "🏅", title: "Personal Best", desc: `Best day: ${bestFocus}m focused`, unlocked: bestFocus >= 60 },
        { icon: "📅", title: "Monthly Challenge", desc: "Study 15+ days this month", unlocked: (cons.activeDays30 || 0) >= 15 },
      ];
    },

    render() {
      const el = document.getElementById("achievementsGrid");
      if (!el) return;
      const badges = this.evaluate();
      const esc = JobPrep.utils.escapeHtml;
      el.innerHTML = badges
        .map(
          (b) => `
          <div class="badge-card${b.unlocked ? " is-unlocked" : ""}">
            <div class="badge-icon">${esc(b.icon)}</div>
            <strong style="font-size:0.86rem;">${esc(b.title)}</strong>
            <span class="field-hint">${esc(b.desc)}</span>
            <span class="badge ${b.unlocked ? "badge-emerald" : "badge-slate"}" style="align-self:flex-start;">
              ${b.unlocked ? "Unlocked" : "Locked"}
            </span>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.achievements = achievements;
})();
