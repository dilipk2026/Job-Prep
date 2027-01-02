/**
 * js/modules/dashboard.js — Dashboard Welcome Hero, Daily Goal, KPIs & Widgets
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const QUOTES = [
    "Consistency beats intensity — win your study block today.",
    "One focused hour beats four distracted ones.",
    "Every mock mistake you fix today is +2 marks in the real exam.",
    "Don't wait for motivation. Start the timer for 5 minutes.",
    "Small daily gains compound into a selection letter.",
    "Close extra tabs. Pick one block. Finish it completely.",
  ];

  const RANKS = [
    { min: 0, name: "Aspirant" },
    { min: 150, name: "Contender" },
    { min: 400, name: "Scholar" },
    { min: 800, name: "Strategist" },
    { min: 1400, name: "Topper" },
    { min: 2200, name: "AIR Ranker" },
  ];

  const DEFAULT_EXAMS = [
    { id: "exam_ssc", name: "SSC CGL Tier-1", date: dateU.offsetDateISO(120) },
    { id: "exam_bank", name: "IBPS PO Prelims", date: dateU.offsetDateISO(150) },
    { id: "exam_rail", name: "RRB NTPC CBT-1", date: dateU.offsetDateISO(180) },
  ];

  const GOAL_CIRC = 2 * Math.PI * 48;
  let quoteIdx = Math.floor(Date.now() / 86400000) % QUOTES.length;
  let selectedDateISO = "";
  let focusExamCat = "all";

  const dashboard = {
    getExams() {
      const e = storage.getJSON(STORAGE_KEYS.exams, null);
      if (Array.isArray(e) && e.length > 0) return e;
      storage.setJSON(STORAGE_KEYS.exams, DEFAULT_EXAMS);
      return DEFAULT_EXAMS;
    },

    computeXP() {
      let doneTasks = 0;
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => {
        const list = storage.getJSON(k, []);
        if (Array.isArray(list)) doneTasks += list.filter((t) => t && t.completed).length;
      });
      let focusMins = 0;
      storage.keysWithPrefix(STORAGE_KEYS.focusPrefix).forEach((k) => {
        focusMins += Math.max(0, Number(storage.get(k, "0")) || 0);
      });
      const mocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).length;
      const ca = (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).length;
      return doneTasks * 20 + focusMins * 2 + mocks * 60 + ca * 10;
    },

    render() {
      const todayISO = dateU.formatDateISO(new Date());
      const activeISO = selectedDateISO || todayISO;
      const isToday = activeISO === todayISO;
      const rawTasks = isToday && JobPrep.modules.tasks
        ? JobPrep.modules.tasks.getTasks()
        : (storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${activeISO}`, []) || []);
      const tasks = Array.isArray(rawTasks) ? rawTasks : [];
      const done = tasks.filter((t) => t && t.completed).length;
      const total = tasks.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const focusMins = isToday && JobPrep.modules.focusTimer
        ? JobPrep.modules.focusTimer.getTodayFocusMinutes()
        : Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${activeISO}`, "0")) || 0);
      const streak = JobPrep.modules.analytics ? JobPrep.modules.analytics.getStreak() : 0;

      const dateInput = document.getElementById("dashDatePicker");
      if (dateInput && !dateInput.value) dateInput.value = activeISO;

      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };

      // Profile greeting
      const profile = storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever" });
      const name = (profile && profile.name) || "Achiever";
      set("heroGreetingName", name);
      set("topbarProfileName", name);
      const avatar = document.getElementById("topbarAvatar");
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();

      // XP & Rank
      const xp = this.computeXP();
      let rank = RANKS[0];
      let nextMin = RANKS[1].min;
      RANKS.forEach((r, idx) => {
        if (xp >= r.min) {
          rank = r;
          nextMin = RANKS[idx + 1] ? RANKS[idx + 1].min : xp + 500;
        }
      });
      const level = Math.floor(xp / 150) + 1;
      const xpPct = Math.min(100, Math.round(((xp - rank.min) / Math.max(1, nextMin - rank.min)) * 100));
      set("heroRankBadge", `Lvl ${level} • ${rank.name}`);
      set("heroXpText", `${xp} XP`);
      set("topbarProfileRank", `Lvl ${level} • ${rank.name}`);
      const xpBar = document.getElementById("heroXpFill");
      if (xpBar) xpBar.style.width = `${xpPct}%`;

      // Daily Goal Ring
      const ring = document.getElementById("goalRingFill");
      if (ring) {
        ring.style.strokeDasharray = `${GOAL_CIRC}`;
        ring.style.strokeDashoffset = `${GOAL_CIRC * (1 - pct / 100)}`;
      }
      set("goalRingPct", `${pct}%`);
      set("goalSummaryText", `${done} of ${total} tasks completed (${isToday ? "today" : activeISO})`);

      // Real Completed Lessons count (completed courses + checked syllabus topics)
      const doneVideos = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).filter((v) => v && v.status === "Completed").length;
      const sylMap = storage.getJSON(STORAGE_KEYS.examSyllabus, {}) || {};
      let doneTopics = 0;
      Object.values(sylMap).forEach((entry) => {
        if (entry && typeof entry === "object") doneTopics += Object.keys(entry).filter((k) => entry[k]).length;
      });
      set("dashCompletedLessonsBadge", `${doneVideos + doneTopics} lessons done`);

      // KPIs
      set("kpiDailyPct", `${pct}%`);
      set("kpiStudyHours", `${(focusMins / 60).toFixed(1)}h`);
      set("kpiStudyMinsHint", `${focusMins} minutes focused today`);
      set("kpiTasksRatio", `${done} / ${total}`);
      set("kpiStreakVal", `${streak}d`);
      set("topbarStreakVal", `${streak}`);

      // Quote
      set("heroQuoteText", `"${QUOTES[quoteIdx]}"`);

      // Upcoming Exams
      const examsEl = document.getElementById("dashExamsList");
      if (examsEl) {
        examsEl.innerHTML = this.getExams()
          .map((ex) => {
            const d = dateU.daysUntil(ex.date);
            return `
              <div class="exam-pill-card">
                <span class="exam-days">${d > 0 ? `${d}d` : (d === 0 ? "TODAY" : "Passed")}</span>
                <span class="exam-name">${esc(ex.name)}</span>
                <span class="exam-date">${esc(ex.date)}</span>
              </div>`;
          })
          .join("");
      }

      // Today's schedule preview
      const schedEl = document.getElementById("dashTodaySchedule");
      if (schedEl && JobPrep.modules.timetable) {
        const day = dateU.getDayName(new Date());
        const sched = JobPrep.modules.timetable.getScheduleForDay(day, new Date());
        schedEl.innerHTML = sched.slots
          .slice(0, 5)
          .map((s) => {
            const linked = tasks.find((t) => t && (t.slotId === s.id || t.id === `sched_${s.id}`));
            const isDone = Boolean(linked && linked.completed);
            return `
              <div class="schedule-row${isDone ? " is-done" : ""}">
                <div class="schedule-row-main">
                  <div class="schedule-row-title">${esc(s.title)}</div>
                  <div class="schedule-row-meta">
                    <span class="badge ${s.badge || "badge-purple"}">${esc(s.category)}</span>
                    <span>${esc(s.timeRange)}</span>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-dash-start="${esc(s.title)}" data-dash-min="${Number(s.durationMin) || 25}">Start</button>
              </div>`;
          })
          .join("");
      }

      // Subject performance summary
      const subjEl = document.getElementById("dashSubjectPerf");
      if (subjEl) {
        const scores = JobPrep.modules.weakAreas ? JobPrep.modules.weakAreas.computeScores().slice(0, 4) : [];
        subjEl.innerHTML = scores
          .map(([subj, weight]) => {
            const readiness = Math.max(25, 100 - weight * 9);
            const cls = readiness >= 80 ? "emerald" : (readiness >= 55 ? "cyan" : "amber");
            return `
              <div class="subject-perf-row">
                <div class="subject-perf-meta"><span>${esc(subj)}</span><span class="text-muted">${readiness}% ready</span></div>
                <div class="progress-track"><div class="progress-fill ${cls}" style="width:${readiness}%"></div></div>
              </div>`;
          })
          .join("");
      }

      // Upcoming Revisions (real due SRS cards)
      const revEl = document.getElementById("dashUpcomingRevList");
      if (revEl && JobPrep.modules.revision) {
        const due = JobPrep.modules.revision.getDueCards().slice(0, 4);
        revEl.innerHTML = due.length
          ? due
              .map(
                (c) => `
                <div class="sync-log-item">
                  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.front)}</span>
                  <span class="badge badge-purple">${esc(c.subject || "SRS")}</span>
                </div>`
              )
              .join("")
          : `<div class="empty-state" style="padding:14px;">All caught up! No revisions due today.</div>`;
      }

      // Mock-Test Analytics mini-card (real logged mocks)
      const mockSumEl = document.getElementById("dashMockSummary");
      const mockChartEl = document.getElementById("dashMockMiniChart");
      if (mockSumEl && JobPrep.modules.performanceAnalysis) {
        const ma = JobPrep.modules.performanceAnalysis.analyzeMocks();
        if (!ma.hasData) {
          mockSumEl.textContent = "No mocks logged yet — log one in Mock Tests.";
        } else {
          const deltaTxt = ma.scoreDelta === null ? "" : ` • Δ ${ma.scoreDelta >= 0 ? "+" : ""}${ma.scoreDelta}%`;
          mockSumEl.textContent = `${ma.count} mock(s) • Avg ${ma.avgPct}% • Acc ${ma.avgAcc ?? "—"}%${deltaTxt}`;
        }
      }
      if (mockChartEl) {
        const mocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).slice(-8);
        const pts = mocks.map((m) => ({
          label: m.date ? m.date.slice(5) : "Mock",
          value: Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100),
        }));
        mockChartEl.innerHTML = utils.charts.renderLineChartSvg(pts, {
          height: 150,
          maxVal: 100,
          unit: "%",
          color: "#22d3ee",
          gradId: "jpDashMockGrad",
          emptyText: "Log mocks to see your trend curve.",
        });
      }

      // Weak-Topic Indicators strip (real detected severity)
      const weakStrip = document.getElementById("dashWeakTopics");
      if (weakStrip && JobPrep.modules.performanceAnalysis) {
        const flagged = JobPrep.modules.performanceAnalysis
          .classifyTopics()
          .filter((t) => t.level === "critical" || t.level === "improve")
          .slice(0, 4);
        weakStrip.innerHTML = flagged.length
          ? flagged
              .map(
                (t) => `<span class="badge ${t.level === "critical" ? "badge-rose" : "badge-amber"}">${esc(t.subject)} • ${t.level === "critical" ? "Critical" : "Improve"}</span>`
              )
              .join("")
          : `<span class="badge badge-emerald">No weak topics flagged yet</span>`;
      }

      JobPrep.modules.analytics?.render();
      this.renderEdtechWidgets();
    },

    renderEdtechWidgets() {
      const catMatch = (examLabel) => {
        if (focusExamCat === "all") return true;
        const s = String(examLabel || "").toLowerCase();
        if (s === "all exams") return true;
        if (focusExamCat === "SSC Exams") return s.includes("ssc");
        if (focusExamCat === "Railway Exams") return /(rail|rrb)/.test(s);
        if (focusExamCat === "Banking Exams") return /(bank|ibps|sbi)/.test(s);
        if (focusExamCat === "UP Govt Exams") return /(uppsc|upsssc|up police|up lekhpal|up ro|uttar)/.test(s);
        return true;
      };

      const clEl = document.getElementById("dashContinueLearningList");
      if (clEl && JobPrep.modules.courseVideos?.getRecentCourses) {
        const recent = JobPrep.modules.courseVideos.getRecentCourses(12).filter((v) => catMatch(v.exam)).slice(0, 4);
        clEl.innerHTML = recent.length
          ? recent
              .map(
                (v) => `
                <div class="dash-mini-item">
                  <div class="dash-mini-copy">
                    <div class="dash-mini-title">${esc(v.title)}</div>
                    <div class="dash-mini-meta">${esc(v.subject)} • ${esc(v.portal || "Open Portal")} • ${esc(v.status || "Not Started")}</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-dash-nav="videos">${v.status === "Watching" ? "Continue" : "Open"}</button>
                </div>`
              )
              .join("")
          : `<div class="empty-state">No matching courses in progress. Browse Free Courses to start!</div>`;
      }

      const exEl = document.getElementById("dashMyExamsList");
      if (exEl && JobPrep.modules.myExams?.getPinnedSummaries) {
        const pinned = JobPrep.modules.myExams.getPinnedSummaries().filter(
          (item) => focusExamCat === "all" || item.exam.category === focusExamCat
        );
        exEl.innerHTML = pinned.length
          ? pinned
              .slice(0, 4)
              .map(
                (item) => `
                <div class="dash-mini-item" style="flex-direction:column;align-items:stretch;gap:6px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div class="dash-mini-title">${esc(item.exam.name)}</div>
                    <span class="badge ${item.pct >= 70 ? "badge-emerald" : "badge-cyan"}">${item.pct}%</span>
                  </div>
                  <div class="exam-progress-track"><div class="exam-progress-fill" style="width:${item.pct}%;"></div></div>
                  <div class="dash-mini-meta">${item.done}/${item.total} syllabus topics • ${esc(item.exam.category)}</div>
                </div>`
              )
              .join("")
          : `<div class="empty-state">No pinned exams match this filter yet. Open My Exams to pin targets.</div>`;
      }

      const rmEl = document.getElementById("dashRecentMocksList");
      if (rmEl) {
        const allMocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || [])
          .filter((m) => m && catMatch(m.exam))
          .slice()
          .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
          .slice(0, 4);
        rmEl.innerHTML = allMocks.length
          ? allMocks
              .map((m) => {
                const max = Math.max(1, Number(m.maxScore) || 100);
                const sPct = Math.round(((Number(m.score) || 0) / max) * 100);
                const badgeCls = sPct >= 75 ? "badge-emerald" : (sPct >= 50 ? "badge-cyan" : "badge-amber");
                return `
                  <div class="dash-mini-item">
                    <div class="dash-mini-copy">
                      <div class="dash-mini-title">${esc(m.testName || m.exam || "Mock Test")}</div>
                      <div class="dash-mini-meta">${esc(m.exam || "Exam")} • ${esc(m.date || "")}${m.accuracy ? ` • Acc ${esc(m.accuracy)}%` : ""}</div>
                    </div>
                    <span class="badge ${badgeCls}">${sPct}%</span>
                  </div>`;
              })
              .join("")
          : `<div class="empty-state">No mock tests logged yet. Log a result in Mock Tests to track progress!</div>`;
      }

      // V2.0 Unified Personalized Next Best Action (100% real local signals)
      const naTitle = document.getElementById("dashNextActionTitle");
      const naDesc = document.getElementById("dashNextActionDesc");
      const naBtn = document.getElementById("dashNextActionBtn");
      if (naTitle && naDesc && naBtn) {
        const urgentJob = (storage.getJSON("examTracker_jobTracker_v21", []) || [])
          .filter((j) => j && j.lastDate && j.status !== "Applied" && j.status !== "Not Interested")
          .map((j) => ({ j, d: utils.date.daysUntil(j.lastDate) }))
          .filter((x) => x.d >= 0 && x.d <= 7)
          .sort((a, b) => a.d - b.d)[0];
        const dueSrs = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
        const overdueTasks = JobPrep.modules.tasks ? JobPrep.modules.tasks.getOverdueCount() : 0;
        const urgentGoal = (storage.getJSON("examTracker_successGoals_v22", []) || [])
          .filter((g) => g && g.deadline && Number(g.cur) < Number(g.target))
          .map((g) => ({ g, d: utils.date.daysUntil(g.deadline) }))
          .filter((x) => x.d >= 0 && x.d <= 3)
          .sort((a, b) => a.d - b.d)[0];
        const watchingCourse = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).find((v) => v && v.status === "Watching");
        const weekAgo = utils.date.offsetDateISO(-7);
        const recentMocksCount = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && m.date >= weekAgo).length;

        let pick = { title: "Start a 25-minute focused study block", desc: "All urgent alerts are clear — build steady momentum in Focus Studio.", btn: "Start Focus →", view: "focus" };
        if (urgentJob) {
          pick = {
            title: `Application deadline: ${urgentJob.j.title} (${urgentJob.d === 0 ? "TODAY" : `${urgentJob.d}d left`})`,
            desc: "Review the official recruitment notification and verify submission before closing date.",
            btn: "Open Tracker →",
            view: "resources",
          };
        } else if (dueSrs > 0) {
          pick = {
            title: `Clear ${dueSrs} due SRS revision card(s) first`,
            desc: "Spaced repetition protects retention before taking on new chapters.",
            btn: "Open Revision →",
            view: "revision",
          };
        } else if (overdueTasks > 0) {
          pick = {
            title: `Finish ${overdueTasks} overdue study task(s)`,
            desc: "Reschedule or close pending tasks to keep your daily plan realistic.",
            btn: "Open Tasks →",
            view: "tasks",
          };
        } else if (urgentGoal) {
          pick = {
            title: `Personal goal due: ${urgentGoal.g.title}`,
            desc: `Progress ${urgentGoal.g.cur || 0}/${urgentGoal.g.target || 1} — ${urgentGoal.d === 0 ? "due today" : `${urgentGoal.d}d left`}.`,
            btn: "Open Success →",
            view: "success",
          };
        } else if (watchingCourse) {
          pick = {
            title: `Continue course: ${watchingCourse.title}`,
            desc: `${watchingCourse.subject || "Course"} • pick up right where you paused.`,
            btn: "Resume Course →",
            view: "videos",
          };
        } else if (recentMocksCount === 0) {
          pick = {
            title: "Log your weekly mock test or CBT drill",
            desc: "No mocks logged in the last 7 days — benchmark accuracy under a timer.",
            btn: "Open Mocks →",
            view: "mocks",
          };
        }
        naTitle.textContent = pick.title;
        naDesc.textContent = pick.desc;
        naBtn.textContent = pick.btn;
        naBtn.dataset.nextView = pick.view;
      }
    },

    renderExamManageList() {
      const el = document.getElementById("examManageList");
      if (!el) return;
      el.innerHTML = this.getExams()
        .map(
          (ex) => `
          <div class="sync-log-item">
            <span><strong>${esc(ex.name)}</strong> • ${esc(ex.date)}</span>
            <button type="button" class="icon-btn danger" data-exam-del="${esc(ex.id)}" title="Delete">✕</button>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();

      document.getElementById("heroNextQuoteBtn")?.addEventListener("click", () => {
        quoteIdx = (quoteIdx + 1) % QUOTES.length;
        this.render();
      });

      document.getElementById("dashTodaySchedule")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-dash-start]");
        if (!btn) return;
        JobPrep.modules.focusTimer?.startWithMinutes(Number(btn.dataset.dashMin) || 25, btn.dataset.dashStart);
        JobPrep.navigation.switchView("focus");
      });

      document.getElementById("dashEdtechGrid")?.addEventListener("click", (e) => {
        const nav = e.target.closest("[data-dash-nav]");
        if (nav) JobPrep.navigation?.switchView(nav.dataset.dashNav);
      });

      document.getElementById("dashNextActionBtn")?.addEventListener("click", (e) => {
        const v = e.currentTarget.dataset.nextView;
        if (v) JobPrep.navigation?.switchView(v);
      });

      document.getElementById("dashDatePicker")?.addEventListener("change", (e) => {
        selectedDateISO = e.target.value || "";
        this.render();
      });

      document.getElementById("dashFocusFilter")?.addEventListener("change", (e) => {
        focusExamCat = e.target.value || "all";
        this.renderEdtechWidgets();
      });

      document.getElementById("manageExamsBtn")?.addEventListener("click", () => {
        this.renderExamManageList();
        JobPrep.components.openModal("examModal");
      });

      document.getElementById("examAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("examNameInput").value.trim();
        const date = document.getElementById("examDateInput").value;
        if (!name || !date) return;
        const list = this.getExams();
        list.push({ id: utils.uid("exam"), name, date });
        storage.setJSON(STORAGE_KEYS.exams, list);
        e.target.reset();
        this.renderExamManageList();
        this.render();
        JobPrep.components.showToast(`Added exam countdown: ${name}`, "success");
      });

      document.getElementById("examManageList")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-exam-del]");
        if (!del) return;
        const list = this.getExams().filter((x) => x.id !== del.dataset.examDel);
        storage.setJSON(STORAGE_KEYS.exams, list);
        this.renderExamManageList();
        this.render();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.dashboard = dashboard;
})();
