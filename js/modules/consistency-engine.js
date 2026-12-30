/**
 * js/modules/consistency-engine.js — Pure Consistency & Streak Intelligence
 * Tracks: daily duration, weekly frequency, longest/current streak, missed days,
 * goal completion %, and monthly productivity report.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;

  const consistencyEngine = {
    getDailyActivity(iso) {
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
      const valid = Array.isArray(tasks) ? tasks : [];
      const done = valid.filter((t) => t && t.completed).length;
      const total = valid.length;
      const mins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0);
      const active = done > 0 || mins > 0;
      return { iso, done, total, pct: total ? Math.round((done / total) * 100) : 0, mins, active };
    },

    computeReport() {
      const last30 = [];
      for (let i = 29; i >= 0; i -= 1) {
        last30.push(this.getDailyActivity(dateU.offsetDateISO(-i)));
      }
      const last7 = last30.slice(-7);
      const prev7 = last30.slice(-14, -7);

      const activeDays30 = last30.filter((d) => d.active).length;
      const missedDays30 = last30.length - activeDays30;
      const weeklyFrequency = last7.filter((d) => d.active).length;
      const prevWeeklyFrequency = prev7.filter((d) => d.active).length;
      const monthlyMins = last30.reduce((s, d) => s + d.mins, 0);
      const weeklyMins = last7.reduce((s, d) => s + d.mins, 0);
      const goalDays = last30.filter((d) => d.total > 0);
      const avgGoalPct = goalDays.length
        ? Math.round(goalDays.reduce((s, d) => s + d.pct, 0) / goalDays.length)
        : null;

      // Current streak (allowing today to still be in progress)
      let currentStreak = 0;
      for (let i = last30.length - 1; i >= 0; i -= 1) {
        if (last30[i].active) currentStreak += 1;
        else if (i < last30.length - 1) break;
      }

      // Longest streak across all saved history
      const allDates = new Set();
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => allDates.add(k.replace(STORAGE_KEYS.tasksPrefix, "")));
      storage.keysWithPrefix(STORAGE_KEYS.focusPrefix).forEach((k) => allDates.add(k.replace(STORAGE_KEYS.focusPrefix, "")));
      const sorted = [...allDates].filter((d) => dateU.isValidISO(d)).sort();

      let longestStreak = 0;
      let run = 0;
      let prevISO = null;
      sorted.forEach((iso) => {
        const act = this.getDailyActivity(iso);
        if (!act.active) { run = 0; prevISO = iso; return; }
        if (prevISO && dateU.addDaysToISO(prevISO, 1) === iso) run += 1;
        else run = 1;
        if (run > longestStreak) longestStreak = run;
        prevISO = iso;
      });
      longestStreak = Math.max(longestStreak, currentStreak);

      // Consistency score (0–100): weighted 60% weekly frequency + 40% 30-day presence
      const hasData = activeDays30 > 0;
      const score = hasData
        ? Math.min(100, Math.round((weeklyFrequency / 7) * 60 + (activeDays30 / 30) * 40))
        : null;

      return {
        hasData,
        score,
        currentStreak,
        longestStreak,
        weeklyFrequency,
        prevWeeklyFrequency,
        activeDays30,
        missedDays30,
        weeklyMins,
        monthlyMins,
        avgGoalPct,
        last30,
      };
    },

    render() {
      const r = this.computeReport();
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      set("consLongestStreak", `${r.longestStreak}d`);
      set("consWeeklyFreq", `${r.weeklyFrequency} / 7 days`);
      set("consMissedDays", `${r.missedDays30}d`);
      set("consMonthlyHours", `${(r.monthlyMins / 60).toFixed(1)}h`);
      set("consAvgGoal", r.avgGoalPct === null ? "No data" : `${r.avgGoalPct}%`);
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.consistencyEngine = consistencyEngine;
})();
