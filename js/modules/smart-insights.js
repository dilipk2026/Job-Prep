/**
 * js/modules/smart-insights.js — Explainable Rule-Based Insights Generator
 * Every insight maps strictly to a real metric from LocalStorage.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { utils } = JobPrep;
  const esc = utils.escapeHtml;

  const smartInsights = {
    generate() {
      const insights = [];
      const mock = JobPrep.modules.performanceAnalysis?.analyzeMocks() || { hasData: false };
      const cons = JobPrep.modules.consistencyEngine?.computeReport() || { hasData: false };
      const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { hasData: false };
      const topics = JobPrep.modules.performanceAnalysis?.classifyTopics() || [];

      if (mock.hasData && mock.accDelta !== null && mock.accDelta !== 0) {
        insights.push({
          tone: mock.accDelta > 0 ? "good" : "warn",
          tag: mock.accDelta > 0 ? "Improving" : "Watch",
          text: mock.accDelta > 0
            ? `Your mock accuracy has improved by +${mock.accDelta}% across recent attempts.`
            : `Your mock accuracy dipped by ${mock.accDelta}% recently — slow down and review errors.`,
        });
      }

      if (rev.overdueCount > 0) {
        insights.push({
          tone: "high",
          tag: "Urgent",
          text: `You have ${rev.overdueCount} overdue revision card(s) waiting in the 1–3–7–21 queue.`,
        });
      }

      if (cons.hasData && cons.prevWeeklyFrequency > 0 && cons.weeklyFrequency < cons.prevWeeklyFrequency) {
        insights.push({
          tone: "warn",
          tag: "Consistency",
          text: `Weekly study consistency decreased (${cons.weeklyFrequency}/7 days vs ${cons.prevWeeklyFrequency}/7 last week).`,
        });
      } else if (cons.hasData && cons.weeklyFrequency >= 5) {
        insights.push({
          tone: "good",
          tag: "Momentum",
          text: `Strong consistency: you studied ${cons.weeklyFrequency} out of the last 7 days (${cons.currentStreak}d streak).`,
        });
      }

      const critical = topics.find((t) => t.level === "critical");
      if (critical) {
        insights.push({
          tone: "high",
          tag: "Weak Area",
          text: `${critical.subject} requires additional focused practice (flagged critical from logged data).`,
        });
      }

      if (insights.length === 0) {
        insights.push({
          tone: "info",
          tag: "Getting Started",
          text: "Log study sessions, mock scores, or SRS revision cards to unlock personalized rule-based insights.",
        });
      }

      return insights.slice(0, 5);
    },

    render() {
      const el = document.getElementById("smartInsightsList");
      if (!el) return;
      el.innerHTML = this.generate()
        .map(
          (i) => `
          <div class="insight-item is-${i.tone}">
            <span style="font-size:0.86rem;">${esc(i.text)}</span>
            <span class="badge badge-slate">${esc(i.tag)}</span>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.smartInsights = smartInsights;
})();
