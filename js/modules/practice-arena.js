/**
 * js/modules/practice-arena.js — Unified Practice Arena Hub & Quiz History
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const practiceArena = {
    getHistory() {
      const h = storage.getJSON(STORAGE_KEYS.quizHistory, []);
      return Array.isArray(h) ? h : [];
    },

    logAttempt({ mode, score, maxScore, accuracy }) {
      const list = this.getHistory();
      list.unshift({
        id: utils.uid("qz"),
        date: utils.date.formatDateISO(new Date()),
        time: utils.date.formatShortTime(new Date()),
        mode,
        score,
        maxScore,
        accuracy,
      });
      storage.setJSON(STORAGE_KEYS.quizHistory, list.slice(0, 30));
      this.render();
    },

    render() {
      const el = document.getElementById("arenaHistoryList");
      if (!el) return;
      const hist = this.getHistory();
      el.innerHTML = hist.length
        ? hist
            .slice(0, 10)
            .map(
              (h) => `
              <div class="sync-log-item">
                <span><strong>${esc(h.mode)}</strong> <span class="text-muted">• ${esc(h.date)} ${esc(h.time)}</span></span>
                <span class="badge ${h.accuracy >= 70 ? "badge-emerald" : "badge-amber"}">${h.score}/${h.maxScore} (${h.accuracy}%)</span>
              </div>`
            )
            .join("")
        : `<div class="empty-state">Complete a CBT Timed Quiz, Daily CA Quiz, or Speed Math drill to track practice scores here.</div>`;
    },

    init() {
      this.render();
      document.getElementById("arenaLaunchCbtBtn")?.addEventListener("click", () => JobPrep.modules.cbtQuiz?.launch());
      document.getElementById("arenaLaunchCaQuizBtn")?.addEventListener("click", () => JobPrep.modules.currentAffairs?.startQuiz());
      document.getElementById("arenaLaunchSpeedBtn")?.addEventListener("click", () => {
        JobPrep.navigation.switchView("speed-math");
        JobPrep.modules.speedMath?.start();
      });
      document.getElementById("arenaLaunchFcBtn")?.addEventListener("click", () => JobPrep.navigation.switchView("flashcards"));
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.practiceArena = practiceArena;
})();
