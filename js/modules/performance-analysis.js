/**
 * js/modules/performance-analysis.js — Advanced Mock & Weak-Topic Analysis
 * Pure rule-based calculations from actual mocks, SRS cards, and manual overrides.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const TRACKED_SUBJECTS = [
    "Quant",
    "Reasoning",
    "English",
    "General Awareness",
    "Current Affairs",
    "Science & Static GK",
    "Puzzles & DI",
  ];

  const performanceAnalysis = {
    getManualRatings() {
      return storage.getJSON(STORAGE_KEYS.topicRatings, {}) || {};
    },

    setManualRating(subject, level) {
      const map = this.getManualRatings();
      if (level === "auto") delete map[subject];
      else map[subject] = level; // critical | improve | moderate | strong
      storage.setJSON(STORAGE_KEYS.topicRatings, map);
      JobPrep.emit("data:changed");
    },

    analyzeMocks(examFilter = null) {
      const all = storage.getJSON(STORAGE_KEYS.mocks, []) || [];
      const list = examFilter ? all.filter((m) => m && m.exam === examFilter) : all.filter(Boolean);
      if (list.length === 0) {
        return { hasData: false, count: 0 };
      }

      const pcts = list.map((m) => ((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100);
      const avgPct = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
      const highest = Math.round(Math.max(...pcts));
      const lowest = Math.round(Math.min(...pcts));
      const accuracies = list.map((m) => Number(m.accuracy) || 0).filter((v) => v > 0);
      const avgAcc = accuracies.length
        ? Math.round(accuracies.reduce((a, b) => a + b, 0) / accuracies.length)
        : null;

      // Accuracy improvement: compare average of last half vs first half (when >= 2 mocks with accuracy)
      let accDelta = null;
      if (accuracies.length >= 2) {
        const mid = Math.floor(accuracies.length / 2);
        const first = accuracies.slice(0, mid);
        const second = accuracies.slice(mid);
        const fAvg = first.reduce((a, b) => a + b, 0) / first.length;
        const sAvg = second.reduce((a, b) => a + b, 0) / second.length;
        accDelta = Math.round(sAvg - fAvg);
      }

      // Score progression delta (latest - previous)
      const scoreDelta = pcts.length >= 2 ? Math.round(pcts[pcts.length - 1] - pcts[pcts.length - 2]) : null;

      // Repeated weak sections
      const weakMap = {};
      list.forEach((m) => {
        const w = String(m.weakSection || "").trim();
        if (w) weakMap[w] = (weakMap[w] || 0) + 1;
      });
      const repeatedMistakes = Object.entries(weakMap).sort((a, b) => b[1] - a[1]);

      // Subject trends (improving vs declining) from recorded subject marks
      const subjectTrends = [];
      [["quant", "Quant"], ["reasoning", "Reasoning"], ["english", "English"], ["ga", "General Awareness"]].forEach(([key, label]) => {
        const vals = list
          .map((m) => (m.subjects && m.subjects[key] !== "" && m.subjects[key] != null ? Number(m.subjects[key]) : null))
          .filter((v) => v !== null && !Number.isNaN(v));
        if (vals.length >= 2) {
          const delta = Number((vals[vals.length - 1] - vals[0]).toFixed(1));
          subjectTrends.push({ subject: label, first: vals[0], latest: vals[vals.length - 1], delta });
        }
      });

      return {
        hasData: true,
        count: list.length,
        avgPct,
        highest,
        lowest,
        avgAcc,
        accDelta,
        scoreDelta,
        repeatedMistakes,
        improving: subjectTrends.filter((t) => t.delta > 0),
        declining: subjectTrends.filter((t) => t.delta < 0),
        subjectTrends,
      };
    },

    classifyTopics() {
      const manual = this.getManualRatings();
      const srs = storage.getJSON(STORAGE_KEYS.srs, []) || [];
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []) || [];

      const scores = {};
      TRACKED_SUBJECTS.forEach((s) => { scores[s] = 0; });

      srs.forEach((c) => {
        if (!c || c.mastered) return;
        const k = c.subject || "General Awareness";
        scores[k] = (scores[k] || 0) + (c.difficulty === "Hard" ? 3 : 2);
      });

      mocks.forEach((m) => {
        const w = String(m.weakSection || "").trim();
        if (w) scores[w] = (scores[w] || 0) + 3;
      });

      return Object.entries(scores).map(([subject, weight]) => {
        let level = weight >= 6 ? "critical" : (weight >= 3 ? "improve" : (weight >= 1 ? "moderate" : "strong"));
        let source = "auto";
        if (manual[subject]) {
          level = manual[subject];
          source = "manual";
        }
        return { subject, weight, level, source };
      }).sort((a, b) => {
        const rank = { critical: 0, improve: 1, moderate: 2, strong: 3 };
        return (rank[a.level] - rank[b.level]) || (b.weight - a.weight);
      });
    },

    renderAdvancedMockPanel() {
      const el = document.getElementById("advMockInsights");
      if (!el) return;
      const a = this.analyzeMocks();
      if (!a.hasData) {
        el.innerHTML = `<div class="empty-state">Not enough mock data yet. Log at least one mock test to unlock highest/lowest scores, repeated mistakes &amp; subject trend analysis.</div>`;
        return;
      }

      const improvingTxt = a.improving.length ? a.improving.map((t) => `${esc(t.subject)} (+${t.delta})`).join(", ") : "Log 2+ subject marks to detect";
      const decliningTxt = a.declining.length ? a.declining.map((t) => `${esc(t.subject)} (${t.delta})`).join(", ") : "None detected";
      const topMistake = a.repeatedMistakes[0] ? `${esc(a.repeatedMistakes[0][0])} (${a.repeatedMistakes[0][1]}×)` : "None logged";

      el.innerHTML = `
        <div class="grid-4" style="margin-bottom:12px;">
          <div class="glass-sub" style="padding:12px;"><div class="field-label">Highest</div><strong style="font-size:1.25rem;color:var(--emerald-text);">${a.highest}%</strong></div>
          <div class="glass-sub" style="padding:12px;"><div class="field-label">Lowest</div><strong style="font-size:1.25rem;color:var(--rose-text);">${a.lowest}%</strong></div>
          <div class="glass-sub" style="padding:12px;"><div class="field-label">Accuracy Δ</div><strong style="font-size:1.25rem;">${a.accDelta === null ? "—" : `${a.accDelta >= 0 ? "+" : ""}${a.accDelta}%`}</strong></div>
          <div class="glass-sub" style="padding:12px;"><div class="field-label">Top Mistake</div><strong style="font-size:0.95rem;">${topMistake}</strong></div>
        </div>
        <div class="grid-2">
          <div class="glass-sub" style="padding:12px;"><span class="badge badge-emerald">Improving</span><div class="field-hint" style="margin-top:6px;">${improvingTxt}</div></div>
          <div class="glass-sub" style="padding:12px;"><span class="badge badge-rose">Declining</span><div class="field-hint" style="margin-top:6px;">${decliningTxt}</div></div>
        </div>`;
    },

    renderManualTopicControls() {
      const el = document.getElementById("manualTopicGrid");
      if (!el) return;
      const topics = this.classifyTopics();
      el.innerHTML = topics
        .map(
          (t) => `
          <div class="heatmap-tile lvl-${t.level}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong>${esc(t.subject)}</strong>
              <span class="badge badge-slate">${t.source === "manual" ? "Manual" : `Auto (${t.weight})`}</span>
            </div>
            <select class="select" style="min-height:32px;font-size:0.78rem;" data-topic-rate="${esc(t.subject)}">
              <option value="auto" ${t.source === "auto" ? "selected" : ""}>Auto-detect</option>
              <option value="critical" ${t.source === "manual" && t.level === "critical" ? "selected" : ""}>Red — Critical</option>
              <option value="improve" ${t.source === "manual" && t.level === "improve" ? "selected" : ""}>Orange — Improve</option>
              <option value="moderate" ${t.source === "manual" && t.level === "moderate" ? "selected" : ""}>Yellow — Moderate</option>
              <option value="strong" ${t.source === "manual" && t.level === "strong" ? "selected" : ""}>Green — Strong</option>
            </select>
          </div>`
        )
        .join("");
    },

    render() {
      this.renderAdvancedMockPanel();
      this.renderManualTopicControls();
    },

    init() {
      this.render();
      document.getElementById("manualTopicGrid")?.addEventListener("change", (e) => {
        const sel = e.target.closest("[data-topic-rate]");
        if (!sel) return;
        this.setManualRating(sel.dataset.topicRate, sel.value);
        JobPrep.components.showToast(`Updated ${sel.dataset.topicRate} rating.`, "info");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.performanceAnalysis = performanceAnalysis;
})();
