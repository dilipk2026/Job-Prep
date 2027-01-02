/**
 * js/modules/formula-bank.js — Verified Mathematics & Reasoning Formula Quick Reference
 * (integrated inside existing `#section-vault`). One-click `+ SRS` saves directly
 * into the existing 1–3–7–21 Spaced Repetition queue.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { utils } = JobPrep;
  const esc = utils.escapeHtml;

  const FORMULAS = [
    { id: "f_pct_frac", cat: "Percentage", title: "Key Fraction ↔ Percentage Table", body: "1/2 = 50% | 1/3 = 33.33% | 1/4 = 25% | 1/5 = 20% | 1/6 = 16.67% | 1/7 = 14.28% | 1/8 = 12.5% | 1/9 = 11.11% | 1/11 = 9.09% | 1/12 = 8.33%" },
    { id: "f_pct_chg", cat: "Percentage", title: "Successive % Change", body: "Net % = a + b + (a×b)/100 (use negative sign for decrease). Example: +20% then −20% => −4%." },
    { id: "f_pl_basic", cat: "Profit & Loss", title: "Profit / Loss & Discount", body: "Profit% = ((SP−CP)/CP)×100 | Loss% = ((CP−SP)/CP)×100 | Discount% = ((MP−SP)/MP)×100 | MP/CP = (100+P%)/(100−D%)" },
    { id: "f_si_ci", cat: "SI & CI", title: "Simple & Compound Interest", body: "SI = (P×R×T)/100 | CI = P(1 + R/100)^T − P | 2-yr CI−SI diff = P(R/100)^2 | 3-yr CI−SI diff = P(R/100)^2 × (3 + R/100)" },
    { id: "f_work", cat: "Time & Work", title: "Combined Work & Efficiency", body: "If A takes x days & B takes y days: together = (x×y)/(x+y) days. Total Work = LCM of days; Efficiency = Work/Days. M1×D1×H1/W1 = M2×D2×H2/W2." },
    { id: "f_tsd", cat: "Speed & Distance", title: "Speed, Relative Speed & Conversion", body: "km/h → m/s: ×(5/18) | m/s → km/h: ×(18/5) | Equal-distance avg speed = 2xy/(x+y) | Opposite dir rel. speed = u+v | Same dir = |u−v|." },
    { id: "f_alg", cat: "Algebra", title: "Core Algebraic Identities", body: "(a+b)^2 = a^2+2ab+b^2 | (a−b)^2 = a^2−2ab+b^2 | a^2−b^2 = (a−b)(a+b) | (a+b)^3 = a^3+b^3+3ab(a+b) | If x+1/x=k then x^2+1/x^2 = k^2−2." },
    { id: "f_mens", cat: "Mensuration", title: "2D & 3D Key Formulas", body: "Circle: A=πr^2, C=2πr | Cylinder: V=πr^2h, CSA=2πrh | Cone: V=(1/3)πr^2h, CSA=πrl | Sphere: V=(4/3)πr^3, SA=4πr^2 | Hemisphere: V=(2/3)πr^3, TSA=3πr^2." },
    { id: "f_trig", cat: "Trigonometry", title: "Fundamental Identities", body: "sin^2θ + cos^2θ = 1 | 1 + tan^2θ = sec^2θ | 1 + cot^2θ = cosec^2θ | sin(90°−θ)=cosθ | Standard values: sin30°=1/2, sin45°=1/√2, sin60°=√3/2." },
    { id: "f_geom", cat: "Geometry", title: "Triangles & Circles Basics", body: "Angle sum of n-gon = (n−2)×180° | Diagonals = n(n−3)/2 | Heron's Area = √[s(s−a)(s−b)(s−c)] | Angle at center = 2 × angle at circumference." },
    { id: "f_reas_clock", cat: "Reasoning", title: "Clock Angle & Mirror Image", body: "Angle between hands = |30H − 5.5M| (use 360−θ if >180°). Mirror time = 11:60 − given time (or 23:60 − given time)." },
    { id: "f_reas_alpha", cat: "Reasoning", title: "Alphabet EJOTY & Opposite Pair", body: "E=5, J=10, O=15, T=20, Y=25. Opposite letter index sum = 27 (e.g. A↔Z, B↔Y, M↔N)." },
  ];

  let activeCat = "all";
  let query = "";

  function render() {
    const grid = document.getElementById("fbGrid");
    if (!grid) return;
    const q = query.trim().toLowerCase();
    const shown = FORMULAS.filter((f) => {
      if (activeCat !== "all" && f.cat !== activeCat) return false;
      if (q && !`${f.title} ${f.body} ${f.cat}`.toLowerCase().includes(q)) return false;
      return true;
    });
    grid.innerHTML = shown.length
      ? shown.map((f) => `
          <article class="resource-card">
            <span class="badge badge-purple">${esc(f.cat)}</span>
            <h3 class="resource-title">${esc(f.title)}</h3>
            <p class="resource-note" style="font-family:var(--font-mono, monospace);font-size:0.78rem;line-height:1.5;">${esc(f.body)}</p>
            <div class="resource-foot">
              <button type="button" class="btn btn-secondary btn-sm" data-fb-srs="${esc(f.id)}">+ Add to SRS</button>
            </div>
          </article>`).join("")
      : `<div class="empty-state">No formulas match your filter.</div>`;
  }

  const formulaBank = {
    render,
    init() {
      if (!document.getElementById("formulaBankCard")) return;
      const cats = Array.from(new Set(FORMULAS.map((f) => f.cat)));
      const sel = document.getElementById("fbCatSelect");
      if (sel) sel.innerHTML = `<option value="all">All Topics (${FORMULAS.length})</option>` + cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      render();

      sel?.addEventListener("change", (e) => { activeCat = e.target.value || "all"; render(); });
      document.getElementById("fbSearchInput")?.addEventListener("input", (e) => { query = e.target.value || ""; render(); });
      document.getElementById("fbGrid")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-fb-srs]");
        if (!btn || !JobPrep.modules.revision) return;
        const f = FORMULAS.find((x) => x.id === btn.dataset.fbSrs);
        if (!f) return;
        const res = JobPrep.modules.revision.addCard({
          front: `Formula: ${f.title}`,
          back: f.body,
          subject: f.cat === "Reasoning" ? "Reasoning" : "Quantitative Aptitude",
          difficulty: "Medium",
        });
        if (res && res.ok) JobPrep.components?.showToast?.(`Added "${f.title}" to 1–3–7–21 SRS!`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.formulaBank = formulaBank;
})();
