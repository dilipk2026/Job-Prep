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

  const studyPlanner = {
    getSavedPlan() {
      const p = storage.getJSON(STORAGE_KEYS.savedPlan, []);
      return Array.isArray(p) ? p : [];
    },

    savePlan(blocks) {
      storage.setJSON(STORAGE_KEYS.savedPlan, blocks);
      this.render();
    },

    generatePlan({ hours = 3, startHour = 9, prioritySubject = "Quant", targetExam = "SSC CGL" }) {
      let remaining = Math.max(30, Math.round(Number(hours) * 60));
      let cursor = Math.round(Number(startHour) * 60);
      const blocks = [];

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
      queue.push({ title: `${prioritySubject} Deep Practice (${targetExam})`, category: "Core Subject", durationMin: 50 });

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
      JobPrep.on("data:changed", () => this.renderMonthlyCalendar());

      document.getElementById("plannerForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const plan = this.generatePlan({
          hours: document.getElementById("planHoursInput").value,
          startHour: document.getElementById("planStartHourInput").value,
          prioritySubject: document.getElementById("planPrioritySelect").value,
          targetExam: document.getElementById("planExamSelect").value,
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
