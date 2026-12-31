/**
 * js/modules/analytics-reports.js — Phase 8 Custom Date-Range Analytics & Exportable Reports
 * Strictly computes from actual LocalStorage records — zero fabricated stats, safe div-by-zero.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function isoListInRange(fromISO, toISO) {
    const out = [];
    const start = new Date(`${fromISO}T00:00:00`);
    const end = new Date(`${toISO}T00:00:00`);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return out;
    const cur = new Date(start);
    let guard = 0;
    while (cur <= end && guard < 400) {
      out.push(dateU.formatDateISO(cur));
      cur.setDate(cur.getDate() + 1);
      guard += 1;
    }
    return out;
  }

  function presetRange(key) {
    const now = new Date();
    const today = dateU.formatDateISO(now);
    if (key === "today") return [today, today];
    if (key === "7d") return [dateU.offsetDateISO(-6), today];
    if (key === "30d") return [dateU.offsetDateISO(-29), today];
    if (key === "90d") return [dateU.offsetDateISO(-89), today];
    if (key === "thisMonth") {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return [dateU.formatDateISO(first), today];
    }
    if (key === "prevMonth") {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      return [dateU.formatDateISO(first), dateU.formatDateISO(last)];
    }
    return [dateU.offsetDateISO(-29), today];
  }

  const analyticsReports = {
    compute(fromISO, toISO) {
      const days = isoListInRange(fromISO, toISO);
      const daySet = new Set(days);
      let totalMins = 0;
      let doneTasks = 0;
      let pendingTasks = 0;
      const byWeekday = [0, 0, 0, 0, 0, 0, 0];
      const dailyRows = [];

      days.forEach((iso) => {
        const mins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0);
        const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
        const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
        const pend = Array.isArray(tasks) ? tasks.filter((t) => t && !t.completed).length : 0;
        totalMins += mins;
        doneTasks += done;
        pendingTasks += pend;
        const wd = new Date(`${iso}T00:00:00`).getDay();
        if (wd >= 0 && wd <= 6) byWeekday[wd] += mins + done * 15;
        dailyRows.push({ date: iso, studyMinutes: mins, completedTasks: done, pendingTasks: pend });
      });

      const mocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && daySet.has(m.date));
      const avgMockAcc = mocks.length
        ? Math.round(mocks.reduce((s, m) => s + (Number(m.accuracy) || 0), 0) / mocks.length)
        : null;

      const revHist = (storage.getJSON(STORAGE_KEYS.srsHistory, []) || []).filter((r) => r && daySet.has(r.date));
      const distractions = (storage.getJSON(STORAGE_KEYS.distractions, []) || []).filter((d) => d && daySet.has(d.date));

      // Subject distribution from SRS cards & focus/mock records
      const subjCounts = new Map();
      (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((c) => {
        if (!c) return;
        const k = c.subject || "General";
        subjCounts.set(k, (subjCounts.get(k) || 0) + 1);
      });
      mocks.forEach((m) => {
        const k = m.weakSection || m.exam || "Mock";
        subjCounts.set(k, (subjCounts.get(k) || 0) + 1);
      });

      const maxWd = Math.max(...byWeekday);
      const bestWeekday = maxWd > 0 ? DAYS[byWeekday.indexOf(maxWd)] : "Not enough data";

      return {
        fromISO,
        toISO,
        dayCount: days.length,
        totalHours: Number((totalMins / 60).toFixed(1)),
        avgDailyMins: days.length ? Math.round(totalMins / days.length) : 0,
        doneTasks,
        pendingTasks,
        mockCount: mocks.length,
        avgMockAcc,
        revCount: revHist.length,
        distractionCount: distractions.length,
        bestWeekday,
        subjectSlices: [...subjCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value })),
        dailyRows,
      };
    },

    getRange() {
      const fromEl = document.getElementById("arFromDate");
      const toEl = document.getElementById("arToDate");
      if (fromEl?.value && toEl?.value) return [fromEl.value, toEl.value];
      return presetRange("30d");
    },

    render() {
      const [fromISO, toISO] = this.getRange();
      const rep = this.compute(fromISO, toISO);
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("arTotalHours", `${rep.totalHours}h`);
      set("arAvgDaily", `${rep.avgDailyMins}m/day`);
      set("arTasksStat", `${rep.doneTasks} / ${rep.doneTasks + rep.pendingTasks}`);
      set("arMocksStat", rep.mockCount ? `${rep.mockCount} (${rep.avgMockAcc}% acc)` : "0 mocks");
      set("arRevStat", `${rep.revCount}`);
      set("arBestDay", rep.bestWeekday);
      set("arDistractStat", rep.distractionCount ? `${rep.distractionCount} logged` : "0 logged");

      const donutEl = document.getElementById("arSubjectDonut");
      if (donutEl && utils.charts?.renderDonutChartSvg) {
        donutEl.innerHTML = utils.charts.renderDonutChartSvg(rep.subjectSlices, {
          ariaLabel: "Subject distribution across SRS and mocks",
          emptyText: "Add SRS cards or log mocks to view subject distribution.",
        });
      }
    },

    exportJson() {
      const [f, t] = this.getRange();
      const rep = this.compute(f, t);
      utils.downloadFile(`job-prep-analytics-${f}-to-${t}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), ...rep }, null, 2), "application/json");
      JobPrep.components.showToast("Analytics JSON report exported!", "success");
    },

    exportCsv() {
      const [f, t] = this.getRange();
      const rep = this.compute(f, t);
      const ce = utils.csvEscape;
      const rows = [["Date", "Study Minutes", "Completed Tasks", "Pending Tasks"]];
      rep.dailyRows.forEach((d) => rows.push([d.date, d.studyMinutes, d.completedTasks, d.pendingTasks]));
      utils.downloadFile(`job-prep-analytics-${f}-to-${t}.csv`, rows.map((r) => r.map(ce).join(",")).join("\n"), "text/csv;charset=utf-8");
      JobPrep.components.showToast("Analytics CSV report exported!", "success");
    },

    init() {
      const [f, t] = presetRange("30d");
      const fromEl = document.getElementById("arFromDate");
      const toEl = document.getElementById("arToDate");
      if (fromEl && !fromEl.value) fromEl.value = f;
      if (toEl && !toEl.value) toEl.value = t;
      this.render();

      document.getElementById("arPresetSelect")?.addEventListener("change", (e) => {
        if (e.target.value === "custom") return;
        const [pf, pt] = presetRange(e.target.value);
        if (fromEl) fromEl.value = pf;
        if (toEl) toEl.value = pt;
        this.render();
      });
      fromEl?.addEventListener("change", () => this.render());
      toEl?.addEventListener("change", () => this.render());
      document.getElementById("arExportJsonBtn")?.addEventListener("click", () => this.exportJson());
      document.getElementById("arExportCsvBtn")?.addEventListener("click", () => this.exportCsv());
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.analyticsReports = analyticsReports;
})();
