/**
 * js/modules/readiness-engine.js — Explainable Weighted Exam Readiness Score (0–100)
 *
 * Weights (exact specification):
 *  - Mock test performance : 30%
 *  - Subject coverage      : 20%
 *  - Revision completion   : 20%
 *  - Study consistency     : 15%
 *  - Accuracy improvement  : 15%
 *
 * Honest tracking metric — NEVER fabricates scores when data is missing.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;

  const RING_CIRC = 2 * Math.PI * 68;

  const WEIGHTS = {
    mockPerf: 0.30,
    subjectCoverage: 0.20,
    revisionComp: 0.20,
    consistency: 0.15,
    accuracyDelta: 0.15,
  };

  const readinessEngine = {
    WEIGHTS,

    /** Pure calculation returning null when insufficient real data exists. */
    compute(examFilter = null) {
      const mockReport = JobPrep.modules.performanceAnalysis?.analyzeMocks(examFilter) || { hasData: false };
      const consReport = JobPrep.modules.consistencyEngine?.computeReport() || { hasData: false };
      const revReport = JobPrep.modules.revisionIntelligence?.computeStats() || { hasData: false };

      // Subject coverage from custom/base tasks completed across last 30 days
      const coveredSubjects = new Set();
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).forEach((k) => {
        (storage.getJSON(k, []) || []).forEach((t) => {
          if (t && t.completed && t.category) coveredSubjects.add(t.category);
        });
      });
      const hasCoverage = coveredSubjects.size > 0;
      const subjectCovScore = hasCoverage ? Math.min(100, Math.round((coveredSubjects.size / 6) * 100)) : null;

      // Component scores (0–100 or null when missing)
      const mockPerfScore = mockReport.hasData ? mockReport.avgPct : null;
      const revisionScore = revReport.hasData ? (revReport.retentionPct ?? 0) : null;
      const consistencyScore = consReport.hasData ? consReport.score : null;
      let accImpScore = null;
      if (mockReport.hasData && mockReport.accDelta !== null) {
        accImpScore = Math.max(0, Math.min(100, 50 + mockReport.accDelta * 2.5));
      } else if (mockReport.hasData && mockReport.avgAcc !== null) {
        accImpScore = mockReport.avgAcc;
      }

      const categories = [
        { key: "mockPerf", label: "Mock Performance", weight: 30, score: mockPerfScore },
        { key: "subjectCoverage", label: "Subject Coverage", weight: 20, score: subjectCovScore },
        { key: "revisionComp", label: "Revision Completion", weight: 20, score: revisionScore },
        { key: "consistency", label: "Study Consistency", weight: 15, score: consistencyScore },
        { key: "accuracyDelta", label: "Accuracy Improvement", weight: 15, score: accImpScore },
      ];

      // Require at least 2 real signals before publishing an overall composite score
      const available = categories.filter((c) => c.score !== null);
      if (available.length < 2) {
        return {
          hasData: false,
          score: null,
          categories,
          improvements: ["Log study tasks, focus sessions, mock tests, or SRS cards to calculate your readiness score."],
        };
      }

      // Normalize weights across available categories so missing categories never fake 0s
      const weightSum = available.reduce((s, c) => s + c.weight, 0);
      const weightedTotal = available.reduce((s, c) => s + c.score * (c.weight / weightSum), 0);
      const score = Math.round(weightedTotal);

      const improvements = available
        .filter((c) => c.score < 70)
        .sort((a, b) => a.score - b.score)
        .map((c) => `${c.label} is currently ${c.score}% — prioritize this area for the biggest lift.`);

      return { hasData: true, score, categories, improvements, activeSignals: available.length };
    },

    recordSnapshot(score) {
      if (score === null) return;
      const todayISO = dateU.formatDateISO(new Date());
      const log = storage.getJSON(STORAGE_KEYS.readinessLog, []) || [];
      const existing = log.find((e) => e && e.date === todayISO);
      if (existing) existing.score = score;
      else log.push({ date: todayISO, score });
      storage.setJSON(STORAGE_KEYS.readinessLog, log.slice(-30));
    },

    getTrend() {
      return storage.getJSON(STORAGE_KEYS.readinessLog, []) || [];
    },

    render() {
      const res = this.compute();
      if (res.hasData) this.recordSnapshot(res.score);

      const ring = document.getElementById("readinessRingFill");
      const scoreEl = document.getElementById("readinessScoreNum");
      const labelEl = document.getElementById("readinessScoreLabel");
      const catsEl = document.getElementById("readinessCatsList");
      const impEl = document.getElementById("readinessImproveList");

      if (ring) {
        ring.style.strokeDasharray = `${RING_CIRC}`;
        ring.style.strokeDashoffset = res.hasData ? `${RING_CIRC * (1 - res.score / 100)}` : `${RING_CIRC}`;
      }
      if (scoreEl) scoreEl.textContent = res.hasData ? String(res.score) : "—";
      if (labelEl) labelEl.textContent = res.hasData ? "Indicative / 100" : "Not enough data";

      if (catsEl) {
        catsEl.innerHTML = res.categories
          .map((c) => {
            const pct = c.score === null ? 0 : c.score;
            const cls = pct >= 75 ? "emerald" : (pct >= 50 ? "cyan" : "amber");
            return `
              <div class="subject-perf-row">
                <div class="subject-perf-meta">
                  <span>${c.label} <span class="text-muted">(${c.weight}%)</span></span>
                  <span>${c.score === null ? "No data" : `${c.score}%`}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${cls}" style="width:${pct}%"></div>
                </div>
              </div>`;
          })
          .join("");
      }

      if (impEl) {
        impEl.textContent = res.improvements.length
          ? res.improvements[0]
          : "Balanced progress across all tracked categories — keep your streak steady.";
      }

      // Historical Readiness Trend chart inside Analytics
      const trendEl = document.getElementById("analyticsReadinessChart");
      if (trendEl) {
        const trend = this.getTrend().map((e) => ({ label: e.date.slice(5), value: e.score }));
        trendEl.innerHTML = utils.charts.renderLineChartSvg(trend, {
          maxVal: 100,
          unit: "",
          color: "#8b5cf6",
          gradId: "jpReadyGrad",
          emptyText: "Readiness trend builds automatically as you study on multiple days.",
        });
      }
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.readinessEngine = readinessEngine;
})();
