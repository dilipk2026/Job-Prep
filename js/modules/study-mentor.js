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

  const HISTORY_KEY = "examTracker_mentorHistory_v20";
  const USAGE_KEY = "examTracker_mentorUsage_v20";
  const DAILY_AI_LIMIT = 30;

  const PROMPTS = [
    { id: "today", label: "What should I study today?" },
    { id: "score", label: "Why is my mock score stuck?" },
    { id: "sprint", label: "Build a 7-day revision sprint" },
    { id: "ready", label: "Check my exam readiness" },
    { id: "math", label: "Math Tutor tip (weak topics)" },
    { id: "upgk", label: "UP GK revision checklist" },
  ];

  function loadUsage() {
    const today = utils.date.formatDateISO(new Date());
    const u = storage.getJSON(USAGE_KEY, null);
    return u && u.date === today ? u : { date: today, count: 0 };
  }

  function bumpUsage() {
    const u = loadUsage();
    u.count += 1;
    storage.setJSON(USAGE_KEY, u);
    return u.count;
  }

  function getTutorContext() {
    return {
      exam: document.getElementById("mentorExamSelect")?.value || "SSC CGL",
      lang: document.getElementById("mentorLangSelect")?.value || "English",
      subject: document.getElementById("mentorSubjectSelect")?.value || "General Coach",
    };
  }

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

    if (topic === "math") {
      return "Mathematics Tutor (Local Study Guide):\n• Revise core formulas daily: Percentage, Ratio, Profit/Loss, SI/CI, Time & Work.\n• Do a 15-min Speed Math drill before attempting quantitative mock sections.\n• Log every calculation mistake inside Wrong-Answer Notebook.\n(Connect an optional HTTPS AI backend in Settings for live step-by-step custom problem solving.)";
    }
    if (topic === "upgk") {
      return "Uttar Pradesh GK Checklist (Local Guide):\n• History: Mahajanapadas, 1857 Revolt (Meerut/Lucknow/Jhansi), Freedom Movement.\n• Geography: 75 districts, 18 divisions, Ganga-Yamuna-Gomti-Ghaghara basins.\n• Culture & Economy: Kathak, ODOP, Kumbh Mela, UP Budget & State Schemes.\nOpen Current Affairs → UP GK tab to check off each pillar and add SRS cards.";
    }

    // Free-text simple intent routing
    const q = String(topic || "").toLowerCase();
    if (/math|quant|percent|ratio|algebra|geometry/.test(q)) return analyze("math");
    if (/up gk|uttar pradesh|uppsc|upsssc|lekhpal/.test(q)) return analyze("upgk");
    if (/mock|score|acc|stuck/.test(q)) return analyze("score");
    if (/sprint|week|plan|7/.test(q)) return analyze("sprint");
    if (/ready|readiness|exam|cutoff/.test(q)) return analyze("ready");
    return analyze("today");
  }

  function appendBubble(role, text, persist = true) {
    const stream = document.getElementById("mentorChatStream");
    if (!stream) return;
    const div = document.createElement("div");
    div.className = `mentor-bubble is-${role}`;
    const span = document.createElement("div");
    span.style.whiteSpace = "pre-line";
    span.textContent = text;
    div.appendChild(span);
    if (role === "mentor") {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-ghost btn-sm";
      copyBtn.style.marginTop = "6px";
      copyBtn.style.padding = "2px 8px";
      copyBtn.style.fontSize = "0.72rem";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => {
        navigator.clipboard?.writeText(text).then(() => JobPrep.components.showToast("Answer copied!", "success")).catch(() => {});
      });
      div.appendChild(copyBtn);
    }
    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
    if (persist) {
      const hist = storage.getJSON(HISTORY_KEY, []) || [];
      hist.push({ role, text, at: new Date().toISOString() });
      storage.setJSON(HISTORY_KEY, hist.slice(-40));
      if (role === "mentor") JobPrep.modules.voiceTutor?.onMentorReply?.(text);
    }
  }

  const studyMentor = {
    getAiEndpoint() {
      const cfg = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
      if (!cfg.consent) return ""; // Explicit opt-in required before sending prompts externally
      return utils.safeUrl(cfg.endpointUrl || "");
    },

    _aiCalls: [],

    async askRemoteAi(query) {
      const url = this.getAiEndpoint();
      if (!url || !url.startsWith("https://")) return null;
      const now = Date.now();
      this._aiCalls = this._aiCalls.filter((t) => now - t < 60000);
      if (this._aiCalls.length >= 10) {
        JobPrep.components.showToast("AI rate limit reached (10/min). Using local analysis.", "warn");
        return null;
      }
      const usage = loadUsage();
      if (usage.count >= DAILY_AI_LIMIT) {
        JobPrep.components.showToast(`Daily AI limit reached (${DAILY_AI_LIMIT}/day). Using local rule-based mode.`, "warn");
        return null;
      }
      this._aiCalls.push(now);
      const ctx = getTutorContext();
      const contextualPrompt = `[Exam: ${ctx.exam} | Subject: ${ctx.subject} | Reply Language: ${ctx.lang} | Level: Beginner-friendly | Label generated practice questions as Practice, never official PYQs]\n\n${String(query || "").slice(0, 950)}`;

      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? window.setTimeout(() => ctrl.abort(), 12000) : null;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "ai_assist", prompt: contextualPrompt }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data && typeof data.reply === "string" && data.reply.trim()) {
          bumpUsage();
          this.renderQuickPrompts();
          return data.reply.trim();
        }
        return null;
      } catch {
        return null;
      } finally {
        if (timer) window.clearTimeout(timer);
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
        const u = loadUsage();
        badge.textContent = hasAi
          ? `HTTPS AI Connected (${u.count}/${DAILY_AI_LIMIT} today)`
          : "Local Rule-Based Mode (No API Key)";
        badge.className = `badge ${hasAi ? "badge-emerald" : "badge-cyan"}`;
      }
    },

    init() {
      this.renderQuickPrompts();
      const cfg = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
      const epIn = document.getElementById("setAiEndpointInput");
      const consentCb = document.getElementById("setAiConsentToggle");
      if (epIn) epIn.value = cfg.endpointUrl || "";
      if (consentCb) consentCb.checked = Boolean(cfg.consent);
      consentCb?.addEventListener("change", () => {
        const cur = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
        storage.setJSON(STORAGE_KEYS.aiConfig, { ...cur, consent: consentCb.checked });
        this.renderQuickPrompts();
        JobPrep.components.showToast(
          consentCb.checked ? "External AI consent enabled (HTTPS proxy only)." : "External AI disabled — 100% local mode.",
          "info"
        );
      });
      document.getElementById("setSaveAiBtn")?.addEventListener("click", () => {
        const raw = (epIn?.value || "").trim();
        if (raw && !raw.startsWith("https://")) {
          JobPrep.components.showToast("AI backend endpoint must use https:// (never paste API keys here).", "error");
          return;
        }
        const cur = storage.getJSON(STORAGE_KEYS.aiConfig, {}) || {};
        storage.setJSON(STORAGE_KEYS.aiConfig, { ...cur, endpointUrl: raw });
        this.renderQuickPrompts();
        JobPrep.components.showToast(raw ? "Optional AI backend endpoint saved." : "AI endpoint cleared — local rule-based mode active.", "success");
      });
      const stream = document.getElementById("mentorChatStream");
      if (stream && stream.children.length === 0) {
        const saved = storage.getJSON(HISTORY_KEY, []) || [];
        if (Array.isArray(saved) && saved.length > 0) {
          saved.forEach((m) => { if (m && m.role && m.text) appendBubble(m.role, m.text, false); });
        } else {
          appendBubble("mentor", "Hi! I'm your Study Mentor. In local mode every insight comes strictly from your saved LocalStorage data (zero fake AI). Connect an optional HTTPS AI proxy in Settings for multilingual (Hindi/English/Hinglish) tutoring!", false);
        }
      }

      document.getElementById("mentorClearChatBtn")?.addEventListener("click", () => {
        storage.remove(HISTORY_KEY);
        if (stream) stream.innerHTML = "";
        appendBubble("mentor", "Conversation cleared. Ask a question or pick a quick prompt below!", false);
      });

      document.getElementById("fabMentorBtn")?.addEventListener("click", () => {
        JobPrep.navigation?.switchView("mentor");
      });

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

      // Local Extractive Note Summarizer (+ Optional Backend AI)
      document.getElementById("mentorSummarizeBtn")?.addEventListener("click", async () => {
        const raw = (document.getElementById("mentorNotesInput")?.value || "").trim();
        const out = document.getElementById("mentorToolsOutput");
        if (!raw || !out) {
          JobPrep.components.showToast("Paste study notes first to summarize.", "warn");
          return;
        }
        const endpoint = this.getAiEndpoint();
        if (endpoint) {
          const remote = await this.askRemoteAi(`Summarize these exam notes into concise bullet points:\n\n${raw.slice(0, 1000)}`);
          if (remote) {
            out.innerHTML = `<div class="glass-sub" style="padding:12px;white-space:pre-line;"><div class="badge badge-emerald" style="margin-bottom:6px;">Backend AI Summary</div><div>${esc(remote)}</div></div>`;
            return;
          }
        }
        const sentences = raw.split(/(?<=[.!?])\s+|\r?\n+/).map((s) => s.trim()).filter((s) => s.length >= 18);
        const top = sentences.slice(0, 5);
        out.innerHTML = top.length
          ? `<div class="glass-sub" style="padding:12px;"><div class="badge badge-cyan" style="margin-bottom:6px;">Local Extractive Summary (Top ${top.length} Key Lines)</div><ul style="padding-left:18px;display:flex;flex-direction:column;gap:4px;">${top.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`
          : `<div class="field-hint">Not enough sentences found. Paste longer notes or separate points onto new lines.</div>`;
      });

      // Flashcard Draft Extractor (Term: Definition / Q: ... A: ...)
      document.getElementById("mentorDraftCardsBtn")?.addEventListener("click", () => {
        const raw = (document.getElementById("mentorNotesInput")?.value || "").trim();
        const out = document.getElementById("mentorToolsOutput");
        if (!raw || !out) {
          JobPrep.components.showToast("Paste notes formatted as 'Term: Definition' lines.", "warn");
          return;
        }
        const drafts = [];
        raw.split(/\r?\n+/).forEach((line) => {
          const clean = line.replace(/^[-*•\d.)]+\s*/, "").trim();
          const idx = clean.indexOf(":");
          if (idx > 1 && idx < clean.length - 2) {
            drafts.push({ front: clean.slice(0, idx).trim(), back: clean.slice(idx + 1).trim() });
          }
        });
        if (!drafts.length) {
          out.innerHTML = `<div class="field-hint">Use <code>Term: Definition</code> or <code>Question: Answer</code> on each line to draft SRS flashcards locally.</div>`;
          return;
        }
        this._drafts = drafts.slice(0, 15);
        out.innerHTML = `<div class="glass-sub stack-md" style="padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span class="badge badge-purple">${this._drafts.length} Flashcard Draft(s) Ready</span>
            <button type="button" class="btn btn-primary btn-sm" id="mentorSaveDraftsBtn">+ Save All to SRS</button>
          </div>
          ${this._drafts.map((d) => `<div style="font-size:0.82rem;"><strong>${esc(d.front)}</strong> → ${esc(d.back)}</div>`).join("")}
        </div>`;
        document.getElementById("mentorSaveDraftsBtn")?.addEventListener("click", () => {
          let added = 0;
          (this._drafts || []).forEach((d) => {
            const res = JobPrep.modules.revision?.addCard({ front: d.front, back: d.back, subject: "General Awareness", difficulty: "Medium" });
            if (res && res.ok) added += 1;
          });
          JobPrep.components.showToast(`Saved ${added} drafted flashcard(s) to 1–3–7–21 SRS!`, "success");
        });
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studyMentor = studyMentor;
})();
