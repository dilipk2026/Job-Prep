/**
 * js/modules/weak-areas.js — Weak-Topic Detection, Accuracy & Recommended Tasks
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const BASE_SUBJECTS = [
    "Quant",
    "Reasoning",
    "English",
    "General Awareness",
    "Current Affairs",
    "Science & Static GK",
    "Puzzles & DI",
  ];

  const weakAreas = {
    computeScores() {
      const counts = {};
      BASE_SUBJECTS.forEach((s) => { counts[s] = 0; });

      // Active SRS mistakes signal areas needing reinforcement
      (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((c) => {
        if (!c || c.mastered) return;
        const key = c.subject || "General Awareness";
        counts[key] = (counts[key] || 0) + (c.difficulty === "Hard" ? 3 : 2);
      });

      // Mock weak sections carry higher diagnostic weight
      (storage.getJSON(STORAGE_KEYS.mocks, []) || []).forEach((m) => {
        const w = String(m.weakSection || "").trim();
        if (w) counts[w] = (counts[w] || 0) + 3;
        if (m.accuracy != null && Number(m.accuracy) > 0 && Number(m.accuracy) < 70 && w) {
          counts[w] = (counts[w] || 0) + 2;
        }
      });

      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    },

    render() {
      const grid = document.getElementById("weakHeatmapGrid");
      const recEl = document.getElementById("weakRecommendationsList");
      const ranked = this.computeScores();

      if (grid) {
        grid.innerHTML = ranked
          .map(([subj, score]) => {
            const cls = score >= 6 ? "heat-high" : (score >= 3 ? "heat-med" : (score >= 1 ? "heat-low" : "heat-good"));
            const label = score >= 6 ? "High Priority" : (score >= 3 ? "Needs Practice" : (score >= 1 ? "Monitor" : "Strong"));
            const readiness = Math.max(15, 100 - score * 9);
            return `
              <div class="heatmap-tile ${cls}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>${esc(subj)}</strong>
                  <span class="badge badge-slate">${readiness}% est.</span>
                </div>
                <div class="field-hint">${label} • weakness weight ${score}</div>
                <div class="progress-track">
                  <div class="progress-fill ${score >= 6 ? "rose" : (score >= 3 ? "amber" : (score >= 1 ? "cyan" : "emerald"))}"
                    style="width:${Math.min(100, Math.max(14, score * 12))}%"></div>
                </div>
              </div>`;
          })
          .join("");
      }

      if (recEl) {
        const topWeak = ranked.filter(([, score]) => score > 0).slice(0, 4);
        if (topWeak.length === 0) {
          recEl.innerHTML = `<div class="empty-state">No weak topics flagged yet! Log mock weak sections or SRS mistakes to receive targeted recommendations.</div>`;
        } else {
          recEl.innerHTML = topWeak
            .map(
              ([subj, score]) => `
              <div class="schedule-row">
                <div class="schedule-row-main">
                  <div class="schedule-row-title">Targeted ${esc(subj)} Recovery Drill</div>
                  <div class="schedule-row-meta">
                    <span class="badge badge-rose">Weight ${score}</span>
                    <span>Suggested: 45m timed set + mistake notebook review</span>
                  </div>
                </div>
                <div class="task-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-weak-task="${esc(subj)}">+ Add Task</button>
                  <button type="button" class="btn btn-primary btn-sm" data-weak-focus="${esc(subj)}">Start 45m</button>
                </div>
              </div>`
            )
            .join("");
        }
      }
    },

    init() {
      this.render();
      document.getElementById("weakRecommendationsList")?.addEventListener("click", (e) => {
        const focusBtn = e.target.closest("[data-weak-focus]");
        if (focusBtn) {
          JobPrep.modules.focusTimer?.startWithMinutes(45, `${focusBtn.dataset.weakFocus} Drill`);
          JobPrep.navigation.switchView("focus");
          return;
        }
        const taskBtn = e.target.closest("[data-weak-task]");
        if (taskBtn && JobPrep.modules.tasks) {
          const subj = taskBtn.dataset.weakTask;
          const list = JobPrep.modules.tasks.getTasks();
          list.unshift({
            id: utils.uid("task"),
            text: `Targeted revision drill: ${subj} (45m)`,
            priority: "High",
            category: subj,
            durationMin: 45,
            dueDate: utils.date.formatDateISO(new Date()),
            reminderTime: "",
            completed: false,
            source: "recommendation",
          });
          JobPrep.modules.tasks.saveTasks(list);
          JobPrep.components.showToast(`Added "${subj}" drill to Study Tasks!`, "success");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.weakAreas = weakAreas;
})();
