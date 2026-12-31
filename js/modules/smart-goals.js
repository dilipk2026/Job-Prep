/**
 * js/modules/smart-goals.js — Configurable Smart Daily Goals (Study, Tasks & Revision)
 * Strictly computed from live LocalStorage data — zero fabricated targets or progress.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DEFAULTS = { studyMins: 120, tasksCount: 5, revCount: 10 };

  const smartGoals = {
    getTargets() {
      const saved = storage.getJSON(STORAGE_KEYS.dailyGoals, null);
      if (!saved || typeof saved !== "object") return { ...DEFAULTS };
      return {
        studyMins: Math.max(15, Math.min(840, Number(saved.studyMins) || DEFAULTS.studyMins)),
        tasksCount: Math.max(1, Math.min(50, Number(saved.tasksCount) || DEFAULTS.tasksCount)),
        revCount: Math.max(1, Math.min(100, Number(saved.revCount) || DEFAULTS.revCount)),
      };
    },

    computeToday() {
      const todayISO = utils.date.formatDateISO(new Date());
      const mins = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${todayISO}`, "0")) || 0);
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []);
      const doneTasks = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
      const revHist = storage.getJSON(STORAGE_KEYS.srsHistory, []);
      const doneRev = Array.isArray(revHist) ? revHist.filter((r) => r && r.date === todayISO).length : 0;
      const targets = this.getTargets();
      return {
        targets,
        rows: [
          { label: "Study Time", done: mins, target: targets.studyMins, unit: "m", cls: "cyan" },
          { label: "Tasks Completed", done: doneTasks, target: targets.tasksCount, unit: "", cls: "emerald" },
          { label: "SRS Revisions", done: doneRev, target: targets.revCount, unit: "", cls: "purple" },
        ],
      };
    },

    render() {
      const list = document.getElementById("smartGoalsBars");
      const badge = document.getElementById("smartGoalsSummary");
      const { targets, rows } = this.computeToday();

      const setIn = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = String(v); };
      setIn("sgStudyMinsInput", targets.studyMins);
      setIn("sgTasksCountInput", targets.tasksCount);
      setIn("sgRevCountInput", targets.revCount);

      const hit = rows.filter((r) => r.done >= r.target).length;
      if (badge) {
        badge.textContent = `${hit} / ${rows.length} Goals Met`;
        badge.className = `badge ${hit === rows.length ? "badge-emerald" : "badge-cyan"}`;
      }
      if (!list) return;
      list.innerHTML = rows
        .map((r) => {
          const pct = Math.min(100, Math.round((r.done / r.target) * 100));
          return `
            <div class="subject-perf-row">
              <div class="subject-perf-meta">
                <span>${esc(r.label)}</span>
                <span class="text-muted">${r.done}${r.unit} / ${r.target}${r.unit} (${pct}%)</span>
              </div>
              <div class="progress-track"><div class="progress-fill ${r.cls}" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join("");
    },

    init() {
      this.render();
      document.getElementById("smartGoalsForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const next = {
          studyMins: Math.max(15, Math.min(840, Number(document.getElementById("sgStudyMinsInput")?.value) || DEFAULTS.studyMins)),
          tasksCount: Math.max(1, Math.min(50, Number(document.getElementById("sgTasksCountInput")?.value) || DEFAULTS.tasksCount)),
          revCount: Math.max(1, Math.min(100, Number(document.getElementById("sgRevCountInput")?.value) || DEFAULTS.revCount)),
        };
        storage.setJSON(STORAGE_KEYS.dailyGoals, next);
        this.render();
        JobPrep.components.showToast("Daily goal targets updated!", "success");
      });

      const srsPreset = document.getElementById("srsPresetSelect");
      if (srsPreset && JobPrep.modules.revision) {
        const cur = JobPrep.modules.revision.getStages().join(",");
        srsPreset.value = ["1,3,7,21", "1,2,5,14", "2,5,10,30"].includes(cur) ? cur : "custom";
        const custIn = document.getElementById("srsCustomInput");
        if (custIn) custIn.value = cur;
      }
      document.getElementById("srsSaveScheduleBtn")?.addEventListener("click", () => {
        if (!JobPrep.modules.revision) return;
        const preset = document.getElementById("srsPresetSelect")?.value || "1,3,7,21";
        const raw = preset === "custom" ? (document.getElementById("srsCustomInput")?.value || "1,3,7,21") : preset;
        const saved = JobPrep.modules.revision.setStages(raw);
        const custIn = document.getElementById("srsCustomInput");
        if (custIn) custIn.value = saved.join(",");
        JobPrep.components.showToast(`SRS intervals updated: ${saved.join("–")} days.`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.smartGoals = smartGoals;
})();
