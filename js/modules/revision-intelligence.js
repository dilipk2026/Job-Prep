/**
 * js/modules/revision-intelligence.js — Urgency, Workload & Retention Intelligence
 * Preserves the existing 1–3–7–21 day spaced repetition schedule.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;

  const revisionIntelligence = {
    computeStats() {
      const cards = (storage.getJSON(STORAGE_KEYS.srs, []) || []).filter(Boolean);
      const hist = (storage.getJSON(STORAGE_KEYS.srsHistory, []) || []).filter(Boolean);
      const todayISO = dateU.formatDateISO(new Date());

      const mastered = cards.filter((c) => c.mastered).length;
      const active = cards.filter((c) => !c.mastered);
      const overdue = active.filter((c) => c.dueDate && c.dueDate < todayISO);
      const dueToday = active.filter((c) => !c.dueDate || c.dueDate === todayISO);

      const retentionPct = cards.length ? Math.round((mastered / cards.length) * 100) : null;
      const advanced = hist.filter((h) => /Advanced|Mastered/i.test(String(h.outcome || ""))).length;
      const successRate = hist.length ? Math.round((advanced / hist.length) * 100) : null;

      // Upcoming 7-day workload forecast
      const workload = [];
      for (let i = 0; i < 7; i += 1) {
        const iso = dateU.addDaysToISO(todayISO, i);
        const count = active.filter((c) => {
          if (i === 0) return !c.dueDate || c.dueDate <= todayISO;
          return c.dueDate === iso;
        }).length;
        workload.push({ label: i === 0 ? "Today" : iso.slice(5), iso, count });
      }

      // Prioritize active cards by overdue days + difficulty + weakness weight
      const weakMap = {};
      JobPrep.modules.performanceAnalysis?.classifyTopics().forEach((t) => {
        weakMap[t.subject] = t.level === "critical" ? 3 : (t.level === "improve" ? 2 : 0);
      });

      const prioritized = [...active]
        .map((c) => {
          const daysLate = c.dueDate ? Math.max(0, -dateU.daysUntil(c.dueDate)) : 0;
          const diffW = c.difficulty === "Hard" ? 2 : (c.difficulty === "Medium" ? 1 : 0);
          const weakW = weakMap[c.subject] || 0;
          return { ...c, urgency: daysLate * 2 + diffW + weakW, daysLate };
        })
        .sort((a, b) => b.urgency - a.urgency);

      return {
        hasData: cards.length > 0,
        total: cards.length,
        mastered,
        activeCount: active.length,
        overdueCount: overdue.length,
        dueTodayCount: dueToday.length,
        retentionPct,
        successRate,
        workload,
        prioritized,
      };
    },

    render() {
      const stats = this.computeStats();
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      set("revIntOverdue", stats.overdueCount);
      set("revIntSuccess", stats.successRate === null ? "No data" : `${stats.successRate}%`);
      set("revIntRetention", stats.retentionPct === null ? "No data" : `${stats.retentionPct}%`);

      const chartEl = document.getElementById("revWorkloadBars");
      if (chartEl) {
        const esc = JobPrep.utils.escapeHtml;
        const max = Math.max(1, ...stats.workload.map((w) => w.count));
        chartEl.innerHTML = stats.workload
          .map(
            (w) => `
            <div class="bar-col" title="${esc(w.iso)}: ${Number(w.count) || 0} card(s)">
              <span class="bar-pct">${Number(w.count) || 0}</span>
              <div class="bar-track" style="max-width:30px;">
                <div class="bar-fill" style="height:${Math.max(4, Math.round((w.count / max) * 100))}%"></div>
              </div>
              <span class="bar-label">${esc(w.label)}</span>
            </div>`
          )
          .join("");
      }
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.revisionIntelligence = revisionIntelligence;
})();
