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

  const filters = {
    exam: "all",
    year: "all",
    subject: "all",
    topic: "",
    difficulty: "all",
    qtype: "all",
    language: "all",
    status: "all",
    bookmarked: false,
    recommended: false,
  };
  let editingId = null;
  let pageSize = 25;
  let showHindiMap = {};

  function weakSubjectsSet() {
    const set = new Set();
    (storage.getJSON(STORAGE_KEYS.wrongNotebook, []) || []).forEach((w) => {
      if (w && w.subject) set.add(String(w.subject).toLowerCase());
    });
    (storage.getJSON(STORAGE_KEYS.errorLog, []) || []).forEach((e) => {
      if (e && e.subject) set.add(String(e.subject).toLowerCase());
    });
    return set;
  }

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
    const weakSubj = filters.recommended ? weakSubjectsSet() : null;
    return loadBank().filter((item) => {
      if (!item) return false;
      if (filters.exam !== "all" && item.exam !== filters.exam) return false;
      if (filters.year !== "all" && String(item.year) !== String(filters.year)) return false;
      if (filters.subject !== "all" && item.subject !== filters.subject) return false;
      if (filters.difficulty !== "all" && item.difficulty !== filters.difficulty) return false;
      if (filters.qtype !== "all" && (item.qtype || "mcq") !== filters.qtype) return false;
      if (filters.language !== "all" && (item.language || "English") !== filters.language) return false;
      if (filters.status !== "all") {
        const la = item.lastAttempt;
        if (filters.status === "pending" && la) return false;
        if (filters.status === "attempted" && !la) return false;
        if (filters.status === "correct" && (!la || !la.correct)) return false;
        if (filters.status === "incorrect" && (!la || la.correct)) return false;
      }
      if (filters.bookmarked && !item.bookmarked) return false;
      if (filters.recommended && !item.forRevision && !(weakSubj && weakSubj.has(String(item.subject || "").toLowerCase()))) return false;
      if (q && !`${item.topic} ${item.subtopic || ""} ${item.shift || ""} ${item.question} ${item.questionHi || ""} ${item.notes || ""} ${item.tags || ""} ${item.source || ""}`.toLowerCase().includes(q)) return false;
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

      const stripEl = document.getElementById("pyqStatsStrip");
      if (stripEl) {
        const attempted = all.filter((x) => x && x.lastAttempt).length;
        const correct = all.filter((x) => x && x.lastAttempt && x.lastAttempt.correct).length;
        const incorrect = attempted - correct;
        const acc = attempted ? Math.round((correct / attempted) * 100) : 0;
        const bm = all.filter((x) => x && x.bookmarked).length;
        stripEl.innerHTML = [
          `<span class="badge badge-slate">${all.length} total</span>`,
          `<span class="badge badge-cyan">${attempted} attempted</span>`,
          `<span class="badge badge-emerald">${correct} correct</span>`,
          `<span class="badge badge-rose">${incorrect} wrong</span>`,
          `<span class="badge badge-purple">${bm} bookmarked</span>`,
          attempted > 0 ? `<span class="badge badge-amber">${acc}% accuracy</span>` : "",
        ].filter(Boolean).join("");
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

      const shown = list.slice(0, pageSize);
      const cardsHtml = shown
        .map((q) => {
          const la = q.lastAttempt || null;
          const useHi = Boolean(showHindiMap[q.id] && q.questionHi);
          const qText = useHi ? q.questionHi : q.question;
          const expText = useHi && q.explanationHi ? q.explanationHi : (q.explanation || "");
          const opts = Array.isArray(q.options) && q.options.length
            ? `<div class="pyq-options-list">${q.options.map((o, i) => {
                let borderStyle = "";
                if (la) {
                  if (i === q.correctIndex) borderStyle = "border-color:rgba(22,163,74,0.65);background:rgba(22,163,74,0.1);";
                  else if (i === la.selectedIndex && !la.correct) borderStyle = "border-color:rgba(244,63,94,0.65);background:rgba(244,63,94,0.1);";
                }
                return `<button type="button" class="glass-sub" style="padding:8px 11px;font-size:0.83rem;text-align:left;cursor:pointer;${borderStyle}" data-pyq-pick="${esc(q.id)}" data-pyq-opt="${i}"><strong>${String.fromCharCode(65 + i)}.</strong> ${esc(o)}</button>`;
              }).join("")}</div>`
            : "";
          return `
          <div class="pyq-card">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start;">
              <div class="task-meta">
                <span class="badge badge-purple">${esc(q.exam || "Custom")}</span>
                <span class="badge badge-indigo">${esc((q.qtype || "mcq").toUpperCase())}</span>
                ${q.year ? `<span class="badge badge-cyan">${esc(q.year)}${q.shift ? ` • ${esc(q.shift)}` : ""}</span>` : ""}
                <span class="badge badge-slate">${esc(q.subject || "General")}</span>
                ${q.topic ? `<span class="badge badge-slate">${esc(q.topic)}${q.subtopic ? ` / ${esc(q.subtopic)}` : ""}</span>` : ""}
                <span class="badge badge-amber">${esc(q.difficulty || "Medium")}</span>
                ${q.language ? `<span class="badge badge-slate">${esc(q.language)}</span>` : ""}
                ${la ? `<span class="badge ${la.correct ? "badge-emerald" : "badge-rose"}">${la.correct ? "Correct" : "Wrong"}</span>` : ""}
                ${q.forRevision ? `<span class="badge badge-rose">For Revision</span>` : ""}
              </div>
              <div class="task-actions">
                ${q.questionHi ? `<button type="button" class="btn btn-ghost btn-sm" data-pyq-lang="${esc(q.id)}">${useHi ? "EN" : "हिं"}</button>` : ""}
                <button type="button" class="icon-btn" data-pyq-bm="${esc(q.id)}" title="Bookmark">${q.bookmarked ? "★" : "☆"}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-pyq-rev="${esc(q.id)}">${q.forRevision ? "Unflag" : "Revise"}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-pyq-edit="${esc(q.id)}">Edit</button>
                <button type="button" class="btn btn-secondary btn-sm" data-pyq-sol="${esc(q.id)}">Solution</button>
                <button type="button" class="btn btn-secondary btn-sm" data-pyq-srs="${esc(q.id)}">+ SRS</button>
                <button type="button" class="icon-btn danger" data-pyq-del="${esc(q.id)}" title="Delete">✕</button>
              </div>
            </div>
            <div style="font-weight:600;line-height:1.5;">${esc(qText)}</div>
            ${opts}
            ${(q.source || q.tags) ? `<div class="field-hint">${q.source ? `Source: ${esc(q.source)}` : ""}${q.source && q.tags ? " • " : ""}${q.tags ? `Tags: ${esc(q.tags)}` : ""}</div>` : ""}
            <div class="${la ? "" : "hidden "}glass-sub" id="pyqSol_${esc(q.id)}" style="padding:10px;font-size:0.84rem;line-height:1.5;">
              <div><strong>Answer:</strong> ${q.correctIndex >= 0 && q.options?.[q.correctIndex] ? `${String.fromCharCode(65 + q.correctIndex)}. ${esc(q.options[q.correctIndex])}` : "See solution"}</div>
              ${expText ? `<div style="margin-top:4px;">${esc(expText)}</div>` : ""}
              ${q.notes ? `<div class="field-hint" style="margin-top:6px;">My Note: ${esc(q.notes)}</div>` : ""}
            </div>
          </div>`;
        })
        .join("");

      const moreHtml = list.length > pageSize
        ? `<div style="text-align:center;margin-top:8px;"><button type="button" class="btn btn-secondary btn-sm" id="pyqLoadMoreBtn">Load More (${list.length - pageSize} remaining)</button></div>`
        : "";
      container.innerHTML = cardsHtml + moreHtml;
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

    exportBankCsv() {
      const data = loadBank();
      if (!data.length) {
        JobPrep.components.showToast("PYQ bank is empty — nothing to export.", "warn");
        return;
      }
      const ce = utils.csvEscape;
      const rows = [["exam", "year", "subject", "topic", "difficulty", "qtype", "question", "optA", "optB", "optC", "optD", "correctIndex", "explanation", "source", "tags", "notes"]];
      data.forEach((q) => {
        const o = Array.isArray(q.options) ? q.options : [];
        rows.push([q.exam, q.year, q.subject, q.topic, q.difficulty, q.qtype || "mcq", q.question, o[0] || "", o[1] || "", o[2] || "", o[3] || "", q.correctIndex, q.explanation || "", q.source || "", q.tags || "", q.notes || ""]);
      });
      utils.downloadFile("job-prep-pyq-bank.csv", rows.map((r) => r.map(ce).join(",")).join("\n"), "text/csv;charset=utf-8");
      JobPrep.components.showToast(`Exported ${data.length} PYQ question(s) to CSV.`, "success");
    },

    importFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => JobPrep.components.showToast("Could not read import file.", "error");
      reader.onload = () => {
        const text = String(reader.result || "");
        const existing = loadBank();
        const seen = new Set(existing.map((x) => String(x.question || "").trim().toLowerCase()));
        const added = [];
        let dupes = 0;
        let invalid = 0;
        const pushSafe = (obj) => {
          const qt = String(obj.question || "").trim();
          if (!qt) { invalid += 1; return; }
          const key = qt.toLowerCase();
          if (seen.has(key)) { dupes += 1; return; }
          seen.add(key);
          added.push({ ...obj, question: qt });
        };
        try {
          if (file.name.toLowerCase().endsWith(".json")) {
            const parsed = utils.stripDangerousKeys(JSON.parse(text));
            const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : []);
            arr.forEach((x) => {
              if (!x || typeof x !== "object") { invalid += 1; return; }
              pushSafe({
                id: utils.uid("pyq"),
                exam: String(x.exam || "Custom"),
                year: String(x.year || ""),
                shift: String(x.shift || ""),
                subject: String(x.subject || "General Awareness"),
                topic: String(x.topic || "General"),
                subtopic: String(x.subtopic || ""),
                difficulty: String(x.difficulty || "Medium"),
                language: String(x.language || "English"),
                qtype: ["mcq", "multi", "tf", "short"].includes(x.qtype) ? x.qtype : "mcq",
                question: x.question,
                questionHi: String(x.questionHi || ""),
                options: Array.isArray(x.options) ? x.options.map(String) : [],
                correctIndex: Number.isInteger(Number(x.correctIndex !== undefined ? x.correctIndex : x.correctAnswer)) ? Number(x.correctIndex !== undefined ? x.correctIndex : x.correctAnswer) : -1,
                explanation: String(x.explanation || ""),
                explanationHi: String(x.explanationHi || ""),
                source: String(x.source || ""),
                tags: String(x.tags || ""),
                notes: String(x.notes || ""),
                bookmarked: Boolean(x.bookmarked),
                forRevision: Boolean(x.forRevision),
              });
            });
          } else {
            const lines = text.split(/\r?\n/).filter((l) => l.trim());
            lines.slice(1).forEach((line) => {
              const cols = utils.parseCsvLine(line);
              if (cols.length < 6 || !cols[5]) { invalid += 1; return; }
              const options = [cols[6], cols[7], cols[8], cols[9]].filter((o) => o !== undefined && o !== "");
              pushSafe({
                id: utils.uid("pyq"),
                exam: cols[0] || "Custom",
                year: cols[1] || "",
                subject: cols[2] || "General Awareness",
                topic: cols[3] || "General",
                difficulty: cols[4] || "Medium",
                qtype: "mcq",
                question: cols[5],
                options,
                correctIndex: cols[10] !== undefined && cols[10] !== "" ? Number(cols[10]) : -1,
                explanation: cols[11] || "",
                notes: cols[12] || "",
                bookmarked: false,
                forRevision: false,
              });
            });
          }
          if (!added.length) {
            JobPrep.components.showToast(`No new PYQs imported (${dupes} duplicate(s), ${invalid} invalid).`, "warn");
            return;
          }
          saveBank([...existing, ...added]);
          JobPrep.components.showToast(`Imported ${added.length} (${dupes} duplicate(s), ${invalid} invalid skipped).`, "success");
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
        const qtype = document.getElementById("pyqTypeInput")?.value || "mcq";
        const opts = qtype === "tf"
          ? ["True", "False"]
          : (qtype === "short" ? [] : [
              document.getElementById("pyqOptA").value.trim(),
              document.getElementById("pyqOptB").value.trim(),
              document.getElementById("pyqOptC").value.trim(),
              document.getElementById("pyqOptD").value.trim(),
            ].filter(Boolean));
        const item = {
          id: editingId || utils.uid("pyq"),
          exam: document.getElementById("pyqExamInput").value,
          year: document.getElementById("pyqYearInput").value.trim(),
          shift: (document.getElementById("pyqShiftInput")?.value || "").trim(),
          subject: document.getElementById("pyqSubjectInput").value,
          topic: document.getElementById("pyqTopicInput").value.trim(),
          subtopic: (document.getElementById("pyqSubtopicInput")?.value || "").trim(),
          difficulty: document.getElementById("pyqDiffInput").value,
          language: document.getElementById("pyqLangInput")?.value || "English",
          qtype,
          question: document.getElementById("pyqQuestionInput").value.trim(),
          options: opts,
          correctIndex: opts.length ? Math.min(opts.length - 1, Number(document.getElementById("pyqCorrectIdx").value) || 0) : -1,
          explanation: document.getElementById("pyqExplainInput").value.trim(),
          source: (document.getElementById("pyqSourceInput")?.value || "").trim(),
          tags: (document.getElementById("pyqTagsInput")?.value || "").trim(),
          notes: document.getElementById("pyqNoteInput").value.trim(),
          bookmarked: false,
          forRevision: false,
        };
        if (!item.question) return;
        const bank = loadBank();
        if (editingId) {
          const idx = bank.findIndex((x) => x.id === editingId);
          if (idx >= 0) {
            item.bookmarked = Boolean(bank[idx].bookmarked);
            item.forRevision = Boolean(bank[idx].forRevision);
            bank[idx] = item;
            saveBank(bank);
            JobPrep.components.showToast("Question updated!", "success");
          }
          editingId = null;
          const submitBtn = document.querySelector("#pyqAddForm button[type='submit']");
          if (submitBtn) submitBtn.textContent = "+ Save PYQ";
        } else {
          if (bank.some((x) => String(x.question || "").trim().toLowerCase() === item.question.toLowerCase())) {
            JobPrep.components.showToast("Duplicate question prevented — already in Question Bank.", "warn");
            return;
          }
          saveBank([item, ...bank]);
          JobPrep.components.showToast("PYQ saved to Question Bank!", "success");
        }
        e.target.reset();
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
      bindFilter("pyqFilterType", "qtype");
      bindFilter("pyqFilterLang", "language");
      bindFilter("pyqFilterStatus", "status");
      document.getElementById("pyqFilterBmBtn")?.addEventListener("click", (e) => {
        filters.bookmarked = !filters.bookmarked;
        e.currentTarget.classList.toggle("is-active", filters.bookmarked);
        this.render();
      });
      document.getElementById("pyqFilterRecBtn")?.addEventListener("click", (e) => {
        filters.recommended = !filters.recommended;
        e.currentTarget.classList.toggle("is-active", filters.recommended);
        this.render();
      });

      document.getElementById("pyqTemplateBtn")?.addEventListener("click", () => this.exportTemplateCsv());
      document.getElementById("pyqLoadStarterBtn")?.addEventListener("click", async () => {
        try {
          const res = await fetch("./assets/data/starter-practice-pack.json");
          if (!res.ok) throw new Error("fetch_failed");
          const pack = JobPrep.utils.stripDangerousKeys(await res.json());
          if (!Array.isArray(pack)) return;
          const existing = loadAll();
          const seen = new Set(existing.map((q) => String(q?.question || "").trim().toLowerCase()));
          let added = 0;
          pack.forEach((item) => {
            if (!item || !item.question) return;
            const k = String(item.question).trim().toLowerCase();
            if (seen.has(k)) return;
            seen.add(k);
            existing.push(item);
            added += 1;
          });
          saveAll(existing);
          this.render();
          JobPrep.components.showToast(
            added ? `Loaded ${added} starter practice question(s)!` : "Starter practice questions are already in your bank.",
            "success"
          );
        } catch {
          JobPrep.components.showToast("Could not load starter pack offline.", "warn");
        }
      });
      document.getElementById("pyqExportBtn")?.addEventListener("click", () => this.exportBankJson());
      document.getElementById("pyqExportCsvBtn")?.addEventListener("click", () => this.exportBankCsv());
      document.getElementById("pyqImportInput")?.addEventListener("change", (e) => {
        this.importFile(e.target.files?.[0]);
        e.target.value = "";
      });
      document.getElementById("pyqStartCustomTestBtn")?.addEventListener("click", () => this.launchFilteredTest());

      document.getElementById("pyqListWrap")?.addEventListener("click", (e) => {
        if (e.target.id === "pyqLoadMoreBtn") {
          pageSize += 25;
          this.render();
          return;
        }
        const langBtn = e.target.closest("[data-pyq-lang]");
        if (langBtn) {
          const id = langBtn.dataset.pyqLang;
          showHindiMap[id] = !showHindiMap[id];
          this.render();
          return;
        }
        const pickBtn = e.target.closest("[data-pyq-pick]");
        if (pickBtn) {
          const bank = loadBank();
          const it = bank.find((x) => x.id === pickBtn.dataset.pyqPick);
          if (!it || it.correctIndex < 0) return;
          const sel = Number(pickBtn.dataset.pyqOpt);
          const correct = sel === it.correctIndex;
          it.lastAttempt = { selectedIndex: sel, correct, at: new Date().toISOString() };
          it.wrongCount = (Number(it.wrongCount) || 0) + (correct ? 0 : 1);
          if (!correct && JobPrep.modules.wrongNotebook?.recordBatch) {
            JobPrep.modules.wrongNotebook.recordBatch([{
              exam: it.exam,
              subject: it.subject,
              topic: it.topic,
              question: it.question,
              options: it.options,
              correctIndex: it.correctIndex,
              selectedAnswer: it.options?.[sel] || "",
              correctAnswer: it.options?.[it.correctIndex] || "",
              explanation: it.explanation || "",
              errorType: "PYQ Practice",
            }]);
          }
          saveBank(bank);
          JobPrep.components.showToast(correct ? "Correct! Well done." : "Wrong — saved to Wrong-Answer Notebook.", correct ? "success" : "warn");
          return;
        }
        const bmBtn = e.target.closest("[data-pyq-bm]");
        if (bmBtn) {
          const bank = loadBank();
          const it = bank.find((x) => x.id === bmBtn.dataset.pyqBm);
          if (it) { it.bookmarked = !it.bookmarked; saveBank(bank); }
          return;
        }
        const revBtn = e.target.closest("[data-pyq-rev]");
        if (revBtn) {
          const bank = loadBank();
          const it = bank.find((x) => x.id === revBtn.dataset.pyqRev);
          if (it) { it.forRevision = !it.forRevision; saveBank(bank); }
          return;
        }
        const editBtn = e.target.closest("[data-pyq-edit]");
        if (editBtn) {
          const it = loadBank().find((x) => x.id === editBtn.dataset.pyqEdit);
          if (!it) return;
          editingId = it.id;
          const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
          setV("pyqExamInput", it.exam || "SSC CGL");
          setV("pyqYearInput", it.year || "");
          setV("pyqShiftInput", it.shift || "");
          setV("pyqSubjectInput", it.subject || "Quantitative Aptitude");
          setV("pyqTopicInput", it.topic || "");
          setV("pyqSubtopicInput", it.subtopic || "");
          setV("pyqDiffInput", it.difficulty || "Medium");
          setV("pyqLangInput", it.language || "English");
          setV("pyqTypeInput", it.qtype || "mcq");
          setV("pyqQuestionInput", it.question || "");
          setV("pyqOptA", it.options?.[0] || "");
          setV("pyqOptB", it.options?.[1] || "");
          setV("pyqOptC", it.options?.[2] || "");
          setV("pyqOptD", it.options?.[3] || "");
          setV("pyqCorrectIdx", it.correctIndex >= 0 ? String(it.correctIndex) : "0");
          setV("pyqExplainInput", it.explanation || "");
          setV("pyqSourceInput", it.source || "");
          setV("pyqTagsInput", it.tags || "");
          setV("pyqNoteInput", it.notes || "");
          const submitBtn = document.querySelector("#pyqAddForm button[type='submit']");
          if (submitBtn) submitBtn.textContent = "Save Changes";
          document.getElementById("pyqQuestionInput")?.focus();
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
