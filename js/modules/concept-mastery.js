/**
 * js/modules/concept-mastery.js — Explainable Topic Concept Mastery Tracker
 * (integrated inside existing `#section-intelligence`).
 *
 * Strictly aggregates real local attempt records (`pyqBank`, `mockEngineResults`,
 * `wrongNotebook`). Enforces a >= 3-attempt threshold before assigning mastery
 * labels so students are never labeled weak from insufficient data.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const MIN_SAMPLE = 3;

  function computeTopics() {
    const map = {};
    const ensure = (subject, topic) => {
      const s = String(subject || "General").trim() || "General";
      const t = String(topic || s).trim() || s;
      const key = `${s}||${t}`.toLowerCase();
      if (!map[key]) map[key] = { subject: s, topic: t, attempted: 0, correct: 0, wrongNb: 0 };
      return map[key];
    };

    // 1. PYQ Bank attempts
    (storage.getJSON(STORAGE_KEYS.pyqBank, []) || []).forEach((q) => {
      if (!q || !q.lastAttempt) return;
      const rec = ensure(q.subject, q.topic);
      rec.attempted += 1;
      if (q.lastAttempt.correct) rec.correct += 1;
    });

    // 2. CBT Mock Engine question review rows (no double-count with PYQ)
    (storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || []).forEach((res) => {
      if (!res || !Array.isArray(res.review)) return;
      res.review.forEach((r) => {
        if (!r || r.selectedIndex === undefined || r.selectedIndex === null || r.selectedIndex < 0) return;
        const rec = ensure(r.subject || res.exam, r.topic || r.subject);
        rec.attempted += 1;
        if (r.isCorrect) rec.correct += 1;
      });
    });

    // 3. Wrong-Answer Notebook count (signals revision urgency)
    (storage.getJSON(STORAGE_KEYS.wrongNotebook, []) || []).forEach((w) => {
      if (!w) return;
      const rec = ensure(w.subject, w.topic);
      rec.wrongNb += Number(w.repeatCount) || 1;
    });

    return Object.values(map).map((r) => {
      const acc = r.attempted > 0 ? Math.round((r.correct / r.attempted) * 100) : null;
      let status = "Need more data (<3 Q)";
      let badge = "badge-slate";
      let action = "Attempt at least 3 questions for a reliable mastery estimate.";

      if (r.wrongNb >= 2 && r.attempted < MIN_SAMPLE) {
        status = "Ready for Revision";
        badge = "badge-amber";
        action = "Review saved mistakes in Wrong-Answer Notebook.";
      } else if (r.attempted >= MIN_SAMPLE) {
        if (r.wrongNb >= 3 && acc < 75) {
          status = "Ready for Revision";
          badge = "badge-amber";
          action = "Repeated mistakes detected — revise concept & re-attempt saved errors.";
        } else if (acc >= 80) {
          status = "Proficient";
          badge = "badge-emerald";
          action = "Maintain with spaced revision or try timed higher-difficulty drills.";
        } else if (acc >= 65) {
          status = "Improving";
          badge = "badge-cyan";
          action = "Practice 10 moderate questions to push accuracy above 80%.";
        } else if (acc >= 40) {
          status = "Needs Practice";
          badge = "badge-amber";
          action = "Review formulas & run a focused Learning-Mode drill.";
        } else {
          status = "Learning";
          badge = "badge-rose";
          action = "Start from beginner lessons & solved examples before timed tests.";
        }
      }

      return { ...r, acc, status, badge, action };
    }).sort((a, b) => (a.acc ?? 999) - (b.acc ?? 999));
  }

  function render() {
    const box = document.getElementById("cmTopicList");
    const sumEl = document.getElementById("cmSummaryBadge");
    if (!box) return;
    const topics = computeTopics();
    const qualified = topics.filter((t) => t.attempted >= MIN_SAMPLE);
    if (sumEl) sumEl.textContent = `${qualified.length} rated topic(s) • ${topics.length} tracked`;

    if (!topics.length) {
      box.innerHTML = `<div class="empty-state">No topic attempts logged yet. Practice inside PYQ Bank, CBT Mock Engine, or the Verified Practice Generator to build your adaptive mastery profile (minimum 3 Q/topic required).</div>`;
      return;
    }

    box.innerHTML = topics.slice(0, 24).map((t) => `
      <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
        <div class="dash-mini-copy">
          <div class="dash-mini-title">${esc(t.subject)} — ${esc(t.topic)}</div>
          <div class="dash-mini-meta">${t.attempted} attempt(s)${t.acc !== null ? ` • ${t.acc}% accuracy` : ""}${t.wrongNb ? ` • ${t.wrongNb} saved error(s)` : ""} — ${esc(t.action)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="badge ${t.badge}">${esc(t.status)}</span>
          <button type="button" class="btn btn-secondary btn-sm" data-cm-practice="${esc(t.topic)}">Practice →</button>
          <button type="button" class="btn btn-ghost btn-sm" data-cm-mentor="${esc(t.subject)}: ${esc(t.topic)}">Ask Mentor</button>
        </div>
      </div>`).join("");
  }

  const conceptMastery = {
    computeTopics,
    render,

    init() {
      if (!document.getElementById("conceptMasteryCard")) return;
      render();

      document.getElementById("cmExportReportBtn")?.addEventListener("click", () => {
        const topics = computeTopics();
        utils.downloadFile(
          "job-prep-mastery-report.json",
          JSON.stringify({ exportedAt: new Date().toISOString(), minSampleThreshold: MIN_SAMPLE, topics }, null, 2),
          "application/json"
        );
        JobPrep.components?.showToast?.("Concept mastery report exported!", "success");
      });

      document.getElementById("cmTopicList")?.addEventListener("click", (e) => {
        const pr = e.target.closest("[data-cm-practice]");
        if (pr) {
          JobPrep.navigation?.switchView("practice");
          return;
        }
        const mn = e.target.closest("[data-cm-mentor]");
        if (mn) {
          JobPrep.navigation?.switchView("mentor");
          const inp = document.getElementById("mentorQuestionInput");
          if (inp) {
            inp.value = `Help me improve my understanding and speed in: ${mn.dataset.cmMentor}`;
            inp.focus();
          }
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.conceptMastery = conceptMastery;
})();
