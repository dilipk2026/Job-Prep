/**
 * js/modules/roadmap-180.js — 180-Day Competitive Exam Roadmap (2–3 hrs/day)
 * Interactive 6-phase tracker persisted locally in LocalStorage.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PHASES = [
    {
      id: "p1",
      days: "Days 1–30",
      title: "Phase 1: Core Foundation",
      color: "var(--accent-purple)",
      milestones: [
        "Percentage, Ratio & Average fundamentals",
        "Basic Reasoning (Series, Coding-Decoding, Analogy)",
        "Grammar tenses & daily 10 vocabulary words",
        "Indian Polity basic articles & History timeline",
      ],
    },
    {
      id: "p2",
      days: "Days 31–60",
      title: "Phase 2: Arithmetic & Core GS",
      color: "var(--accent-blue)",
      milestones: [
        "Profit/Loss, SI/CI, Time & Work, TSD",
        "Syllogism, Blood Relations, Direction & Seating",
        "Reading Comprehension & Cloze Test practice",
        "Geography (Rivers, Soil, Climate) & General Science",
      ],
    },
    {
      id: "p3",
      days: "Days 61–90",
      title: "Phase 3: Advanced Topics & UP/State GK",
      color: "#0891b2",
      milestones: [
        "Algebra, Geometry, Trigonometry & Mensuration / DI",
        "Puzzles & Data Sufficiency drills",
        "Hindi Grammar / Essay & Computer basics",
        "Indian Economy, Budget & UP Special GK",
      ],
    },
    {
      id: "p4",
      days: "Days 91–120",
      title: "Phase 4: PYQ Bank & Sectional Speed",
      color: "var(--emerald)",
      milestones: [
        "Solve 500+ topic-wise Previous Year Questions",
        "Log every error in Wrong-Answer Notebook",
        "Daily 15-min Speed Math calculation drill",
        "Weekly sectional timed tests (Quant/Reasoning/English)",
      ],
    },
    {
      id: "p5",
      days: "Days 121–150",
      title: "Phase 5: Full-Length Mock Tests",
      color: "var(--amber)",
      milestones: [
        "Attempt 2 full-length CBT mocks every week",
        "Post-mock analysis & weak-topic remediation",
        "Revise 6-month Current Affairs & Govt Schemes",
        "Clear all overdue 1–3–7–21 SRS flashcards",
      ],
    },
    {
      id: "p6",
      days: "Days 151–180",
      title: "Phase 6: Peak Revision & Exam Readiness",
      color: "#e11d48",
      milestones: [
        "Full Formula Sheet & Static GK rapid revision",
        "Re-attempt bookmarked & wrong-answer questions",
        "Attempt final 6–8 exam-pattern mock tests",
        "Maintain steady sleep, speed & accuracy routine",
      ],
    },
  ];

  function getState() {
    const raw = storage.getJSON(STORAGE_KEYS.roadmap180, null);
    return raw && typeof raw === "object"
      ? { dailyHours: Number(raw.dailyHours) || 2.5, checks: raw.checks || {} }
      : { dailyHours: 2.5, checks: {} };
  }

  function saveState(st) {
    storage.setJSON(STORAGE_KEYS.roadmap180, st);
  }

  const roadmap180 = {
    render() {
      const wrap = document.getElementById("roadmap180Container");
      if (!wrap) return;
      const st = getState();
      const mins = Math.round(st.dailyHours * 60);
      const split = [
        { label: "Quant / Maths", pct: 32, color: "var(--accent-purple)" },
        { label: "Reasoning", pct: 20, color: "var(--accent-blue)" },
        { label: "English / Hindi", pct: 18, color: "#0891b2" },
        { label: "GK / UP Special / CA", pct: 18, color: "var(--emerald)" },
        { label: "Revision & Quiz", pct: 12, color: "var(--amber)" },
      ];

      let total = 0;
      let done = 0;
      PHASES.forEach((p) =>
        p.milestones.forEach((_, idx) => {
          total += 1;
          if (st.checks[`${p.id}_${idx}`]) done += 1;
        })
      );
      const pct = total ? Math.round((done / total) * 100) : 0;

      wrap.innerHTML = `
        <div class="card-head" style="flex-wrap:wrap;">
          <div>
            <h2 class="card-title">180-Day Preparation Roadmap (${esc(st.dailyHours)} hrs/day)</h2>
            <p class="card-subtitle">Structured 2–3 hr/day routine with subject split &amp; interactive milestones</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label for="roadmapHoursSelect" class="field-label" style="margin:0;">Daily Target:</label>
            <select id="roadmapHoursSelect" class="select" style="width:auto;min-height:34px;">
              ${[2, 2.5, 3, 4].map((h) => `<option value="${h}" ${st.dailyHours === h ? "selected" : ""}>${h} hrs/day</option>`).join("")}
            </select>
            <span class="badge badge-emerald">${done}/${total} (${pct}%)</span>
          </div>
        </div>
        <div class="exam-progress-track">
          <div class="exam-progress-fill" style="width:${pct}%;"></div>
        </div>
        <div class="roadmap-split-bar" aria-label="Daily subject time split">
          ${split.map((s) => `<div style="width:${s.pct}%;background:${s.color};" title="${esc(s.label)}: ${Math.round((mins * s.pct) / 100)} min"></div>`).join("")}
        </div>
        <div class="roadmap-split-legend">
          ${split.map((s) => `<span><strong style="color:${s.color};">●</strong> ${esc(s.label)} — ${Math.round((mins * s.pct) / 100)}m</span>`).join("")}
        </div>
        <div class="roadmap-phase-grid">
          ${PHASES.map((p) => {
            const pDone = p.milestones.filter((_, i) => st.checks[`${p.id}_${i}`]).length;
            return `
              <div class="roadmap-phase-card">
                <div class="roadmap-phase-head">
                  <div>
                    <span class="badge badge-slate">${esc(p.days)}</span>
                    <div style="font-weight:650;font-size:0.9rem;color:var(--text-primary);margin-top:4px;">${esc(p.title)}</div>
                  </div>
                  <span class="badge ${pDone === p.milestones.length ? "badge-emerald" : "badge-cyan"}">${pDone}/${p.milestones.length}</span>
                </div>
                ${p.milestones
                  .map((m, idx) => {
                    const key = `${p.id}_${idx}`;
                    const checked = Boolean(st.checks[key]);
                    return `
                      <label class="roadmap-milestone ${checked ? "is-done" : ""}">
                        <input type="checkbox" data-rm-key="${esc(key)}" ${checked ? "checked" : ""} />
                        <span>${esc(m)}</span>
                      </label>`;
                  })
                  .join("")}
              </div>`;
          }).join("")}
        </div>`;
    },

    init() {
      this.render();
      const wrap = document.getElementById("roadmap180Container");
      wrap?.addEventListener("change", (e) => {
        if (e.target.id === "roadmapHoursSelect") {
          const st = getState();
          st.dailyHours = Math.max(1, Math.min(12, Number(e.target.value) || 2.5));
          saveState(st);
          this.render();
          return;
        }
        const cb = e.target.closest("[data-rm-key]");
        if (!cb) return;
        const st = getState();
        if (cb.checked) st.checks[cb.dataset.rmKey] = true;
        else delete st.checks[cb.dataset.rmKey];
        saveState(st);
        this.render();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.roadmap180 = roadmap180;
})();
