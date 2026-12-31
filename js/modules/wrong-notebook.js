/**
 * js/modules/wrong-notebook.js — Automatic Wrong Answer Notebook
 * Auto-captures incorrect answers from Full-Screen Mock Engine & CBT Quiz.
 * Tracks selected vs correct answers, explanations, repeated-mistake counts,
 * generates targeted revision tests, and converts mistakes directly to Flashcards/SRS.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  function loadAll() {
    const arr = storage.getJSON(STORAGE_KEYS.wrongNotebook, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveAll(arr) {
    storage.setJSON(STORAGE_KEYS.wrongNotebook, arr);
    JobPrep.emit("data:changed");
  }

  const wrongNotebook = {
    getAll: loadAll,

    record(entry) {
      if (!entry || !entry.question) return;
      const list = loadAll();
      const norm = String(entry.question).trim().toLowerCase();
      const existing = list.find((x) => String(x.question).trim().toLowerCase() === norm);
      if (existing) {
        existing.repeatCount = (Number(existing.repeatCount) || 1) + 1;
        existing.lastWrongAt = utils.date.formatDateISO(new Date());
        if (entry.selectedAnswer) existing.selectedAnswer = entry.selectedAnswer;
      } else {
        list.unshift({
          id: utils.uid("wn"),
          exam: entry.exam || "General",
          subject: entry.subject || "General",
          topic: entry.topic || "General",
          question: String(entry.question).trim(),
          options: Array.isArray(entry.options) ? entry.options : [],
          correctIndex: Number.isInteger(entry.correctIndex) ? entry.correctIndex : -1,
          selectedAnswer: entry.selectedAnswer || "",
          correctAnswer: entry.correctAnswer || "",
          explanation: entry.explanation || "",
          errorType: entry.errorType || "Concept Gap",
          repeatCount: 1,
          lastWrongAt: utils.date.formatDateISO(new Date()),
        });
      }
      saveAll(list.slice(0, 300));
    },

    recordBatch(entries = []) {
      if (!Array.isArray(entries) || entries.length === 0) return;
      entries.forEach((e) => this.record(e));
    },

    render() {
      const box = document.getElementById("wrongNotebookList");
      const badge = document.getElementById("wnCountBadge");
      const list = loadAll();
      if (badge) {
        const repeated = list.filter((x) => (Number(x.repeatCount) || 1) >= 2).length;
        badge.textContent = `${list.length} saved • ${repeated} repeated`;
      }
      if (!box) return;
      if (!list.length) {
        box.innerHTML = `<div class="empty-state">No wrong answers captured yet. Any incorrect question from the Full-Screen Mock Engine or CBT Quiz is automatically saved here.</div>`;
        return;
      }

      box.innerHTML = list
        .slice(0, 30)
        .map(
          (w) => `
          <div class="pyq-card">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
              <div class="task-meta">
                <span class="badge badge-purple">${esc(w.subject)}</span>
                <span class="badge badge-rose">Wrong ×${Number(w.repeatCount) || 1}</span>
                <span class="badge badge-slate">${esc(w.exam)} • ${esc(w.lastWrongAt)}</span>
              </div>
              <div class="task-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-wn-srs="${esc(w.id)}">→ Flashcard</button>
                <button type="button" class="icon-btn danger" data-wn-del="${esc(w.id)}" title="Remove">✕</button>
              </div>
            </div>
            <div style="font-weight:600;font-size:0.9rem;">${esc(w.question)}</div>
            <div class="field-hint">
              ${w.selectedAnswer ? `<span style="color:var(--rose-text);">Your Answer: ${esc(w.selectedAnswer)}</span> • ` : ""}
              ${w.correctAnswer ? `<span style="color:var(--emerald-text);">Correct: ${esc(w.correctAnswer)}</span>` : ""}
            </div>
            ${w.explanation ? `<div class="field-hint">Explanation: ${esc(w.explanation)}</div>` : ""}
          </div>`
        )
        .join("");
    },

    launchRevisionTest() {
      if (!loadAll().length) {
        JobPrep.components.showToast("Wrong Answer Notebook is empty.", "info");
        return;
      }
      JobPrep.modules.mockEngine?.launch("wrong", 8, "none");
    },

    init() {
      this.render();
      document.getElementById("wnRevisionTestBtn")?.addEventListener("click", () => this.launchRevisionTest());
      document.getElementById("wrongNotebookList")?.addEventListener("click", (e) => {
        const srsBtn = e.target.closest("[data-wn-srs]");
        if (srsBtn) {
          const item = loadAll().find((x) => x.id === srsBtn.dataset.wnSrs);
          if (item && JobPrep.modules.revision) {
            const res = JobPrep.modules.revision.addCard({
              front: item.question,
              back: item.correctAnswer || item.explanation || "Revise this question",
              subject: item.subject,
              difficulty: "Hard",
            });
            if (res.ok) JobPrep.components.showToast("Converted wrong answer into SRS flashcard!", "success");
          }
          return;
        }
        const delBtn = e.target.closest("[data-wn-del]");
        if (delBtn) {
          saveAll(loadAll().filter((x) => x.id !== delBtn.dataset.wnDel));
          JobPrep.components.showToast("Removed from Wrong Answer Notebook.", "info");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.wrongNotebook = wrongNotebook;
})();
