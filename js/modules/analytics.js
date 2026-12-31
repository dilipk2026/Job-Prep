/**
 * js/modules/analytics.js — Complete Live Charts: Weekly, Monthly, Subject, Mocks & Revision
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const analytics = {
    getWeeklyRows() {
      const todayISO = dateU.formatDateISO(new Date());
      return dateU.DAYS.map((day) => {
        const dt = dateU.getDateForWeekday(day);
        const iso = dateU.formatDateISO(dt);
        const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
        const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
        const total = Array.isArray(tasks) ? tasks.length : 0;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const mins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0);
        return { day, iso, done, total, pct, mins, isToday: iso === todayISO };
      });
    },

    getStreak() {
      let streak = 0;
      const cursor = new Date();
      for (let i = 0; i < 90; i += 1) {
        const iso = dateU.formatDateISO(cursor);
        const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
        const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
        const mins = Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0;
        if (done > 0 || mins > 0) streak += 1;
        else if (i > 0) break;
        cursor.setDate(cursor.getDate() - 1);
      }
      return streak;
    },

    renderBarContainer(containerId, rows) {
      const el = document.getElementById(containerId);
      if (!el) return;
      el.innerHTML = rows
        .map(
          (r) => `
          <div class="bar-col${r.isToday ? " is-today" : ""}" title="${esc(r.day)}: ${r.pct}% • ${r.mins}m focus">
            <span class="bar-pct">${r.pct}%</span>
            <div class="bar-track">
              <div class="bar-fill" style="height:${Math.max(4, r.pct)}%"></div>
            </div>
            <span class="bar-label">${esc(r.day.slice(0, 3))}</span>
          </div>`
        )
        .join("");
    },

    render() {
      const rows = this.getWeeklyRows();
      const totalMins = rows.reduce((s, r) => s + r.mins, 0);
      const avgPct = Math.round(rows.reduce((s, r) => s + r.pct, 0) / 7);
      const totalDone = rows.reduce((s, r) => s + r.done, 0);
      const totalPlanned = rows.reduce((s, r) => s + r.total, 0);

      this.renderBarContainer("analyticsWeeklyBars", rows);
      this.renderBarContainer("dashWeeklyBars", rows);

      const srsCards = storage.getJSON(STORAGE_KEYS.srs, []) || [];
      const mastered = srsCards.filter((c) => c && c.mastered).length;
      const revPct = srsCards.length ? Math.round((mastered / srsCards.length) * 100) : 0;

      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      set("anaAvgCompletion", `${avgPct}%`);
      set("anaWeeklyHours", `${(totalMins / 60).toFixed(1)}h`);
      set("anaTasksDone", `${totalDone}/${totalPlanned}`);
      set("anaStreak", `${this.getStreak()}d`);
      set("anaRevProgress", `${revPct}%`);
      const revBar = document.getElementById("anaRevProgressBar");
      if (revBar) revBar.style.width = `${revPct}%`;

      // 14-day study hours SVG trend chart
      const trendEl = document.getElementById("analyticsHoursTrend");
      if (trendEl) {
        const pts = [];
        for (let i = 13; i >= 0; i -= 1) {
          const iso = dateU.offsetDateISO(-i);
          const mins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0);
          pts.push({ label: iso.slice(5), value: Math.round(mins), sub: `${(mins / 60).toFixed(1)}h` });
        }
        trendEl.innerHTML = utils.charts.renderLineChartSvg(pts, {
          maxVal: Math.max(120, ...pts.map((p) => p.value)),
          unit: "m",
          color: "#22d3ee",
          gradId: "jpTrendGrad",
          ariaLabel: "14-day focus minutes trend",
        });
      }

      // Monthly 4-week study trend bars
      const monthEl = document.getElementById("analyticsMonthlyChart");
      if (monthEl) {
        const weeks = [3, 2, 1, 0].map((wAgo) => {
          let mins = 0;
          for (let d = 0; d < 7; d += 1) {
            const iso = dateU.offsetDateISO(-(wAgo * 7 + d));
            mins += Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0;
          }
          return { label: wAgo === 0 ? "This Wk" : `${wAgo}w Ago`, value: Number((mins / 60).toFixed(1)) };
        });
        monthEl.innerHTML = utils.charts.renderLineChartSvg(weeks, {
          maxVal: Math.max(5, ...weeks.map((w) => w.value)),
          unit: "h",
          color: "#10b981",
          gradId: "jpMonthGrad",
          ariaLabel: "Monthly 4-week study hours trend",
        });
      }

      // Mock Test Score History chart inside Analytics
      const mockEl = document.getElementById("analyticsMockChart");
      if (mockEl) {
        const mocks = storage.getJSON(STORAGE_KEYS.mocks, []) || [];
        const pts = mocks.slice(-12).map((m) => ({
          label: m.date ? m.date.slice(5) : (m.testName || "Mock").slice(0, 8),
          value: Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100),
          sub: `${m.exam} ${m.score}/${m.maxScore}`,
        }));
        mockEl.innerHTML = utils.charts.renderLineChartSvg(pts, {
          maxVal: 100,
          unit: "%",
          color: "#a855f7",
          gradId: "jpAnaMockGrad",
          emptyText: "Log mocks in Mock Tests to populate this chart.",
        });
      }

      // Subject-wise readiness bars
      const subjEl = document.getElementById("analyticsSubjectPerf");
      if (subjEl && JobPrep.modules.weakAreas) {
        const scores = JobPrep.modules.weakAreas.computeScores();
        subjEl.innerHTML = scores
          .map(([subj, weight]) => {
            const readiness = Math.max(20, 100 - weight * 9);
            const cls = readiness >= 80 ? "emerald" : (readiness >= 55 ? "cyan" : "amber");
            return `
              <div class="subject-perf-row">
                <div class="subject-perf-meta"><span>${esc(subj)}</span><span class="text-muted">${readiness}%</span></div>
                <div class="progress-track"><div class="progress-fill ${cls}" style="width:${readiness}%"></div></div>
              </div>`;
          })
          .join("");
      }

      // 28-day consistency heatmap grid
      const cGrid = document.getElementById("consistencyGrid");
      if (cGrid) {
        let html = "";
        for (let i = 27; i >= 0; i -= 1) {
          const iso = dateU.offsetDateISO(-i);
          const mins = Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0;
          const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
          const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
          const score = done + Math.floor(mins / 30);
          const lvl = score >= 5 ? 4 : (score >= 3 ? 3 : (score >= 2 ? 2 : (score >= 1 ? 1 : 0)));
          html += `<div class="consistency-cell lvl-${lvl}" title="${iso}: ${done} tasks, ${mins}m focus"></div>`;
        }
        cGrid.innerHTML = html;
      }

      // v26: Full-Screen Mock Engine Speed vs Accuracy Report
      const engEl = document.getElementById("analyticsEngineSpeedList");
      if (engEl) {
        const runs = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
        if (!runs.length) {
          engEl.innerHTML = `<div class="empty-state">Complete a Full-Screen CBT Mock in Mock Tests to track solving speed (s/Q) vs. accuracy here.</div>`;
        } else {
          engEl.innerHTML = [...runs]
            .reverse()
            .slice(0, 8)
            .map((r) => `
              <div class="sync-log-item" style="flex-wrap:wrap;gap:8px;">
                <div><strong>${esc(r.title)}</strong> <span class="text-muted">(${esc(r.date)})</span></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <span class="badge badge-purple">${r.score}/${r.maxScore}</span>
                  <span class="badge badge-emerald">${r.acc}% acc</span>
                  <span class="badge badge-cyan">${r.avgSolve}s/Q</span>
                </div>
              </div>`)
            .join("");
        }
      }
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.analytics = analytics;
})();
