/**
 * js/modules/recommendation-engine.js — Explainable Rule-Based Recommendations
 * Actions: Accept, Dismiss, Convert to Study Task, Mark Completed.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const recommendationEngine = {
    getStates() {
      return storage.getJSON(STORAGE_KEYS.recStates, {}) || {};
    },

    setState(id, status) {
      const map = this.getStates();
      map[id] = status; // accepted | dismissed | completed
      storage.setJSON(STORAGE_KEYS.recStates, map);
      this.render();
    },

    generate() {
      const recs = [];
      const states = this.getStates();
      const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { overdueCount: 0, dueTodayCount: 0 };
      const topics = JobPrep.modules.performanceAnalysis?.classifyTopics() || [];
      const exams = JobPrep.modules.dashboard?.getExams() || [];
      const cons = JobPrep.modules.consistencyEngine?.computeReport() || { weeklyFrequency: 0 };
      const mockCount = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).length;
      const caUnread = (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).filter((c) => c && !c.read).length;

      if (rev.overdueCount > 0) {
        recs.push({
          id: `rec_overdue_${rev.overdueCount}`,
          severity: "high",
          title: `Clear ${rev.overdueCount} overdue revision card(s)`,
          reason: "Overdue items decay fastest on the 1–3–7–21 curve.",
          durationMin: Math.min(45, Math.max(15, rev.overdueCount * 5)),
          category: "Revision",
        });
      }

      const critical = topics.find((t) => t.level === "critical" || (t.level === "improve" && t.weight > 0));
      if (critical) {
        recs.push({
          id: `rec_weak_${critical.subject.replace(/\W+/g, "_")}`,
          severity: "warn",
          title: `Revise ${critical.subject} for 30–45 minutes`,
          reason: `Flagged as ${critical.level} (weight ${critical.weight}) from your logged data.`,
          durationMin: 35,
          category: critical.subject,
        });
      }

      const soonExam = exams
        .map((e) => ({ ...e, days: utils.date.daysUntil(e.date) }))
        .filter((e) => e.days >= 0 && e.days <= 45)
        .sort((a, b) => a.days - b.days)[0];

      if (soonExam) {
        recs.push({
          id: `rec_mock_${soonExam.id}`,
          severity: "info",
          title: `Take a full mock for ${soonExam.name}`,
          reason: `Only ${soonExam.days} day(s) remaining (${mockCount} mocks logged so far).`,
          durationMin: 60,
          category: "Mock Test",
        });
      }

      if (caUnread > 0) {
        recs.push({
          id: "rec_ca_unread",
          severity: "info",
          title: `Revise ${caUnread} unread current affairs note(s)`,
          reason: "Quick daily reading prevents backlog before exams.",
          durationMin: 20,
          category: "Current Affairs",
        });
      }

      if (cons.weeklyFrequency < 4) {
        recs.push({
          id: "rec_consistency",
          severity: "good",
          title: "Complete one short 25m focus block today",
          reason: `Logged ${cons.weeklyFrequency}/7 active days this week — small wins build streaks.`,
          durationMin: 25,
          category: "Revision",
        });
      }

      return recs
        .filter((r) => states[r.id] !== "dismissed")
        .map((r) => ({ ...r, status: states[r.id] || "new" }));
    },

    convertToTask(rec) {
      if (!JobPrep.modules.tasks) return;
      const list = JobPrep.modules.tasks.getTasks();
      list.unshift({
        id: utils.uid("task"),
        text: rec.title,
        priority: rec.severity === "high" ? "High" : "Medium",
        category: rec.category || "Revision",
        durationMin: rec.durationMin || 30,
        dueDate: utils.date.formatDateISO(new Date()),
        reminderTime: "",
        completed: false,
        source: "recommendation",
      });
      JobPrep.modules.tasks.saveTasks(list);
      this.setState(rec.id, "accepted");
      JobPrep.components.showToast(`Added "${rec.title}" to Study Tasks!`, "success");
    },

    render() {
      const el = document.getElementById("smartRecommendationsList");
      if (!el) return;
      const recs = this.generate();
      if (recs.length === 0) {
        el.innerHTML = `<div class="empty-state">You're on top of everything! Log more tasks, mocks, or SRS cards to surface new recommendations.</div>`;
        return;
      }

      el.innerHTML = recs
        .map(
          (r) => `
          <div class="insight-item is-${r.severity}">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:0.89rem;">${esc(r.title)}</strong>
                ${r.status === "accepted" ? `<span class="badge badge-cyan">Accepted</span>` : ""}
                ${r.status === "completed" ? `<span class="badge badge-emerald">Completed</span>` : ""}
              </div>
              <p class="field-hint" style="margin-top:4px;">${esc(r.reason)}</p>
            </div>
            <div class="task-actions" style="flex-wrap:wrap;justify-content:flex-end;">
              ${r.status !== "completed" ? `<button type="button" class="btn btn-primary btn-sm" data-rec-task="${esc(r.id)}">+ Task</button>` : ""}
              ${r.status === "new" ? `<button type="button" class="btn btn-secondary btn-sm" data-rec-accept="${esc(r.id)}">Accept</button>` : ""}
              ${r.status !== "completed" ? `<button type="button" class="btn btn-emerald btn-sm" data-rec-done="${esc(r.id)}">Done</button>` : ""}
              <button type="button" class="icon-btn" data-rec-dismiss="${esc(r.id)}" title="Dismiss">✕</button>
            </div>
          </div>`
        )
        .join("");
    },

    init() {
      this.render();
      document.getElementById("smartRecommendationsList")?.addEventListener("click", (e) => {
        const recs = this.generate();
        const taskBtn = e.target.closest("[data-rec-task]");
        if (taskBtn) {
          const rec = recs.find((r) => r.id === taskBtn.dataset.recTask);
          if (rec) this.convertToTask(rec);
          return;
        }
        const acceptBtn = e.target.closest("[data-rec-accept]");
        if (acceptBtn) { this.setState(acceptBtn.dataset.recAccept, "accepted"); return; }
        const doneBtn = e.target.closest("[data-rec-done]");
        if (doneBtn) { this.setState(doneBtn.dataset.recDone, "completed"); JobPrep.components.showToast("Recommendation marked complete!", "success"); return; }
        const disBtn = e.target.closest("[data-rec-dismiss]");
        if (disBtn) { this.setState(disBtn.dataset.recDismiss, "dismissed"); }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.recommendationEngine = recommendationEngine;
})();
