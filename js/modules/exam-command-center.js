/**
 * js/modules/exam-command-center.js — Independent Multi-Exam Command Centre
 * Dedicated tracking for SSC CGL, Banking & Railways.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const EXAMS = ["SSC CGL", "Banking", "Railways", "UPSC", "State PSC", "Defence", "Teaching", "Custom"];

  const DEFAULT_CHECKLISTS = {
    "SSC CGL": [
      { id: "ssc_perc", label: "Quant: Percentage, Ratio & Profit/Loss", done: false },
      { id: "ssc_si", label: "Quant: SI/CI, Time & Work, Speed/Distance", done: false },
      { id: "ssc_adv", label: "Quant: Geometry, Trigonometry & Algebra", done: false },
      { id: "ssc_reas", label: "Reasoning: Analogy, Series & Coding-Decoding", done: false },
      { id: "ssc_syl", label: "Reasoning: Syllogisms & Non-Verbal Sets", done: false },
      { id: "ssc_eng", label: "English: Grammar Rules & Error Spotting", done: false },
      { id: "ssc_voc", label: "English: Idioms, Synonyms & One-Word Subs", done: false },
      { id: "ssc_ga", label: "GA: Polity, History, Geography & Economy", done: false },
      { id: "ssc_sci", label: "GA: NCERT Physics, Chemistry & Biology", done: false },
      { id: "ssc_mock", label: "PYQ Papers & Full Tier-1 Timed Mocks", done: false },
    ],
    Banking: [
      { id: "bnk_sim", label: "Quant: Simplification, Number Series & Quadratic", done: false },
      { id: "bnk_di", label: "Quant: Bar, Pie, Table & Caselet DI", done: false },
      { id: "bnk_arith", label: "Quant: Arithmetic Word Problems", done: false },
      { id: "bnk_puz", label: "Reasoning: Floor, Box & Scheduling Puzzles", done: false },
      { id: "bnk_seat", label: "Reasoning: Linear & Circular Seating", done: false },
      { id: "bnk_ineq", label: "Reasoning: Syllogisms & Inequalities", done: false },
      { id: "bnk_rc", label: "English: Reading Comprehension & Cloze Tests", done: false },
      { id: "bnk_pj", label: "English: Para Jumbles & Sentence Improvement", done: false },
      { id: "bnk_ga", label: "Banking Awareness & RBI Monetary Policy", done: false },
      { id: "bnk_mock", label: "Sectional Timed Drills & Prelims/Mains Mocks", done: false },
    ],
    Railways: [
      { id: "rr_math", label: "Math: Simplification, LCM/HCF & Fractions", done: false },
      { id: "rr_arith", label: "Math: Percentage, Ratio, Profit/Loss & SI/CI", done: false },
      { id: "rr_mens", label: "Math: Mensuration, Time & Work, Trains", done: false },
      { id: "rr_reas", label: "Reasoning: Analogy, Odd One Out & Series", done: false },
      { id: "rr_logic", label: "Reasoning: Blood Relations, Direction & Venn", done: false },
      { id: "rr_phy", label: "Science: NCERT Physics Laws & Numericals", done: false },
      { id: "rr_chem", label: "Science: Periodic Table, Acids/Bases & Reactions", done: false },
      { id: "rr_bio", label: "Science: Human Body, Vitamins & Diseases", done: false },
      { id: "rr_ga", label: "Static GK & Indian Railways Current Affairs", done: false },
      { id: "rr_mock", label: "CBT-1 Full-Length Mock & Speed Analysis", done: false },
    ],
  };

  let activeExam = "SSC CGL";

  const DEFAULT_EXAM_DAY_DOCS = [
    { id: "doc_admit", label: "Printed Admit Card / Call Letter", done: false },
    { id: "doc_id", label: "Original Photo ID + Photocopy", done: false },
    { id: "doc_photo", label: "2–3 Passport-Size Photographs", done: false },
    { id: "doc_route", label: "Exam Center Route & Reporting Time Verified", done: false },
    { id: "doc_sleep", label: "7+ Hours Pre-Exam Sleep & Light Pack", done: false },
  ];

  const examCommandCenter = {
    getChecklists() {
      const saved = storage.getJSON(STORAGE_KEYS.examChecklists, null);
      if (saved && typeof saved === "object") return saved;
      storage.setJSON(STORAGE_KEYS.examChecklists, DEFAULT_CHECKLISTS);
      return JSON.parse(JSON.stringify(DEFAULT_CHECKLISTS));
    },

    toggleCheck(exam, id) {
      const map = this.getChecklists();
      const list = Array.isArray(map[exam]) ? map[exam] : [];
      const item = list.find((x) => x.id === id);
      if (item) item.done = !item.done;
      map[exam] = list;
      storage.setJSON(STORAGE_KEYS.examChecklists, map);
      JobPrep.emit("data:changed");
    },

    render() {
      document.querySelectorAll("[data-cc-exam]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.ccExam === activeExam);
      });

      const titleEl = document.getElementById("ccExamTitle");
      if (titleEl) titleEl.textContent = `${activeExam} Command Centre`;

      // Countdown match
      const exams = JobPrep.modules.dashboard?.getExams() || [];
      const match = exams.find((e) => String(e.name).toLowerCase().includes(activeExam.toLowerCase().split(" ")[0]));
      const dEl = document.getElementById("ccCountdownVal");
      if (dEl) {
        if (match) {
          const d = utils.date.daysUntil(match.date);
          dEl.textContent = d > 0 ? `${d}d` : (d === 0 ? "TODAY" : "Passed");
        } else {
          dEl.textContent = "Not set";
        }
      }

      // Checklist progress
      const list = this.getChecklists()[activeExam] || DEFAULT_CHECKLISTS[activeExam];
      const done = list.filter((i) => i.done).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      const pEl = document.getElementById("ccChecklistPct");
      const pBar = document.getElementById("ccChecklistBar");
      if (pEl) pEl.textContent = `${pct}%`;
      if (pBar) pBar.style.width = `${pct}%`;

      const listEl = document.getElementById("ccChecklistList");
      if (listEl) {
        listEl.innerHTML = list
          .map(
            (i) => `
            <label class="checklist-item" style="cursor:pointer;">
              <input type="checkbox" class="task-check" data-cc-check="${esc(i.id)}" ${i.done ? "checked" : ""} />
              <span style="${i.done ? "text-decoration:line-through;opacity:0.6;" : ""}">${esc(i.label)}</span>
            </label>`
          )
          .join("");
      }

      // Exam-specific mocks & readiness
      const mockAnalysis = JobPrep.modules.performanceAnalysis?.analyzeMocks(activeExam) || { hasData: false, count: 0 };
      const ready = JobPrep.modules.readinessEngine?.compute(activeExam) || { hasData: false, score: null };
      const mEl = document.getElementById("ccMocksCount");
      const rEl = document.getElementById("ccReadinessVal");
      if (mEl) mEl.textContent = mockAnalysis.hasData ? `${mockAnalysis.count} (${mockAnalysis.avgPct}% avg)` : "0 logged";
      if (rEl) rEl.textContent = ready.hasData ? `${ready.score} / 100` : "Not enough data";

      const histEl = document.getElementById("ccMockHistory");
      if (histEl) {
        const filtered = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && m.exam === activeExam);
        histEl.innerHTML = filtered.length === 0
          ? `<div class="empty-state">No ${esc(activeExam)} mocks logged yet.</div>`
          : filtered
              .slice(-6)
              .reverse()
              .map(
                (m) => `
                <div class="sync-log-item">
                  <span><strong>${esc(m.testName)}</strong> <span class="text-muted">(${esc(m.date)})</span></span>
                  <span class="badge badge-purple">${Number(m.score)}/${Number(m.maxScore)}</span>
                </div>`
              )
              .join("");
      }

      // Target Score & Cutoff Planner
      const targets = storage.getJSON(STORAGE_KEYS.examTargets, {}) || {};
      const targetVal = targets[activeExam] || "";
      const tIn = document.getElementById("ccTargetScoreInput");
      if (tIn && document.activeElement !== tIn) tIn.value = targetVal;
      const gapEl = document.getElementById("ccTargetGapText");
      if (gapEl) {
        const examMocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && m.exam === activeExam);
        if (!targetVal) {
          gapEl.textContent = "Set your target cutoff score to track the gap.";
        } else if (examMocks.length === 0) {
          gapEl.textContent = `Target: ${targetVal} marks — log a ${activeExam} mock to calculate your gap.`;
        } else {
          const avgScore = examMocks.reduce((s, m) => s + (Number(m.score) || 0), 0) / examMocks.length;
          const gap = Number((Number(targetVal) - avgScore).toFixed(1));
          gapEl.innerHTML = gap <= 0
            ? `<span class="badge badge-emerald">Above target by +${Math.abs(gap)} marks!</span>`
            : `<span class="badge badge-amber">Gap: ${gap} marks needed (avg ${avgScore.toFixed(1)} vs target ${targetVal})</span>`;
        }
      }

      // 3-Phase Countdown Milestones & Study Budget
      const phaseEl = document.getElementById("ccPhaseSummary");
      if (phaseEl) {
        if (!match) {
          phaseEl.textContent = "Add a target date in Dashboard → Manage Exams to unlock phased milestones.";
        } else {
          const d = utils.date.daysUntil(match.date);
          const phase = d > 60 ? "Phase 1: Foundation" : (d > 21 ? "Phase 2: Speed & Mocks" : (d >= 0 ? "Phase 3: Final Revision" : "Exam Completed"));
          const hrsPerWeek = d > 0 ? Math.max(8, Math.round((Math.min(180, d) / 7) * 0.4 + 10)) : 0;
          phaseEl.innerHTML = `<span class="badge badge-purple">${phase}</span> <span class="field-hint">${d > 0 ? `Suggested pace: ~${hrsPerWeek} hrs/week` : ""}</span>`;
        }
      }

      // Exam-Day Document Checklist
      const docMap = storage.getJSON(STORAGE_KEYS.examDayChecks, {}) || {};
      const docs = Array.isArray(docMap[activeExam]) ? docMap[activeExam] : DEFAULT_EXAM_DAY_DOCS;
      const docEl = document.getElementById("ccExamDayList");
      if (docEl) {
        docEl.innerHTML = docs
          .map(
            (d) => `
            <label class="checklist-item" style="cursor:pointer;">
              <input type="checkbox" class="task-check" data-cc-doc="${esc(d.id)}" ${d.done ? "checked" : ""} />
              <span style="${d.done ? "text-decoration:line-through;opacity:0.6;" : ""}">${esc(d.label)}</span>
            </label>`
          )
          .join("");
      }

      // Extended Exam Metadata (Deadlines, Admit Card, Eligibility, Sourced Cutoffs)
      const records = storage.getJSON(STORAGE_KEYS.examRecords, {}) || {};
      const rec = records[activeExam] || {};
      const setVal = (id, val) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = val || ""; };
      setVal("ccAppDeadline", rec.appDeadline);
      setVal("ccAdmitDate", rec.admitDate);
      setVal("ccEligibility", rec.eligibility);
      setVal("ccCutoffNote", rec.cutoffNote);
      setVal("ccSourceUrl", rec.sourceUrl);
      const recMeta = document.getElementById("ccRecordUpdatedMeta");
      if (recMeta) recMeta.textContent = rec.updatedAt ? `Last updated: ${rec.updatedAt} (user-entered / sourced)` : "No notification metadata saved yet. Enter only verified official details.";
    },

    init() {
      this.render();
      document.querySelectorAll("[data-cc-exam]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeExam = btn.dataset.ccExam;
          this.render();
        });
      });
      document.getElementById("ccChecklistList")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-cc-check]");
        if (!cb) return;
        this.toggleCheck(activeExam, cb.dataset.ccCheck);
      });
      document.getElementById("ccSaveTargetBtn")?.addEventListener("click", () => {
        const val = Number(document.getElementById("ccTargetScoreInput")?.value || 0);
        if (val <= 0) return;
        const map = storage.getJSON(STORAGE_KEYS.examTargets, {}) || {};
        map[activeExam] = val;
        storage.setJSON(STORAGE_KEYS.examTargets, map);
        this.render();
        JobPrep.components.showToast(`Saved ${activeExam} target cutoff: ${val}`, "success");
      });
      document.getElementById("ccExamDayList")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-cc-doc]");
        if (!cb) return;
        const docMap = storage.getJSON(STORAGE_KEYS.examDayChecks, {}) || {};
        const docs = Array.isArray(docMap[activeExam]) ? docMap[activeExam] : JSON.parse(JSON.stringify(DEFAULT_EXAM_DAY_DOCS));
        const item = docs.find((d) => d.id === cb.dataset.ccDoc);
        if (item) item.done = cb.checked;
        docMap[activeExam] = docs;
        storage.setJSON(STORAGE_KEYS.examDayChecks, docMap);
        this.render();
      });

      document.getElementById("ccExamRecordForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const records = storage.getJSON(STORAGE_KEYS.examRecords, {}) || {};
        records[activeExam] = {
          appDeadline: document.getElementById("ccAppDeadline")?.value || "",
          admitDate: document.getElementById("ccAdmitDate")?.value || "",
          eligibility: (document.getElementById("ccEligibility")?.value || "").trim(),
          cutoffNote: (document.getElementById("ccCutoffNote")?.value || "").trim(),
          sourceUrl: utils.safeUrl(document.getElementById("ccSourceUrl")?.value || ""),
          updatedAt: utils.date.formatDateISO(new Date()),
        };
        storage.setJSON(STORAGE_KEYS.examRecords, records);
        this.render();
        JobPrep.components.showToast(`Saved ${activeExam} exam details & reminders.`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.examCommandCenter = examCommandCenter;
})();
