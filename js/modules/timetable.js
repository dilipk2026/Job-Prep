/**
 * js/modules/timetable.js — Full CRUD Weekly Timetable, Completion & Hours Tracking
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const MOCK_ROTATION = ["SSC CGL", "Banking", "Railways"];

  const CORE_SUBJECTS = {
    Monday: { title: "Arithmetic Quant", topics: "Percentage, Ratio, Profit & Loss, SI/CI, Time & Work" },
    Tuesday: { title: "Analytical Reasoning", topics: "Syllogisms, Inequalities, Blood Relations, Coding-Decoding" },
    Wednesday: { title: "English Language", topics: "Reading Comprehension, Cloze Test, Error Spotting" },
    Thursday: { title: "DI & Advanced Math", topics: "30m Banking DI + 30m SSC Geometry/Trig/Algebra" },
    Friday: { title: "Puzzles & Seating", topics: "Banking-level floor, box, linear & circular puzzles" },
    Saturday: { title: "General Science & Static GK", topics: "NCERT Science + Polity, History & Static GK" },
  };

  let activeDay = dateU.getDayName(new Date());
  let editingSlotId = null;
  let editingSlotDay = null;

  const timetable = {
    CORE_SUBJECTS,
    MOCK_ROTATION,

    getActiveDay() {
      return activeDay;
    },

    getSundayMockExam(sundayDate = new Date()) {
      const offset = Number(storage.get(STORAGE_KEYS.mockOffset, "0")) || 0;
      const weekNum = dateU.getISOWeekNumber(sundayDate);
      const idx = ((weekNum - 1 + offset) % MOCK_ROTATION.length + MOCK_ROTATION.length) % MOCK_ROTATION.length;
      return MOCK_ROTATION[idx];
    },

    getCustomSlotsMap() {
      return storage.getJSON(STORAGE_KEYS.customSlots, {}) || {};
    },

    getDoneMap() {
      return storage.getJSON(STORAGE_KEYS.baseSlotDone, {}) || {};
    },

    isSessionDone(dateISO, slotId) {
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${dateISO}`, []) || [];
      const linked = tasks.find((t) => t && (t.slotId === slotId || t.id === `sched_${slotId}`));
      if (linked) return Boolean(linked.completed);
      const map = this.getDoneMap();
      return Boolean(map[`${dateISO}__${slotId}`]);
    },

    toggleSessionDone(dayName, dateISO, slot) {
      const key = `${STORAGE_KEYS.tasksPrefix}${dateISO}`;
      let tasks = storage.getJSON(key, null);
      if (!Array.isArray(tasks)) tasks = [];

      let linked = tasks.find((t) => t && (t.slotId === slot.id || t.id === `sched_${slot.id}`));
      let nextDone;
      if (linked) {
        linked.completed = !linked.completed;
        nextDone = linked.completed;
      } else {
        nextDone = !this.isSessionDone(dateISO, slot.id);
        tasks.push({
          id: `sched_${slot.id}`,
          slotId: slot.id,
          text: slot.title,
          category: slot.category || "Core Subject",
          durationMin: Number(slot.durationMin) || 30,
          priority: "Medium",
          dueDate: dateISO,
          reminderTime: "",
          completed: nextDone,
          source: "schedule",
        });
      }
      storage.setJSON(key, tasks);

      const doneMap = this.getDoneMap();
      doneMap[`${dateISO}__${slot.id}`] = nextDone;
      storage.setJSON(STORAGE_KEYS.baseSlotDone, doneMap);

      if (nextDone) JobPrep.components.launchConfetti();
      JobPrep.components.showToast(
        nextDone ? `Session completed (${slot.durationMin}m)!` : "Session marked pending.",
        nextDone ? "success" : "info"
      );
      JobPrep.sync?.scheduleAutoSync(dateISO, dayName);
      JobPrep.emit("data:changed");
    },

    getBaseSchedule(dayName, dateObj = new Date()) {
      if (dayName === "Sunday") {
        const mockExam = this.getSundayMockExam(dateObj);
        return {
          totalMinutes: 360,
          label: "6h Power Schedule",
          focus: `Mock: ${mockExam}`,
          slots: [
            { id: "sun-1", timeRange: "0:00 – 2:00", durationMin: 120, category: "Mock Test", badge: "badge-amber", title: `Full-Length Mock (${mockExam}) & Analysis`, description: "Attempt under exam conditions and analyze every mistake." },
            { id: "sun-2", timeRange: "2:00 – 4:00", durationMin: 120, category: "Differentiators", badge: "badge-purple", title: "Exam-Specific Differentiators", description: "45m Adv. Math + 45m Bank Mains Puzzles/DI + 30m Science." },
            { id: "sun-3", timeRange: "4:00 – 6:00", durationMin: 120, category: "Consolidation", badge: "badge-emerald", title: "Weekly Revision & Consolidation", description: "60m Weekly CA quiz + 60m mistake notebook re-solving." },
          ],
        };
      }
      const core = CORE_SUBJECTS[dayName] || CORE_SUBJECTS.Monday;
      const isVocab = ["Monday", "Wednesday", "Friday"].includes(dayName);
      return {
        totalMinutes: 120,
        label: "2h Daily Schedule",
        focus: core.title,
        slots: [
          { id: `${dayName.toLowerCase()}-ca`, timeRange: "0:00 – 0:25", durationMin: 25, category: "Current Affairs", badge: "badge-cyan", title: "Daily Current Affairs & GK", description: "National news, govt schemes, banking & economy updates." },
          { id: `${dayName.toLowerCase()}-core`, timeRange: "0:25 – 1:25", durationMin: 60, category: "Core Subject", badge: "badge-purple", title: core.title, description: core.topics },
          { id: `${dayName.toLowerCase()}-speed`, timeRange: "1:25 – 1:50", durationMin: 25, category: "Custom", badge: "badge-amber", title: `Speed Math + ${isVocab ? "English Vocab" : "Science One-Liners"}`, description: "10m calculation drills + 15m rapid revision." },
          { id: `${dayName.toLowerCase()}-quiz`, timeRange: "1:50 – 2:00", durationMin: 10, category: "Mini-Quiz", badge: "badge-emerald", title: "Sectional Mini-Quiz", description: "Timed 10-minute rapid practice quiz on today's focus topic." },
        ],
      };
    },

    getScheduleForDay(dayName, dateObj = dateU.getDateForWeekday(dayName)) {
      const base = this.getBaseSchedule(dayName, dateObj);
      const custom = (this.getCustomSlotsMap()[dayName] || []).map((c) => ({
        ...c,
        isCustom: true,
        badge: c.category === "Mock Test" ? "badge-amber" : (c.category === "Current Affairs" ? "badge-cyan" : "badge-blue"),
      }));
      const slots = [...base.slots, ...custom];
      const totalMinutes = slots.reduce((s, x) => s + (Number(x.durationMin) || 0), 0);
      return { ...base, slots, totalMinutes };
    },

    renderDayStrip() {
      const el = document.getElementById("timetableDayStrip");
      if (!el) return;
      const todayName = dateU.getDayName(new Date());
      el.innerHTML = dateU.DAYS.map((day) => {
        const dt = dateU.getDateForWeekday(day);
        return `
          <button type="button" class="day-pill${day === activeDay ? " is-active" : ""}" data-tt-day="${day}">
            <span class="day-pill-name">${day.slice(0, 3)}${day === todayName ? " •" : ""}</span>
            <span class="day-pill-date">${dt.getDate()} ${dt.toLocaleString([], { month: "short" })}</span>
          </button>`;
      }).join("");
    },

    renderActiveDay() {
      const list = document.getElementById("timetableDailyList");
      const head = document.getElementById("timetableActiveHeading");
      const sub = document.getElementById("timetableActiveMeta");
      const dateObj = dateU.getDateForWeekday(activeDay);
      const dateISO = dateU.formatDateISO(dateObj);
      const sched = this.getScheduleForDay(activeDay, dateObj);

      let completedMin = 0;
      sched.slots.forEach((s) => {
        if (this.isSessionDone(dateISO, s.id)) completedMin += Number(s.durationMin) || 0;
      });

      if (head) head.textContent = `${activeDay} Study Plan`;
      if (sub) {
        sub.textContent = `${dateU.formatPrettyDate(dateObj)} • ${dateU.formatDurationLabel(completedMin)} / ${dateU.formatDurationLabel(sched.totalMinutes)} completed • ${sched.focus}`;
      }

      if (!list) return;
      list.innerHTML = sched.slots
        .map((s) => {
          const done = this.isSessionDone(dateISO, s.id);
          return `
            <div class="schedule-row${done ? " is-done" : ""}">
              <input type="checkbox" class="task-check" data-tt-toggle="${esc(s.id)}" ${done ? "checked" : ""} aria-label="Mark session complete" />
              <div class="schedule-row-main">
                <div class="schedule-row-title">${esc(s.title)}</div>
                <div class="schedule-row-meta">
                  <span class="badge ${s.badge || "badge-purple"}">${esc(s.category || "Session")}</span>
                  <span>${esc(s.timeRange || "Flexible")}</span>
                  <span>${Number(s.durationMin) || 30} min</span>
                  ${done ? `<span class="badge badge-emerald">Completed</span>` : ""}
                </div>
                ${s.description ? `<p class="field-hint" style="margin-top:4px;">${esc(s.description)}</p>` : ""}
              </div>
              <div class="task-actions">
                <button type="button" class="btn btn-primary btn-sm" data-tt-start="${esc(s.title)}" data-tt-min="${Number(s.durationMin) || 25}">Start</button>
                ${s.isCustom ? `
                  <button type="button" class="icon-btn" title="Edit session" data-tt-edit="${esc(s.id)}">✎</button>
                  <button type="button" class="icon-btn danger" title="Delete session" data-tt-del="${esc(s.id)}">✕</button>
                ` : ""}
              </div>
            </div>`;
        })
        .join("");
    },

    renderWeeklyGrid() {
      const grid = document.getElementById("timetableWeekGrid");
      if (!grid) return;
      const todayName = dateU.getDayName(new Date());
      grid.innerHTML = dateU.DAYS.map((day) => {
        const dt = dateU.getDateForWeekday(day);
        const iso = dateU.formatDateISO(dt);
        const sched = this.getScheduleForDay(day, dt);
        const doneCount = sched.slots.filter((s) => this.isSessionDone(iso, s.id)).length;
        return `
          <div class="week-day-col${day === todayName ? " is-today" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${day}</strong>
              <span class="badge ${day === todayName ? "badge-cyan" : "badge-slate"}">${doneCount}/${sched.slots.length} • ${dateU.formatDurationLabel(sched.totalMinutes)}</span>
            </div>
            ${sched.slots
              .map(
                (s) => `
                <div class="week-slot-chip" data-cat="${esc(s.category)}" style="${this.isSessionDone(iso, s.id) ? "opacity:0.55;text-decoration:line-through;" : ""}">
                  <div style="font-weight:600;">${esc(s.title)}</div>
                  <div class="text-muted">${esc(s.timeRange)} • ${s.durationMin}m</div>
                </div>`
              )
              .join("")}
          </div>`;
      }).join("");
    },

    render() {
      this.renderDayStrip();
      this.renderActiveDay();
      this.renderWeeklyGrid();
    },

    openSessionModal(slot = null) {
      editingSlotId = slot ? slot.id : null;
      editingSlotDay = slot ? activeDay : null;
      document.getElementById("sessionModalTitle").textContent = slot ? "Edit Study Session" : "Add Study Session";
      document.getElementById("sessionTitleInput").value = slot ? slot.title : "";
      document.getElementById("sessionDaySelect").value = activeDay;
      document.getElementById("sessionTimeInput").value = slot ? slot.timeRange : "20:00 – 20:45";
      document.getElementById("sessionDurationInput").value = slot ? slot.durationMin : 45;
      document.getElementById("sessionCategorySelect").value = slot ? slot.category : "Core Subject";
      document.getElementById("sessionDescInput").value = slot ? (slot.description || "") : "";
      JobPrep.components.openModal("sessionModal");
    },

    init() {
      this.render();

      document.getElementById("timetableDayStrip")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-tt-day]");
        if (!btn) return;
        activeDay = btn.dataset.ttDay;
        this.render();
      });

      document.getElementById("addSessionBtn")?.addEventListener("click", () => this.openSessionModal(null));
      document.getElementById("rotateSundayMockBtn")?.addEventListener("click", () => {
        const offset = Number(storage.get(STORAGE_KEYS.mockOffset, "0")) || 0;
        storage.set(STORAGE_KEYS.mockOffset, String((offset + 1) % MOCK_ROTATION.length));
        JobPrep.emit("data:changed");
        JobPrep.components.showToast(`Sunday mock rotated to ${this.getSundayMockExam()}`, "success");
      });

      document.getElementById("timetableDailyList")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-tt-toggle]");
        if (!cb) return;
        const dateObj = dateU.getDateForWeekday(activeDay);
        const dateISO = dateU.formatDateISO(dateObj);
        const sched = this.getScheduleForDay(activeDay, dateObj);
        const slot = sched.slots.find((s) => s.id === cb.dataset.ttToggle);
        if (slot) this.toggleSessionDone(activeDay, dateISO, slot);
      });

      document.getElementById("timetableDailyList")?.addEventListener("click", (e) => {
        const startBtn = e.target.closest("[data-tt-start]");
        if (startBtn) {
          JobPrep.modules.focusTimer?.startWithMinutes(Number(startBtn.dataset.ttMin) || 25, startBtn.dataset.ttStart);
          JobPrep.navigation.switchView("focus");
          return;
        }
        const editBtn = e.target.closest("[data-tt-edit]");
        if (editBtn) {
          const map = this.getCustomSlotsMap();
          const slot = (map[activeDay] || []).find((x) => x.id === editBtn.dataset.ttEdit);
          if (slot) this.openSessionModal(slot);
          return;
        }
        const delBtn = e.target.closest("[data-tt-del]");
        if (delBtn) {
          const map = this.getCustomSlotsMap();
          map[activeDay] = (map[activeDay] || []).filter((x) => x.id !== delBtn.dataset.ttDel);
          storage.setJSON(STORAGE_KEYS.customSlots, map);
          JobPrep.sync?.syncAppState({ silent: true });
          JobPrep.emit("data:changed");
          JobPrep.components.showToast("Custom session removed.", "info");
        }
      });

      document.getElementById("sessionForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const day = document.getElementById("sessionDaySelect").value;
        const entry = {
          id: editingSlotId || utils.uid("slot"),
          title: document.getElementById("sessionTitleInput").value.trim(),
          timeRange: document.getElementById("sessionTimeInput").value.trim() || "Flexible",
          durationMin: Math.max(5, Number(document.getElementById("sessionDurationInput").value) || 30),
          category: document.getElementById("sessionCategorySelect").value,
          description: document.getElementById("sessionDescInput").value.trim(),
        };
        if (!entry.title) return;
        const map = this.getCustomSlotsMap();
        if (editingSlotId && editingSlotDay && editingSlotDay !== day) {
          map[editingSlotDay] = (map[editingSlotDay] || []).filter((x) => x.id !== editingSlotId);
        }
        const list = Array.isArray(map[day]) ? map[day] : [];
        const idx = list.findIndex((x) => x.id === entry.id);
        if (idx >= 0) list[idx] = entry;
        else list.push(entry);
        map[day] = list;
        storage.setJSON(STORAGE_KEYS.customSlots, map);
        editingSlotId = null;
        editingSlotDay = null;
        activeDay = day;
        JobPrep.components.closeModal("sessionModal");
        JobPrep.sync?.syncAppState({ silent: true });
        JobPrep.emit("data:changed");
        JobPrep.components.showToast(`Session saved to ${day}!`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.timetable = timetable;
})();
