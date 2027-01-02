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
    if (key === "allTime") {
      return [dateU.offsetDateISO(-365), today];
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

      this.renderUnifiedPerformance();
    },

    renderUnifiedPerformance() {
      const box = document.getElementById("arUnifiedPerfContent");
      if (!box) return;
      const examCat = document.getElementById("arExamCatFilter")?.value || "all";
      const matchExam = (label) => {
        if (examCat === "all") return true;
        const s = String(label || "").toLowerCase();
        if (examCat === "ssc") return s.includes("ssc");
        if (examCat === "rail") return /(rail|rrb)/.test(s);
        if (examCat === "bank") return /(bank|ibps|sbi)/.test(s);
        if (examCat === "up") return /(uppsc|upsssc|up police|up lekhpal|up ro|uttar)/.test(s);
        return true;
      };

      // Aggregate REAL PYQ + Mock Engine question attempts without double-counting
      const subjStats = new Map();
      const bump = (subj, right, wrong) => {
        const key = String(subj || "General").trim() || "General";
        const cur = subjStats.get(key) || { right: 0, wrong: 0 };
        cur.right += right;
        cur.wrong += wrong;
        subjStats.set(key, cur);
      };

      let totalRight = 0;
      let totalWrong = 0;
      (storage.getJSON(STORAGE_KEYS.pyqBank, []) || []).forEach((q) => {
        if (!q || !q.lastAttempt || !matchExam(q.exam)) return;
        if (q.lastAttempt.correct) { totalRight += 1; bump(q.subject, 1, 0); }
        else { totalWrong += 1; bump(q.subject, 0, 1); }
      });

      const engineResults = (storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || []).filter((r) => r && matchExam(r.title));
      engineResults.forEach((r) => {
        (Array.isArray(r.sections) ? r.sections : []).forEach((s) => {
          const sr = Number(s.right) || 0;
          const sw = Number(s.wrong) || 0;
          totalRight += sr;
          totalWrong += sw;
          bump(s.name, sr, sw);
        });
      });

      const totalAttempted = totalRight + totalWrong;
      const overallAcc = totalAttempted ? Math.round((totalRight / totalAttempted) * 100) : null;

      // Best mock score %
      const loggedMocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && matchExam(m.exam));
      let bestMockPct = null;
      loggedMocks.forEach((m) => {
        const pct = Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100);
        if (bestMockPct === null || pct > bestMockPct) bestMockPct = pct;
      });

      // Week vs previous week study hours delta
      let thisWeekMins = 0;
      let prevWeekMins = 0;
      for (let i = 0; i < 7; i += 1) {
        thisWeekMins += Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${dateU.offsetDateISO(-i)}`, "0")) || 0);
        prevWeekMins += Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${dateU.offsetDateISO(-7 - i)}`, "0")) || 0);
      }
      const weekDeltaH = Number(((thisWeekMins - prevWeekMins) / 60).toFixed(1));

      // Syllabus completion & completed courses
      const sylMap = storage.getJSON(STORAGE_KEYS.examSyllabus, {}) || {};
      let sylDone = 0;
      Object.values(sylMap).forEach((entry) => {
        if (entry && typeof entry === "object") sylDone += Object.keys(entry).filter((k) => entry[k]).length;
      });
      const completedCourses = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).filter((v) => v && v.status === "Completed").length;

      // Subject accuracy rows (require >= 3 attempts before flagging weak!)
      const rows = [...subjStats.entries()]
        .map(([subj, st]) => {
          const att = st.right + st.wrong;
          const acc = att ? Math.round((st.right / att) * 100) : 0;
          let label = "Needs more data";
          let cls = "badge-slate";
          if (att >= 3) {
            if (acc >= 75) { label = "Strong"; cls = "badge-emerald"; }
            else if (acc >= 50) { label = "Moderate"; cls = "badge-cyan"; }
            else { label = "Needs Focus"; cls = "badge-rose"; }
          }
          return { subj, right: st.right, wrong: st.wrong, att, acc, label, cls };
        })
        .sort((a, b) => b.att - a.att);

      const recs = [];
      rows.filter((r) => r.att >= 3 && r.acc < 55).slice(0, 3).forEach((r) => {
        recs.push(`<strong>${esc(r.subj)}</strong> (${r.acc}% across ${r.att} Q) is below target — revise concepts and reattempt wrong questions.`);
      });
      if (loggedMocks.length === 0) recs.push("Log your first mock test to unlock score improvement trends and accuracy comparisons.");
      if (totalAttempted === 0) recs.push("Attempt PYQs or a Daily Mini-Test to populate real subject-wise accuracy bars.");

      box.innerHTML = `
        <div class="grid-4" style="margin-bottom:14px;">
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label">Questions Attempted</div>
            <strong style="font-size:1.25rem;">${totalAttempted}</strong>
            <div class="field-hint">${totalRight} right • ${totalWrong} wrong</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label">Overall Accuracy</div>
            <strong style="font-size:1.25rem;">${overallAcc !== null ? `${overallAcc}%` : "—"}</strong>
            <div class="field-hint">${totalAttempted >= 3 ? "PYQ + Mock Engine" : "Attempt 3+ Q to score"}</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label">Best Mock Score</div>
            <strong style="font-size:1.25rem;">${bestMockPct !== null ? `${bestMockPct}%` : "—"}</strong>
            <div class="field-hint">${weekDeltaH >= 0 ? `+${weekDeltaH}h` : `${weekDeltaH}h`} vs prev week</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label">Courses &amp; Syllabus</div>
            <strong style="font-size:1.25rem;">${completedCourses} / ${sylDone}</strong>
            <div class="field-hint">Courses done / topics checked</div>
          </div>
        </div>
        ${rows.length
          ? `<div class="stack-sm" style="margin-bottom:14px;">
              ${rows.map((r) => `
                <div class="dash-mini-item" style="flex-direction:column;align-items:stretch;gap:6px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:0.86rem;">${esc(r.subj)}</strong>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <span class="field-hint">${r.right}✓ / ${r.wrong}✕ (${r.att} Q)</span>
                      <span class="badge ${r.cls}">${r.att >= 3 ? `${r.acc}% • ${r.label}` : r.label}</span>
                    </div>
                  </div>
                  <div class="exam-progress-track"><div class="exam-progress-fill" style="width:${r.acc}%;"></div></div>
                </div>`).join("")}
            </div>`
          : `<div class="empty-state" style="margin-bottom:12px;">No PYQ or Mock Engine question attempts recorded for this exam filter yet.</div>`}
        ${recs.length
          ? `<div class="glass-sub" style="padding:12px;"><div class="field-label" style="margin-bottom:6px;">Data-Driven Recommendations</div>${recs.map((rc) => `<div style="font-size:0.84rem;margin-bottom:4px;">• ${rc}</div>`).join("")}</div>`
          : ""}`;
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
      document.getElementById("arExamCatFilter")?.addEventListener("change", () => this.renderUnifiedPerformance());
      document.getElementById("arPrintReportBtn")?.addEventListener("click", () => window.print());
      JobPrep.on("data:changed", () => this.renderUnifiedPerformance());
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.analyticsReports = analyticsReports;
})();
