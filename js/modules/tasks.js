/**
 * js/modules/tasks.js — Full CRUD Task Manager with Edit, Search, Overdue & Habits
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  let filter = "all";
  let searchQuery = "";
  let editingTaskId = null;

  const tasksModule = {
    getTodayISO() {
      return dateU.formatDateISO(new Date());
    },

    ensureTodayTasks() {
      const todayISO = this.getTodayISO();
      const key = `${STORAGE_KEYS.tasksPrefix}${todayISO}`;
      let list = storage.getJSON(key, null);
      if (!Array.isArray(list) || list.length === 0) {
        const dayName = dateU.getDayName(new Date());
        const sched = JobPrep.modules.timetable.getBaseSchedule(dayName, new Date());
        list = sched.slots.map((slot) => ({
          id: `sched_${slot.id}`,
          slotId: slot.id,
          text: slot.title,
          category: slot.category,
          durationMin: slot.durationMin,
          priority: slot.category === "Core Subject" || slot.category === "Mock Test" ? "High" : "Medium",
          dueDate: todayISO,
          reminderTime: "",
          completed: false,
          source: "schedule",
        }));
        storage.setJSON(key, list);
      }
      return list;
    },

    getTasks() {
      return this.ensureTodayTasks();
    },

    isOverdue(task) {
      if (!task || task.completed || !task.dueDate) return false;
      return dateU.daysUntil(task.dueDate) < 0;
    },

    getOverdueCount() {
      const todayISO = this.getTodayISO();
      let count = 0;
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => {
        const dateISO = k.replace(STORAGE_KEYS.tasksPrefix, "");
        const list = storage.getJSON(k, []);
        if (!Array.isArray(list)) return;
        list.forEach((t) => {
          if (!t || t.completed) return;
          const due = t.dueDate || dateISO;
          if (due < todayISO) count += 1;
        });
      });
      return count;
    },

    saveTasks(list) {
      const todayISO = this.getTodayISO();
      storage.setJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, list);
      JobPrep.sync?.scheduleAutoSync(todayISO, dateU.getDayName(new Date()));
      JobPrep.emit("data:changed");
    },

    openModalForTask(task = null) {
      editingTaskId = task ? task.id : null;
      document.getElementById("taskModalTitle").textContent = task ? "Edit Study Task" : "Create Study Task";
      document.getElementById("taskTitleInput").value = task ? task.text : "";
      document.getElementById("taskPrioritySelect").value = task ? (task.priority || "Medium") : "Medium";
      document.getElementById("taskCategorySelect").value = task ? (task.category || "Quant") : "Quant";
      document.getElementById("taskDurationInput").value = task ? (task.durationMin || 25) : 30;
      document.getElementById("taskDueInput").value = task ? (task.dueDate || this.getTodayISO()) : this.getTodayISO();
      document.getElementById("taskReminderInput").value = task ? (task.reminderTime || "") : "";
      JobPrep.components.openModal("taskModal");
    },

    render() {
      const list = this.getTasks();
      const done = list.filter((t) => t && t.completed).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      const overdueTotal = this.getOverdueCount();

      const summaryEl = document.getElementById("tasksProgressLabel");
      const barEl = document.getElementById("tasksProgressBar");
      const overdueBadge = document.getElementById("tasksOverdueBadge");
      if (summaryEl) summaryEl.textContent = `${done} of ${list.length} completed (${pct}%)`;
      if (barEl) barEl.style.width = `${pct}%`;
      if (overdueBadge) {
        overdueBadge.textContent = `${overdueTotal} overdue`;
        overdueBadge.classList.toggle("hidden", overdueTotal === 0);
      }

      const q = searchQuery.trim().toLowerCase();
      const filtered = list.filter((t) => {
        if (!t) return false;
        if (q && !`${t.text} ${t.category || ""} ${t.priority || ""}`.toLowerCase().includes(q)) return false;
        if (filter === "pending") return !t.completed;
        if (filter === "completed") return t.completed;
        if (filter === "alarm") return Boolean(t.reminderTime);
        if (filter === "overdue") return this.isOverdue(t);
        return true;
      });

      const container = document.getElementById("studyTasksList");
      if (container) {
        if (filtered.length === 0) {
          container.innerHTML = `<div class="empty-state">No tasks match your filter/search. Click <strong>+ New Task</strong> to add one.</div>`;
        } else {
          container.innerHTML = filtered
            .map((t) => {
              const prio = t.priority || "Medium";
              const prioCls = prio === "High" ? "badge-rose" : (prio === "Low" ? "badge-cyan" : "badge-amber");
              const overdue = this.isOverdue(t);
              return `
                <div class="task-item${t.completed ? " is-completed" : ""}">
                  <input type="checkbox" class="task-check" data-task-toggle="${esc(t.id)}" ${t.completed ? "checked" : ""} aria-label="Mark task complete" />
                  <div class="task-body">
                    <div class="task-text">${esc(t.text)}</div>
                    <div class="task-meta">
                      <span class="badge ${prioCls}">${esc(prio)}</span>
                      ${t.category ? `<span class="badge badge-purple">${esc(t.category)}</span>` : ""}
                      ${t.durationMin ? `<span class="badge badge-slate">${Number(t.durationMin)}m</span>` : ""}
                      ${t.dueDate ? `<span class="badge ${overdue ? "badge-rose" : "badge-blue"}">${overdue ? "Overdue • " : "Due "}${esc(t.dueDate)}</span>` : ""}
                      ${t.reminderTime ? `<span class="badge badge-amber">🔔 ${esc(t.reminderTime)}</span>` : ""}
                    </div>
                  </div>
                  <div class="task-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-task-focus="${esc(t.id)}">Focus</button>
                    <button type="button" class="icon-btn" data-task-edit="${esc(t.id)}" title="Edit task">✎</button>
                    <button type="button" class="icon-btn danger" data-task-del="${esc(t.id)}" title="Delete task">✕</button>
                  </div>
                </div>`;
            })
            .join("");
        }
      }

      // Recurring habits
      const habits = storage.getJSON(STORAGE_KEYS.recurringHabits, []);
      const hEl = document.getElementById("habitsStrip");
      if (hEl) {
        if (!Array.isArray(habits) || habits.length === 0) {
          hEl.innerHTML = `<span class="field-hint">No daily habits yet — add recurring goals like "15m Vocab".</span>`;
        } else {
          hEl.innerHTML = habits
            .map(
              (h) => `
              <span class="habit-chip">
                <span>${esc(h.text || h)}</span>
                <button type="button" data-habit-del="${esc(h.id || "")}" aria-label="Remove habit">✕</button>
              </span>`
            )
            .join("");
        }
      }

      const notesEl = document.getElementById("studyNotesInput");
      if (notesEl && document.activeElement !== notesEl) {
        notesEl.value = storage.get(`${STORAGE_KEYS.notesPrefix}${this.getTodayISO()}`, "");
      }
    },

    init() {
      this.render();

      document.querySelectorAll("[data-task-filter]").forEach((chip) => {
        chip.addEventListener("click", () => {
          filter = chip.dataset.taskFilter;
          document.querySelectorAll("[data-task-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
          this.render();
        });
      });

      document.getElementById("tasksSearchInput")?.addEventListener("input", utils.debounce((e) => {
        searchQuery = e.target.value || "";
        this.render();
      }, 120));

      document.getElementById("openNewTaskModalBtn")?.addEventListener("click", () => this.openModalForTask(null));

      document.getElementById("newTaskForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = document.getElementById("taskTitleInput").value.trim();
        if (!text) return;
        const list = this.getTasks();
        const payload = {
          text,
          priority: document.getElementById("taskPrioritySelect").value,
          category: document.getElementById("taskCategorySelect").value,
          durationMin: Math.max(5, Number(document.getElementById("taskDurationInput").value) || 25),
          dueDate: document.getElementById("taskDueInput").value || this.getTodayISO(),
          reminderTime: document.getElementById("taskReminderInput").value || "",
        };

        if (editingTaskId) {
          const existing = list.find((t) => t.id === editingTaskId);
          if (existing) Object.assign(existing, payload);
          JobPrep.components.showToast("Task updated!", "success");
        } else {
          list.unshift({
            id: utils.uid("task"),
            ...payload,
            completed: false,
            source: "custom",
          });
          JobPrep.components.showToast("Task added to today's list!", "success");
        }
        editingTaskId = null;
        e.target.reset();
        JobPrep.components.closeModal("taskModal");
        this.saveTasks(list);
      });

      document.getElementById("studyTasksList")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-task-toggle]");
        if (!cb) return;
        const list = this.getTasks();
        const item = list.find((t) => t.id === cb.dataset.taskToggle);
        if (!item) return;
        item.completed = cb.checked;
        if (cb.checked) {
          JobPrep.components.launchConfetti();
          JobPrep.components.showToast("Task completed! +20 XP", "success");
        }
        this.saveTasks(list);
      });

      document.getElementById("studyTasksList")?.addEventListener("click", (e) => {
        const focusBtn = e.target.closest("[data-task-focus]");
        if (focusBtn) {
          const item = this.getTasks().find((t) => t.id === focusBtn.dataset.taskFocus);
          if (item) {
            JobPrep.modules.focusTimer?.startWithMinutes(item.durationMin || 25, item.text);
            JobPrep.navigation.switchView("focus");
          }
          return;
        }
        const editBtn = e.target.closest("[data-task-edit]");
        if (editBtn) {
          const item = this.getTasks().find((t) => t.id === editBtn.dataset.taskEdit);
          if (item) this.openModalForTask(item);
          return;
        }
        const delBtn = e.target.closest("[data-task-del]");
        if (delBtn) {
          this.saveTasks(this.getTasks().filter((t) => t.id !== delBtn.dataset.taskDel));
          JobPrep.components.showToast("Task deleted.", "info");
        }
      });

      document.getElementById("addHabitForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("habitInput");
        const val = input.value.trim();
        if (!val) return;
        const habits = storage.getJSON(STORAGE_KEYS.recurringHabits, []);
        habits.push({ id: utils.uid("hab"), text: val, days: "all" });
        storage.setJSON(STORAGE_KEYS.recurringHabits, habits);
        input.value = "";
        JobPrep.sync?.syncAppState({ silent: true });
        this.render();
        JobPrep.components.showToast("Daily habit saved!", "success");
      });

      document.getElementById("habitsStrip")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-habit-del]");
        if (!del) return;
        const habits = storage.getJSON(STORAGE_KEYS.recurringHabits, []).filter((h) => (h.id || "") !== del.dataset.habitDel);
        storage.setJSON(STORAGE_KEYS.recurringHabits, habits);
        JobPrep.sync?.syncAppState({ silent: true });
        this.render();
      });

      const notesEl = document.getElementById("studyNotesInput");
      if (notesEl) {
        notesEl.addEventListener("input", utils.debounce(() => {
          const todayISO = this.getTodayISO();
          storage.set(`${STORAGE_KEYS.notesPrefix}${todayISO}`, notesEl.value);
          JobPrep.sync?.scheduleAutoSync(todayISO, dateU.getDayName(new Date()));
        }, 400));
      }

      document.getElementById("sendNoteToFlashcardBtn")?.addEventListener("click", () => {
        const val = (notesEl ? notesEl.value : "").trim();
        if (!val) {
          JobPrep.components.showToast("Write a mistake or formula note first.", "warn");
          return;
        }
        const fInput = document.getElementById("srsFrontInput");
        if (fInput) fInput.value = val.slice(0, 140);
        JobPrep.navigation.switchView("revision");
        document.getElementById("srsBackInput")?.focus();
        JobPrep.components.showToast("Loaded note into Revision Hub!", "info");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.tasks = tasksModule;
})();
