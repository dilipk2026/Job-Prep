/**
 * js/modules/study-planner.js — Personalised Non-Overlapping Daily Study Planner
 * Generates balanced sessions with breaks, prioritizes overdue SRS, and NEVER
 * overwrites the existing timetable without explicit confirmation.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatMinClock(totalMin) {
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    return `${pad2(h)}:${pad2(m)}`;
  }

  const DEFAULT_ROUTINE = [
    { id: "rt_math", subject: "Mathematics", category: "Core Subject", minutes: 40 },
    { id: "rt_reason", subject: "Reasoning", category: "Core Subject", minutes: 30 },
    { id: "rt_lang", subject: "English / Hindi", category: "Core Subject", minutes: 25 },
    { id: "rt_gk", subject: "GK / GS", category: "Current Affairs", minutes: 35 },
    { id: "rt_state", subject: "State / UP GK", category: "Custom", minutes: 15 },
    { id: "rt_mcq", subject: "MCQ Practice", category: "Mini-Quiz", minutes: 20 },
  ];

  const studyPlanner = {
    getRoutine() {
      const saved = storage.getJSON("examTracker_plannerRoutine_v19", null);
      return Array.isArray(saved) && saved.length ? saved : DEFAULT_ROUTINE.map((x) => ({ ...x }));
    },

    saveRoutine(list) {
      storage.setJSON("examTracker_plannerRoutine_v19", list);
    },

    renderKpis() {
      const routineMins = this.getRoutine().reduce((s, r) => s + (Math.max(0, Number(r.minutes) || 0)), 0);
      const todayISO = utils.date.formatDateISO(new Date());
      const focusMins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${todayISO}`, "0")) || 0);
      const rem = Math.max(0, routineMins - focusMins);
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []) || [];
      const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
      const total = Array.isArray(tasks) ? tasks.length : 0;
      const pct = total ? Math.round((done / total) * 100) : (routineMins ? Math.min(100, Math.round((focusMins / routineMins) * 100)) : 0);
      const streak = JobPrep.modules.analytics ? JobPrep.modules.analytics.getStreak() : 0;
      const dueRev = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
      const sylMap = storage.getJSON(STORAGE_KEYS.examSyllabus, {}) || {};
      let sylDone = 0;
      Object.values(sylMap).forEach((entry) => {
        if (entry && typeof entry === "object") sylDone += Object.keys(entry).filter((k) => entry[k]).length;
      });
      const exams = JobPrep.modules.myExams?.getExams?.() || [];
      let sylTotal = 0;
      exams.forEach((ex) => Object.values(ex.syllabus || {}).forEach((arr) => { sylTotal += arr.length; }));
      const sylPct = sylTotal ? Math.round((sylDone / sylTotal) * 100) : 0;
      const mocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).length;

      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      set("plnKpiTime", `${focusMins}m / ${routineMins}m`);
      set("plnKpiRemaining", rem > 0 ? `${rem}m remaining today` : "Daily time target reached!");
      set("plnKpiPct", `${pct}%`);
      set("plnKpiTasks", `${Math.max(0, total - done)} pending task(s)`);
      set("plnKpiStreak", `${streak}d`);
      set("plnKpiRev", `${dueRev} revision(s) due`);
      set("plnKpiSyllabus", `${sylPct}%`);
      set("plnKpiNextMock", mocks ? `${mocks} mock(s) logged` : "Log mocks to track");
    },

    renderRoutine() {
      const box = document.getElementById("plannerRoutineInputs");
      const totalEl = document.getElementById("plannerRoutineTotal");
      if (!box) return;
      const list = this.getRoutine();
      const total = list.reduce((s, r) => s + Math.max(0, Number(r.minutes) || 0), 0);
      if (totalEl) {
        const hrs = Math.floor(total / 60);
        const mins = total % 60;
        totalEl.textContent = `Total daily study time: ${total} min (${hrs}h ${mins}m)`;
      }
      box.innerHTML = list
        .map(
          (r) => `
          <div class="field">
            <label class="field-label" for="${esc(r.id)}">${esc(r.subject)} (min)</label>
            <input type="number" min="0" max="360" step="5" class="input" id="${esc(r.id)}" data-rt-id="${esc(r.id)}" value="${Math.max(0, Number(r.minutes) || 0)}" />
          </div>`
        )
        .join("");
    },

    getSavedPlan() {
      const p = storage.getJSON(STORAGE_KEYS.savedPlan, []);
      return Array.isArray(p) ? p : [];
    },

    savePlan(blocks) {
      storage.setJSON(STORAGE_KEYS.savedPlan, blocks);
      this.render();
    },

    generatePlan({ hours = 3, startHour = 9, prioritySubject = "Quant", targetExam = "SSC CGL", level = "Beginner" }) {
      let remaining = Math.max(30, Math.round(Number(hours) * 60));
      let cursor = Math.round(Number(startHour) * 60);
      const blocks = [];
      const coreDur = level === "Advanced" ? 60 : (level === "Intermediate" ? 50 : 40);

      const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { overdueCount: 0, dueTodayCount: 0 };
      const weakTopics = (JobPrep.modules.performanceAnalysis?.classifyTopics() || [])
        .filter((t) => t.level === "critical" || t.level === "improve")
        .map((t) => t.subject);

      const queue = [];

      // 1. Overdue revision always comes first
      if (rev.overdueCount > 0 || rev.dueTodayCount > 0) {
        queue.push({ title: `SRS Revision (${rev.overdueCount + rev.dueTodayCount} due)`, category: "Revision", durationMin: Math.min(40, remaining) });
      }

      // 2. Priority subject block
      queue.push({ title: `${prioritySubject} ${level === "Beginner" ? "Foundation" : "Deep Practice"} (${targetExam})`, category: "Core Subject", durationMin: coreDur });

      // 3. Weak subject block(s)
      weakTopics.filter((s) => s !== prioritySubject).slice(0, 2).forEach((subj) => {
        queue.push({ title: `Weak Area Focus: ${subj}`, category: "Custom", durationMin: 40 });
      });

      // 4. Current affairs & rapid quiz wrap-up
      queue.push({ title: "Daily Current Affairs Digest", category: "Current Affairs", durationMin: 25 });
      queue.push({ title: "Timed Sectional Mini-Quiz & Mistake Log", category: "Mini-Quiz", durationMin: 25 });

      let qIdx = 0;
      while (remaining >= 20 && qIdx < queue.length * 2) {
        const template = queue[qIdx % queue.length];
        qIdx += 1;
        const dur = Math.min(template.durationMin, remaining);
        if (dur < 15) break;

        blocks.push({
          id: utils.uid("plan"),
          title: template.title,
          category: template.category,
          timeRange: `${formatMinClock(cursor)} – ${formatMinClock(cursor + dur)}`,
          durationMin: dur,
          isBreak: false,
        });
        cursor += dur;
        remaining -= dur;

        if (remaining >= 25) {
          const brk = remaining >= 60 ? 10 : 5;
          blocks.push({
            id: utils.uid("brk"),
            title: "Short Recharge Break",
            category: "Break",
            timeRange: `${formatMinClock(cursor)} – ${formatMinClock(cursor + brk)}`,
            durationMin: brk,
            isBreak: true,
          });
          cursor += brk;
          remaining -= brk;
        }
      }

      return blocks;
    },

    render() {
      this.renderKpis();
      this.renderRoutine();
      const el = document.getElementById("plannerOutputList");
      const metaEl = document.getElementById("plannerSummaryMeta");
      const plan = this.getSavedPlan();
      const applyBtn = document.getElementById("plannerApplyBtn");

      if (applyBtn) applyBtn.disabled = plan.filter((b) => !b.isBreak).length === 0;

      if (metaEl) {
        const studyMins = plan.filter((b) => !b.isBreak).reduce((s, b) => s + (Number(b.durationMin) || 0), 0);
        metaEl.textContent = plan.length
          ? `${plan.filter((b) => !b.isBreak).length} study blocks • ${utils.date.formatDurationLabel(studyMins)} total study`
          : "Configure your hours & priority above to generate a balanced plan.";
      }

      if (!el) return;
      if (plan.length === 0) {
        el.innerHTML = `<div class="empty-state">No generated plan yet. Click <strong>Generate Daily Plan</strong> above.</div>`;
        return;
      }

      el.innerHTML = plan
        .map(
          (b) => `
          <div class="planner-block${b.isBreak ? " is-break" : ""}">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="planner-time">${esc(b.timeRange)}</span>
                <strong>${esc(b.title)}</strong>
              </div>
              <div class="field-hint">${esc(b.category)} • ${Number(b.durationMin)}m</div>
            </div>
            <button type="button" class="icon-btn danger" data-plan-del="${esc(b.id)}" title="Remove block">✕</button>
          </div>`
        )
        .join("");
    },

    async applyToTimetableWithConfirm() {
      const studyBlocks = this.getSavedPlan().filter((b) => !b.isBreak);
      if (studyBlocks.length === 0) return;
      const dayName = utils.date.getDayName(new Date());
      const ok = await JobPrep.components.confirmModal({
        title: "Apply Plan to Timetable?",
        message: `Add ${studyBlocks.length} planned study block(s) to ${dayName} in My Timetable? Your existing sessions will be preserved.`,
        confirmLabel: "Add Blocks",
      });
      if (!ok) return;

      const map = storage.getJSON(STORAGE_KEYS.customSlots, {}) || {};
      const existing = Array.isArray(map[dayName]) ? map[dayName] : [];
      studyBlocks.forEach((b) => {
        existing.push({
          id: utils.uid("slot"),
          title: b.title,
          timeRange: b.timeRange,
          durationMin: b.durationMin,
          category: b.category === "Revision" ? "Custom" : b.category,
          description: "Added from Personalised Daily Planner",
        });
      });
      map[dayName] = existing;
      storage.setJSON(STORAGE_KEYS.customSlots, map);
      JobPrep.sync?.syncAppState({ silent: true });
      JobPrep.emit("data:changed");
      JobPrep.components.showToast(`Added ${studyBlocks.length} blocks to ${dayName} timetable!`, "success");
    },

    _calOffset: 0,

    renderMonthlyCalendar() {
      const grid = document.getElementById("plannerMonthlyCal");
      const label = document.getElementById("plannerCalMonthLabel");
      if (!grid) return;
      const now = new Date();
      const target = new Date(now.getFullYear(), now.getMonth() + this._calOffset, 1);
      const year = target.getFullYear();
      const month = target.getMonth();
      if (label) label.textContent = target.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const todayISO = utils.date.formatDateISO(now);
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []) || [];
      const mockDates = new Set(mocks.map((m) => m && m.date).filter(Boolean));
      const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

      let html = dows.map((d) => `<div class="field-label" style="text-align:center;padding:4px 0;">${d}</div>`).join("");
      for (let i = 0; i < firstDay; i += 1) html += `<div></div>`;

      for (let day = 1; day <= daysInMonth; day += 1) {
        const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const mins = Number(storage.get(`${STORAGE_KEYS.focusPrefix}${iso}`, "0")) || 0;
        const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${iso}`, []);
        const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
        const hasMock = mockDates.has(iso);
        const isToday = iso === todayISO;
        const active = mins > 0 || done > 0 || hasMock;
        html += `<div class="glass-sub" style="padding:7px;min-height:60px;font-size:0.75rem;${isToday ? "border-color:var(--accent-cyan);box-shadow:0 0 12px -4px rgba(34,211,238,0.5);" : (active ? "border-color:rgba(139,92,246,0.35);" : "")}">
          <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${day}</strong>${hasMock ? `<span style="color:var(--amber-text);" title="Mock logged">●</span>` : ""}</div>
          ${mins > 0 ? `<div class="field-hint" style="font-size:0.68rem;">${mins}m</div>` : ""}
          ${done > 0 ? `<div style="font-size:0.68rem;color:var(--emerald-text);">${done} ✓</div>` : ""}
        </div>`;
      }
      grid.innerHTML = html;
    },

    init() {
      this.render();
      this.renderMonthlyCalendar();

      document.getElementById("plannerCalPrevBtn")?.addEventListener("click", () => {
        this._calOffset -= 1;
        this.renderMonthlyCalendar();
      });
      document.getElementById("plannerCalNextBtn")?.addEventListener("click", () => {
        this._calOffset += 1;
        this.renderMonthlyCalendar();
      });
      JobPrep.on("data:changed", () => { this.renderMonthlyCalendar(); this.renderKpis(); });

      document.getElementById("plannerRoutineInputs")?.addEventListener("input", utils.debounce((e) => {
        const inp = e.target.closest("[data-rt-id]");
        if (!inp) return;
        const list = this.getRoutine();
        const item = list.find((x) => x.id === inp.dataset.rtId);
        if (!item) return;
        item.minutes = Math.max(0, Math.min(360, Number(inp.value) || 0));
        this.saveRoutine(list);
        this.renderKpis();
        const total = list.reduce((s, r) => s + Math.max(0, Number(r.minutes) || 0), 0);
        const totalEl = document.getElementById("plannerRoutineTotal");
        if (totalEl) totalEl.textContent = `Total daily study time: ${total} min (${Math.floor(total / 60)}h ${total % 60}m)`;
      }, 150));

      document.getElementById("plannerRoutineResetBtn")?.addEventListener("click", () => {
        this.saveRoutine(DEFAULT_ROUTINE.map((x) => ({ ...x })));
        this.renderRoutine();
        this.renderKpis();
        JobPrep.components.showToast("Reset to default beginner 165m routine.", "info");
      });

      document.getElementById("plannerRoutineGenerateBtn")?.addEventListener("click", () => {
        const startHour = Number(document.getElementById("planStartHourInput")?.value) || 9;
        let cursor = startHour * 60;
        const blocks = [];
        this.getRoutine().forEach((r) => {
          const dur = Math.max(0, Number(r.minutes) || 0);
          if (dur <= 0) return;
          blocks.push({
            id: utils.uid("plan"),
            title: `${r.subject} Study Session`,
            category: r.category || "Core Subject",
            timeRange: `${formatMinClock(cursor)} – ${formatMinClock(cursor + dur)}`,
            durationMin: dur,
            isBreak: false,
          });
          cursor += dur;
        });
        this.savePlan(blocks);
        JobPrep.components.showToast(`Built ${blocks.length}-block plan from your custom routine!`, "success");
      });

      document.getElementById("plannerForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const plan = this.generatePlan({
          hours: document.getElementById("planHoursInput").value,
          startHour: document.getElementById("planStartHourInput").value,
          prioritySubject: document.getElementById("planPrioritySelect").value,
          targetExam: document.getElementById("planExamSelect").value,
          level: document.getElementById("planLevelSelect")?.value || "Beginner",
        });
        this.savePlan(plan);
        JobPrep.components.showToast("Generated non-overlapping daily study plan!", "success");
      });

      document.getElementById("plannerOutputList")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-plan-del]");
        if (!del) return;
        this.savePlan(this.getSavedPlan().filter((b) => b.id !== del.dataset.planDel));
      });

      document.getElementById("plannerApplyBtn")?.addEventListener("click", () => this.applyToTimetableWithConfirm());
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studyPlanner = studyPlanner;
})();
