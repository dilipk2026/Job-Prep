/**
 * js/modules/study-mentor.js — Rule-Based Local Study Mentor (Zero External AI APIs)
 * Analyses live LocalStorage data (tasks, mocks, SRS, consistency, exams) and gives
 * transparent, explainable guidance with zero API keys or fabricated predictions.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PROMPTS = [
    { id: "today", label: "What should I study today?" },
    { id: "score", label: "Why is my mock score stuck?" },
    { id: "sprint", label: "Build a 7-day revision sprint" },
    { id: "ready", label: "Check my exam readiness" },
  ];

  function analyze(topic) {
    const rev = JobPrep.modules.revisionIntelligence?.computeStats() || { overdueCount: 0, dueTodayCount: 0, total: 0, mastered: 0 };
    const mock = JobPrep.modules.performanceAnalysis?.analyzeMocks() || { hasData: false, count: 0 };
    const cons = JobPrep.modules.consistencyEngine?.computeReport() || { weeklyFrequency: 0, currentStreak: 0, weeklyMins: 0 };
    const ready = JobPrep.modules.readinessEngine?.compute() || { hasData: false, score: null, categories: [] };
    const topics = JobPrep.modules.performanceAnalysis?.classifyTopics() || [];
    const weak = topics.filter((t) => t.level === "critical" || t.level === "improve").slice(0, 2);
    const exams = (JobPrep.modules.dashboard?.getExams() || [])
      .map((e) => ({ ...e, days: utils.date.daysUntil(e.date) }))
      .filter((e) => e.days >= 0)
      .sort((a, b) => a.days - b.days);
    const errs = storage.getJSON(STORAGE_KEYS.errorLog, []) || [];

    if (topic === "today") {
      const lines = ["Here is your priority game plan based on your live records:"];
      if (rev.overdueCount + rev.dueTodayCount > 0) {
        lines.push(`1. Clear ${rev.overdueCount + rev.dueTodayCount} due/overdue SRS card(s) first (${rev.overdueCount} overdue).`);
      } else {
        lines.push("1. Your SRS queue is caught up — jump straight into core practice.");
      }
      if (weak.length) {
        lines.push(`2. Spend 45m on ${weak.map((w) => w.subject).join(" & ")} (currently flagged highest weakness weight).`);
      } else {
        lines.push("2. Complete your scheduled core subject block from My Timetable.");
      }
      lines.push(`3. Stay consistent: you have logged ${cons.weeklyFrequency}/7 active days this week (${(cons.weeklyMins / 60).toFixed(1)}h total).`);
      return lines.join("\n");
    }

    if (topic === "score") {
      if (!mock.hasData) {
        return "Not enough mock data yet. Log at least 2 full mocks (with subject marks & weak sections) so I can detect patterns accurately.";
      }
      const lines = [`Based on your ${mock.count} logged mock(s) (avg ${mock.avgPct}%, range ${mock.lowest}%–${mock.highest}%):`];
      if (mock.repeatedMistakes && mock.repeatedMistakes[0]) {
        lines.push(`• Repeated weak section: "${mock.repeatedMistakes[0][0]}" appeared ${mock.repeatedMistakes[0][1]}×.`);
      }
      if (mock.accDelta !== null) {
        lines.push(`• Accuracy trend: ${mock.accDelta >= 0 ? "+" : ""}${mock.accDelta}% comparing recent vs. earlier attempts.`);
      }
      if (errs.length > 0) {
        const silly = errs.filter((e) => e.errorType === "Silly Mistake").length;
        const concept = errs.filter((e) => e.errorType === "Concept Gap").length;
        lines.push(`• Error Log split: ${concept} Concept Gap(s) vs. ${silly} Silly Mistake(s).`);
      }
      lines.push("Action: Fix your top repeated weak section in a timed 45m drill before attempting the next full mock.");
      return lines.join("\n");
    }

    if (topic === "sprint") {
      const nextExam = exams[0] ? `${exams[0].name} (${exams[0].days}d left)` : "your target exam";
      const focusSubj = weak[0] ? weak[0].subject : "Quant & Reasoning";
      return [
        `7-Day Focused Revision Sprint for ${nextExam}:`,
        `• Day 1–2: Clear ${rev.overdueCount + rev.dueTodayCount} pending SRS cards + revise ${focusSubj} notes.`,
        "• Day 3: Take 1 full timed mock + log every mistake inside Error Log.",
        "• Day 4–5: Speed Math drills + Current Affairs quiz + Vocabulary SRS.",
        "• Day 6: Sectional timed tests on your lowest-accuracy area.",
        "• Day 7: Weekly Review Sheet (Print in Analytics) + light revision only.",
      ].join("\n");
    }

    if (topic === "ready") {
      if (!ready.hasData) {
        return "Readiness status: Not enough data yet. Log tasks, focus sessions, mock tests, or SRS cards so at least 2 of the 5 weighted signals are active.";
      }
      const breakdown = ready.categories
        .map((c) => `• ${c.label} (${c.weight}%): ${c.score === null ? "No data" : `${c.score}%`}`)
        .join("\n");
      return `Indicative Readiness Score: ${ready.score}/100 (rule-based tracking metric, not a prediction):\n${breakdown}`;
    }

    // Free-text simple intent routing
    const q = String(topic || "").toLowerCase();
    if (/mock|score|acc|stuck/.test(q)) return analyze("score");
    if (/sprint|week|plan|7/.test(q)) return analyze("sprint");
    if (/ready|readiness|exam|cutoff/.test(q)) return analyze("ready");
    return analyze("today");
  }

  function appendBubble(role, text) {
    const stream = document.getElementById("mentorChatStream");
    if (!stream) return;
    const div = document.createElement("div");
    div.className = `mentor-bubble is-${role}`;
    div.textContent = text;
    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
  }

  const studyMentor = {
    getAiEndpoint() {
      const cfg = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
      return utils.safeUrl(cfg.endpointUrl || "");
    },

    async askRemoteAi(query) {
      const url = this.getAiEndpoint();
      if (!url || !url.startsWith("https://")) return null;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "ai_assist", prompt: String(query || "").slice(0, 1200) }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        return data && typeof data.reply === "string" && data.reply.trim() ? data.reply.trim() : null;
      } catch {
        return null;
      }
    },

    async ask(query, labelOverride = null) {
      appendBubble("user", labelOverride || query);
      const endpoint = this.getAiEndpoint();
      if (endpoint) {
        const remote = await this.askRemoteAi(query);
        if (remote) {
          appendBubble("mentor", `[Connected Backend AI]\n${remote}`);
          return;
        }
        appendBubble("mentor", "Backend AI endpoint was unreachable — falling back to local rule-based analysis (zero fabricated AI):");
      }
      const reply = analyze(query);
      window.setTimeout(() => appendBubble("mentor", reply), 120);
    },

    renderQuickPrompts() {
      const row = document.getElementById("mentorPromptChips");
      if (!row) return;
      row.innerHTML = PROMPTS.map((p) => `<button type="button" class="chip" data-mentor-prompt="${esc(p.id)}">${esc(p.label)}</button>`).join("");
      const badge = document.getElementById("mentorModeBadge");
      if (badge) {
        const hasAi = Boolean(this.getAiEndpoint());
        badge.textContent = hasAi ? "Optional HTTPS AI Connected (Fallback Ready)" : "Local Rule-Based Mode (No API Key)";
        badge.className = `badge ${hasAi ? "badge-emerald" : "badge-cyan"}`;
      }
    },

    init() {
      this.renderQuickPrompts();
      const cfg = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
      const epIn = document.getElementById("setAiEndpointInput");
      if (epIn) epIn.value = cfg.endpointUrl || "";
      document.getElementById("setSaveAiBtn")?.addEventListener("click", () => {
        const raw = (epIn?.value || "").trim();
        if (raw && !raw.startsWith("https://")) {
          JobPrep.components.showToast("AI backend endpoint must use https:// (never paste API keys here).", "error");
          return;
        }
        storage.setJSON(STORAGE_KEYS.aiConfig, { endpointUrl: raw });
        this.renderQuickPrompts();
        JobPrep.components.showToast(raw ? "Optional AI backend endpoint saved." : "AI endpoint cleared — local rule-based mode active.", "success");
      });
      const stream = document.getElementById("mentorChatStream");
      if (stream && stream.children.length === 0) {
        appendBubble("mentor", "Hi! I'm your local, rule-based Study Mentor. Every answer uses only your saved LocalStorage stats — zero external AI APIs or fabricated numbers. Pick a quick prompt below or ask a question!");
      }

      document.getElementById("mentorPromptChips")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-mentor-prompt]");
        if (!btn) return;
        const p = PROMPTS.find((x) => x.id === btn.dataset.mentorPrompt);
        if (p) this.ask(p.id, p.label);
      });

      document.getElementById("mentorAskForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("mentorQuestionInput");
        const q = (input?.value || "").trim();
        if (!q) return;
        input.value = "";
        this.ask(q);
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studyMentor = studyMentor;
})();
