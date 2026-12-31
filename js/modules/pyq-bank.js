/**
 * js/modules/pyq-bank.js — Complete PYQ Question Bank
 * Starts empty (zero fabricated questions). Supports manual add, CSV/JSON import,
 * downloadable template, Exam/Year/Subject/Topic/Difficulty filters, bookmarks,
 * personal notes, practice mode, and custom full-screen mock generation.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const filters = { exam: "all", year: "all", subject: "all", topic: "", difficulty: "all", bookmarked: false };

  function loadBank() {
    const arr = storage.getJSON(STORAGE_KEYS.pyqBank, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveBank(arr) {
    storage.setJSON(STORAGE_KEYS.pyqBank, arr);
    JobPrep.emit("data:changed");
  }

  function filteredItems() {
    const q = filters.topic.trim().toLowerCase();
    return loadBank().filter((item) => {
      if (!item) return false;
      if (filters.exam !== "all" && item.exam !== filters.exam) return false;
      if (filters.year !== "all" && String(item.year) !== String(filters.year)) return false;
      if (filters.subject !== "all" && item.subject !== filters.subject) return false;
      if (filters.difficulty !== "all" && item.difficulty !== filters.difficulty) return false;
      if (filters.bookmarked && !item.bookmarked) return false;
      if (q && !`${item.topic} ${item.question} ${item.notes || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  const pyqBank = {
    getAll: loadBank,

    render() {
      const all = loadBank();
      const list = filteredItems();
      const countEl = document.getElementById("pyqStatsBadge");
      if (countEl) {
        const bm = all.filter((x) => x.bookmarked).length;
        countEl.textContent = `${list.length} shown • ${all.length} total • ${bm} bookmarked`;
      }

      const yearSel = document.getElementById("pyqFilterYear");
      if (yearSel) {
        const years = [...new Set(all.map((x) => String(x.year || "")).filter(Boolean))].sort().reverse();
        const cur = yearSel.value || "all";
        yearSel.innerHTML = `<option value="all">All Years</option>` + years.map((y) => `<option value="${esc(y)}" ${cur === y ? "selected" : ""}>${esc(y)}</option>`).join("");
      }

      const container = document.getElementById("pyqListWrap");
      if (!container) return;
      if (list.length === 0) {
        container.innerHTML = `<div class="empty-state">No PYQ questions match yet. Add authentic previous-year questions above or import a CSV/JSON file using the template button (no fabricated questions are pre-loaded).</div>`;
        return;
      }

      container.innerHTML = list
        .slice(0, 40)
        .map((q) => {
          const opts = Array.isArray(q.options) && q.options.length
            ? `<div class="pyq-options-list">${q.options.map((o, i) => `<div class="glass-sub" style="padding:7px 10px;font-size:0.82rem;${i === q.correctIndex ? "border-color:rgba(52,211,153,0.45);" : ""}"><strong>${String.fromCharCode(65 + i)}.</strong> ${esc(o)}</div>`).join("")}</div>`
            : "";
          return `
          <div class="pyq-card">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start;">
              <div class="task-meta">
                <span class="badge badge-purple">${esc(q.exam || "Custom")}</span>
                ${q.year ? `<span class="badge badge-cyan">${esc(q.year)}</span>` : ""}
                <span class="badge badge-slate">${esc(q.subject || "General")}</span>
                ${q.topic ? `<span class="badge badge-slate">${esc(q.topic)}</span>` : ""}
                <span class="badge badge-amber">${esc(q.difficulty || "Medium")}</span>
              </div>
              <div class="task-actions">
                <button type="button" class="icon-btn" data-pyq-bm="${esc(q.id)}" title="Bookmark">${q.bookmarked ? "★" : "☆"}</button>
                <button type="button" class="btn btn-secondary btn-sm" data-pyq-sol="${esc(q.id)}">Solution</button>
                <button type="button" class="btn btn-secondary btn-sm" data-pyq-srs="${esc(q.id)}">+ SRS</button>
                <button type="button" class="icon-btn danger" data-pyq-del="${esc(q.id)}" title="Delete">✕</button>
              </div>
            </div>
            <div style="font-weight:600;line-height:1.5;">${esc(q.question)}</div>
            ${opts}
            <div class="hidden glass-sub" id="pyqSol_${esc(q.id)}" style="padding:10px;font-size:0.84rem;line-height:1.5;">
              <div><strong>Answer:</strong> ${q.correctIndex >= 0 && q.options?.[q.correctIndex] ? `${String.fromCharCode(65 + q.correctIndex)}. ${esc(q.options[q.correctIndex])}` : "See solution"}</div>
              ${q.explanation ? `<div style="margin-top:4px;">${esc(q.explanation)}</div>` : ""}
              ${q.notes ? `<div class="field-hint" style="margin-top:6px;">My Note: ${esc(q.notes)}</div>` : ""}
            </div>
          </div>`;
        })
        .join("");
    },

    exportTemplateCsv() {
      const header = "exam,year,subject,topic,difficulty,question,optA,optB,optC,optD,correctIndex,explanation,notes";
      const sampleComment = "SSC CGL,2024,Quantitative Aptitude,Percentage,Medium,Paste your verified PYQ here,Option A,Option B,Option C,Option D,0,Write solution explanation here,Personal note";
      utils.downloadFile("job-prep-pyq-template.csv", `${header}\n${sampleComment}\n`, "text/csv;charset=utf-8");
      JobPrep.components.showToast("PYQ CSV template downloaded.", "success");
    },

    exportBankJson() {
      const data = loadBank();
      if (!data.length) {
        JobPrep.components.showToast("PYQ bank is empty — nothing to export.", "warn");
        return;
      }
      utils.downloadFile("job-prep-pyq-bank.json", JSON.stringify({ exportedAt: new Date().toISOString(), items: data }, null, 2), "application/json");
    },

    importFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || "");
        const added = [];
        try {
          if (file.name.toLowerCase().endsWith(".json")) {
            const parsed = utils.stripDangerousKeys(JSON.parse(text));
            const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : []);
            arr.forEach((x) => {
              if (!x || !x.question) return;
              added.push({
                id: utils.uid("pyq"),
                exam: String(x.exam || "Custom"),
                year: String(x.year || ""),
                subject: String(x.subject || "General Awareness"),
                topic: String(x.topic || "General"),
                difficulty: String(x.difficulty || "Medium"),
                question: String(x.question).trim(),
                options: Array.isArray(x.options) ? x.options.map(String) : [],
                correctIndex: Number.isInteger(Number(x.correctIndex)) ? Number(x.correctIndex) : -1,
                explanation: String(x.explanation || ""),
                notes: String(x.notes || ""),
                bookmarked: Boolean(x.bookmarked),
              });
            });
          } else {
            const lines = text.split(/\r?\n/).filter((l) => l.trim());
            lines.slice(1).forEach((line) => {
              const cols = utils.parseCsvLine(line);
              if (cols.length < 6 || !cols[5]) return;
              const options = [cols[6], cols[7], cols[8], cols[9]].filter((o) => o !== undefined && o !== "");
              added.push({
                id: utils.uid("pyq"),
                exam: cols[0] || "Custom",
                year: cols[1] || "",
                subject: cols[2] || "General Awareness",
                topic: cols[3] || "General",
                difficulty: cols[4] || "Medium",
                question: cols[5],
                options,
                correctIndex: cols[10] !== undefined && cols[10] !== "" ? Number(cols[10]) : -1,
                explanation: cols[11] || "",
                notes: cols[12] || "",
                bookmarked: false,
              });
            });
          }
          if (!added.length) {
            JobPrep.components.showToast("No valid PYQ rows found in file.", "warn");
            return;
          }
          saveBank([...loadBank(), ...added]);
          JobPrep.components.showToast(`Imported ${added.length} PYQ question(s)!`, "success");
        } catch {
          JobPrep.components.showToast("Could not parse PYQ file. Check JSON/CSV format.", "error");
        }
      };
      reader.readAsText(file);
    },

    launchFilteredTest() {
      const items = filteredItems();
      if (!items.length) {
        JobPrep.components.showToast("No filtered PYQ questions to launch.", "warn");
        return;
      }
      const grouped = new Map();
      items.forEach((q) => {
        const key = q.subject || "General";
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push({
          id: q.id,
          section: key,
          topic: q.topic || "General",
          question: q.question,
          options: Array.isArray(q.options) ? q.options : [],
          correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : -1,
          answerText: q.explanation || "",
          exam: q.exam || "PYQ",
          selectedIndex: null,
          selfGrade: null,
          marked: false,
          timeSec: 0,
        });
      });
      const sections = [];
      grouped.forEach((qs, name) => sections.push({ name, remainingSec: Math.max(120, qs.length * 60), questions: qs }));
      JobPrep.modules.mockEngine?.startCustom("Custom PYQ Test", sections, "ssc");
    },

    init() {
      this.render();

      document.getElementById("pyqAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const opts = [
          document.getElementById("pyqOptA").value.trim(),
          document.getElementById("pyqOptB").value.trim(),
          document.getElementById("pyqOptC").value.trim(),
          document.getElementById("pyqOptD").value.trim(),
        ].filter(Boolean);
        const item = {
          id: utils.uid("pyq"),
          exam: document.getElementById("pyqExamInput").value,
          year: document.getElementById("pyqYearInput").value.trim(),
          subject: document.getElementById("pyqSubjectInput").value,
          topic: document.getElementById("pyqTopicInput").value.trim(),
          difficulty: document.getElementById("pyqDiffInput").value,
          question: document.getElementById("pyqQuestionInput").value.trim(),
          options: opts,
          correctIndex: opts.length ? Math.min(opts.length - 1, Number(document.getElementById("pyqCorrectIdx").value) || 0) : -1,
          explanation: document.getElementById("pyqExplainInput").value.trim(),
          notes: document.getElementById("pyqNoteInput").value.trim(),
          bookmarked: false,
        };
        if (!item.question) return;
        saveBank([item, ...loadBank()]);
        e.target.reset();
        JobPrep.components.showToast("PYQ saved to Question Bank!", "success");
      });

      const bindFilter = (id, key) => {
        document.getElementById(id)?.addEventListener("input", utils.debounce((e) => { filters[key] = e.target.value; this.render(); }, 100));
        document.getElementById(id)?.addEventListener("change", (e) => { filters[key] = e.target.value; this.render(); });
      };
      bindFilter("pyqFilterExam", "exam");
      bindFilter("pyqFilterYear", "year");
      bindFilter("pyqFilterSubject", "subject");
      bindFilter("pyqFilterTopic", "topic");
      bindFilter("pyqFilterDiff", "difficulty");
      document.getElementById("pyqFilterBmBtn")?.addEventListener("click", (e) => {
        filters.bookmarked = !filters.bookmarked;
        e.currentTarget.classList.toggle("is-active", filters.bookmarked);
        this.render();
      });

      document.getElementById("pyqTemplateBtn")?.addEventListener("click", () => this.exportTemplateCsv());
      document.getElementById("pyqExportBtn")?.addEventListener("click", () => this.exportBankJson());
      document.getElementById("pyqImportInput")?.addEventListener("change", (e) => {
        this.importFile(e.target.files?.[0]);
        e.target.value = "";
      });
      document.getElementById("pyqStartCustomTestBtn")?.addEventListener("click", () => this.launchFilteredTest());

      document.getElementById("pyqListWrap")?.addEventListener("click", (e) => {
        const bmBtn = e.target.closest("[data-pyq-bm]");
        if (bmBtn) {
          const bank = loadBank();
          const it = bank.find((x) => x.id === bmBtn.dataset.pyqBm);
          if (it) { it.bookmarked = !it.bookmarked; saveBank(bank); }
          return;
        }
        const solBtn = e.target.closest("[data-pyq-sol]");
        if (solBtn) {
          document.getElementById(`pyqSol_${solBtn.dataset.pyqSol}`)?.classList.toggle("hidden");
          return;
        }
        const srsBtn = e.target.closest("[data-pyq-srs]");
        if (srsBtn) {
          const it = loadBank().find((x) => x.id === srsBtn.dataset.pyqSrs);
          if (it && JobPrep.modules.revision) {
            const ans = it.correctIndex >= 0 && it.options?.[it.correctIndex] ? it.options[it.correctIndex] : (it.explanation || "Review PYQ");
            const res = JobPrep.modules.revision.addCard({ front: it.question, back: `${ans}${it.explanation ? ` — ${it.explanation}` : ""}`, subject: it.subject, difficulty: it.difficulty });
            if (res.ok) JobPrep.components.showToast("Added PYQ to 1–3–7–21 SRS queue!", "success");
          }
          return;
        }
        const delBtn = e.target.closest("[data-pyq-del]");
        if (delBtn) {
          saveBank(loadBank().filter((x) => x.id !== delBtn.dataset.pyqDel));
          JobPrep.components.showToast("PYQ removed.", "info");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.pyqBank = pyqBank;
})();
