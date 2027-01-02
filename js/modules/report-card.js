/**
 * js/modules/report-card.js — Unified Student Preparation Report Card
 * (CSV, JSON & Printable PDF view via `window.print()`).
 *
 * Strictly reuses existing engines (`achievements`, `readinessEngine`,
 * `consistencyEngine`, `conceptMastery`). Zero duplicate analytics or fake metrics.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;
  const csvEscape = (v) => (utils.csvEscape ? utils.csvEscape(v) : `"${String(v ?? "").replace(/"/g, '""')}"`);

  function classifyReadiness(score, hasData) {
    if (!hasData || score === null) return "Not enough data yet";
    if (score >= 80) return "Strong Preparation (needs final revision)";
    if (score >= 60) return "Developing Consistency";
    if (score >= 35) return "Building Fundamentals";
    return "Preparation Started";
  }

  function buildReport() {
    const profile = storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever", examGoal: "Not set" });
    const ach = JobPrep.modules.achievements?.computeRealMetrics?.() || {
      totalXp: 0, level: { lvl: 1, name: "Beginner" }, totalMocks: 0, bestMockPct: 0,
      attemptedPyqs: 0, completedCourses: 0, totalFocusMins: 0, doneTasksAll: 0,
    };
    const cons = JobPrep.modules.consistencyEngine?.computeReport?.() || {
      currentStreak: 0, longestStreak: 0, weeklyMins: 0, activeDays30: 0,
    };
    const ready = JobPrep.modules.readinessEngine?.compute?.() || { hasData: false, score: null };
    const topics = JobPrep.modules.conceptMastery?.computeTopics?.() || [];
    const rated = topics.filter((t) => t.attempted >= 3);

    return {
      generatedAt: new Date().toISOString(),
      studentName: profile.name || "Achiever",
      targetExam: profile.examGoal || "Not set",
      readinessScore: ready.hasData ? `${ready.score}/100` : "Not enough data yet",
      readinessBand: classifyReadiness(ready.score, ready.hasData),
      studyHoursTracked: `${(ach.totalFocusMins / 60).toFixed(1)}h`,
      weeklyStudyHours: `${(cons.weeklyMins / 60).toFixed(1)}h`,
      currentStreak: `${cons.currentStreak}d (best ${cons.longestStreak}d)`,
      activeDays30: `${cons.activeDays30 || 0}/30`,
      completedTasks: ach.doneTasksAll,
      mocksLogged: ach.totalMocks,
      bestMockPct: ach.totalMocks > 0 ? `${ach.bestMockPct}%` : "Unavailable",
      attemptedPyqs: ach.attemptedPyqs,
      completedCourses: ach.completedCourses,
      totalXp: `${ach.totalXp} XP (Level ${ach.level.lvl} ${ach.level.name})`,
      ratedTopics: rated.length,
      proficientTopics: rated.filter((t) => t.status === "Proficient").length,
      weakTopics: rated.filter((t) => t.status === "Learning" || t.status === "Needs Practice").map((t) => `${t.subject}: ${t.topic}`),
      disclaimer: "Indicative tracking metric derived strictly from local logs — not a prediction of exam selection or cutoff clearance.",
    };
  }

  function render() {
    const body = document.getElementById("studentReportCardBody");
    if (!body) return;
    const r = buildReport();
    const rows = [
      ["Student / Target Exam", `${r.studentName} • ${r.targetExam}`],
      ["Readiness Index (Indicative)", `${r.readinessScore} — ${r.readinessBand}`],
      ["Total Focus Time Tracked", r.studyHoursTracked],
      ["Weekly Study Time / 30d Active", `${r.weeklyStudyHours} • ${r.activeDays30} days`],
      ["Current / Best Streak", r.currentStreak],
      ["Completed Tasks / Courses", `${r.completedTasks} tasks • ${r.completedCourses} courses`],
      ["Mock Tests Logged (Best)", `${r.mocksLogged} (${r.bestMockPct})`],
      ["Attempted PYQs", String(r.attemptedPyqs)],
      ["Rated Topics (>=3 Q)", `${r.ratedTopics} rated • ${r.proficientTopics} proficient`],
      ["Priority Focus Topics", r.weakTopics.length ? r.weakTopics.slice(0, 4).join(", ") : "None flagged (or <3 Q data)"],
      ["Real Activity XP / Level", r.totalXp],
    ];
    body.innerHTML = `
      <div class="table-wrap" style="overflow-x:auto;">
        <table class="data-table">
          <tbody>
            ${rows.map(([k, v]) => `<tr><th style="text-align:left;width:36%;">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p class="field-hint" style="margin-top:8px;">Generated: ${esc(new Date(r.generatedAt).toLocaleString("en-IN"))} • ${esc(r.disclaimer)}</p>`;
  }

  const reportCard = {
    buildReport,
    render,

    init() {
      if (!document.getElementById("studentReportCard")) return;
      render();

      document.getElementById("rcExportCsvBtn")?.addEventListener("click", () => {
        const r = buildReport();
        const rows = Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? v.join("; ") : v]);
        const csv = ["Metric,Value", ...rows.map((row) => row.map(csvEscape).join(","))].join("\n");
        utils.downloadFile("job-prep-student-report-card.csv", csv, "text/csv;charset=utf-8");
        JobPrep.components?.showToast?.("Report card exported as CSV!", "success");
      });

      document.getElementById("rcExportJsonBtn")?.addEventListener("click", () => {
        utils.downloadFile("job-prep-student-report-card.json", JSON.stringify(buildReport(), null, 2), "application/json");
        JobPrep.components?.showToast?.("Report card exported as JSON!", "success");
      });

      document.getElementById("rcPrintPdfBtn")?.addEventListener("click", () => window.print());
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.reportCard = reportCard;
})();
