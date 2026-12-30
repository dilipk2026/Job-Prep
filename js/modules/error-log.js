/**
 * js/modules/error-log.js — PYQ & Mistake Error Log Tracker
 * Categorizes mistakes: Concept Gap | Silly Mistake | Time Pressure | Guess
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const ERROR_TYPES = ["Concept Gap", "Silly Mistake", "Time Pressure", "Guess"];
  let typeFilter = "all";

  const errorLog = {
    getEntries() {
      const e = storage.getJSON(STORAGE_KEYS.errorLog, []);
      return Array.isArray(e) ? e : [];
    },

    saveEntries(list) {
      storage.setJSON(STORAGE_KEYS.errorLog, list);
      JobPrep.emit("data:changed");
    },

    render() {
      const all = this.getEntries();
      const summaryEl = document.getElementById("errTypeSummary");
      if (summaryEl) {
        const counts = {};
        ERROR_TYPES.forEach((t) => { counts[t] = 0; });
        all.forEach((e) => { if (e && counts[e.errorType] !== undefined) counts[e.errorType] += 1; });
        summaryEl.innerHTML = ERROR_TYPES.map((t) => {
          const cls = t === "Concept Gap" ? "badge-rose" : (t === "Silly Mistake" ? "badge-amber" : (t === "Time Pressure" ? "badge-purple" : "badge-cyan"));
          return `<span class="badge ${cls}">${t}: ${counts[t]}</span>`;
        }).join("");
      }

      const listEl = document.getElementById("errLogList");
      if (!listEl) return;
      const filtered = typeFilter === "all" ? all : all.filter((e) => e.errorType === typeFilter);
      if (filtered.length === 0) {
        listEl.innerHTML = `<div class="empty-state">No PYQ/error entries yet. Log wrong mock or PYQ questions above to spot whether mistakes are Concept Gaps or Silly Errors.</div>`;
        return;
      }

      listEl.innerHTML = [...filtered]
        .reverse()
        .slice(0, 20)
        .map(
          (e) => `
          <div class="srs-queue-item">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:600;font-size:0.88rem;">${esc(e.question)}</div>
              ${e.fix ? `<div class="field-hint" style="margin-top:3px;">Fix: ${esc(e.fix)}</div>` : ""}
              <div class="task-meta" style="margin-top:6px;">
                <span class="badge badge-purple">${esc(e.subject)}</span>
                <span class="badge badge-amber">${esc(e.errorType)}</span>
                <span class="badge badge-slate">${esc(e.exam)} • ${esc(e.date)}</span>
              </div>
            </div>
            <div class="task-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-err-srs="${esc(e.id)}">+ SRS</button>
              <button type="button" class="icon-btn danger" data-err-del="${esc(e.id)}" title="Delete">✕</button>
            </div>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();

      document.getElementById("errTypeFilter")?.addEventListener("change", (e) => {
        typeFilter = e.target.value;
        this.render();
      });

      document.getElementById("errLogForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const entry = {
          id: utils.uid("err"),
          date: utils.date.formatDateISO(new Date()),
          exam: document.getElementById("errExamSelect").value,
          subject: document.getElementById("errSubjectSelect").value,
          errorType: document.getElementById("errTypeSelect").value,
          question: document.getElementById("errQuestionInput").value.trim(),
          fix: document.getElementById("errFixInput").value.trim(),
        };
        if (!entry.question) return;
        const list = this.getEntries();
        list.push(entry);
        this.saveEntries(list);
        e.target.reset();
        JobPrep.components.showToast("Error logged! Categorized for weak-area analysis.", "success");
      });

      document.getElementById("errLogList")?.addEventListener("click", (e) => {
        const srsBtn = e.target.closest("[data-err-srs]");
        if (srsBtn) {
          const item = this.getEntries().find((x) => x.id === srsBtn.dataset.errSrs);
          if (item && JobPrep.modules.revision) {
            const res = JobPrep.modules.revision.addCard({
              front: item.question,
              back: item.fix || `Review ${item.errorType} in ${item.subject}`,
              subject: item.subject,
              difficulty: item.errorType === "Concept Gap" ? "Hard" : "Medium",
            });
            if (res.ok) JobPrep.components.showToast("Sent error to 1–3–7–21 SRS queue!", "success");
          }
          return;
        }
        const delBtn = e.target.closest("[data-err-del]");
        if (delBtn) {
          this.saveEntries(this.getEntries().filter((x) => x.id !== delBtn.dataset.errDel));
          JobPrep.components.showToast("Error entry deleted.", "info");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.errorLog = errorLog;
})();
