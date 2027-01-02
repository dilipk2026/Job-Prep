/**
 * js/modules/student-success.js — Student Success Dashboard, Examination Attempt &
 * 12-Stage Selection Journey Tracker, Achievement Portfolio, Personal Goals,
 * Private-by-Default Success Story Drafts & Privacy Profile Preview.
 *
 * Strictly reuses `JobPrep.modules.achievements` (zero duplicate XP/badge engine).
 * ZERO fabricated stories, fake selections, fake likes/comments, or unverified claims.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const KEYS = {
    attempts: "examTracker_examAttempts_v22",
    portfolio: "examTracker_successPortfolio_v22",
    goals: "examTracker_successGoals_v22",
    stories: "examTracker_successStories_v22",
    privacy: "examTracker_successPrivacy_v22",
  };

  const EXAMS = [
    "SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD",
    "RRB NTPC", "RRB Group D", "RRB ALP",
    "IBPS PO", "IBPS Clerk", "SBI PO", "SBI Clerk",
    "UPPSC", "UPSSSC PET", "UP Police", "UP Lekhpal", "UP RO/ARO",
    "Other Govt Exam",
  ];

  const JOURNEY_STAGES = [
    { key: "notification", label: "Notification discovered" },
    { key: "eligibility", label: "Eligibility checked" },
    { key: "applied", label: "Application submitted" },
    { key: "admit_card", label: "Admit card received" },
    { key: "prelims_attempt", label: "Prelims attempted" },
    { key: "prelims_qual", label: "Prelims qualified" },
    { key: "mains_attempt", label: "Mains attempted" },
    { key: "mains_qual", label: "Mains qualified" },
    { key: "interview_skill", label: "Interview / skill test" },
    { key: "doc_verify", label: "Document verification" },
    { key: "final_result", label: "Final result" },
    { key: "selected", label: "Selection confirmed" },
  ];

  const PORTFOLIO_CATS = [
    "Study Consistency", "Syllabus Completion", "Mock-Test Performance",
    "PYQ Completion", "Subject Mastery", "Examination Qualification",
    "Interview Completion", "Final Selection",
  ];

  const DEFAULT_PRIVACY = {
    profilePublic: false,
    showTargetExam: true,
    showPlatformBadges: true,
    showMockStats: false,
    showExamResults: false,
    showPersonalMilestones: false,
    lang: "English",
  };

  let activeTab = "overview";
  let storyFilterExam = "all";
  let storyFilterStatus = "all";

  function loadArr(key) {
    const raw = storage.getJSON(key, []);
    return Array.isArray(raw) ? raw : [];
  }

  function loadPrivacy() {
    const raw = storage.getJSON(KEYS.privacy, null);
    return raw && typeof raw === "object" ? { ...DEFAULT_PRIVACY, ...raw } : { ...DEFAULT_PRIVACY };
  }

  function scanSensitiveText(text) {
    const s = String(text || "");
    const hits = [];
    if (/\b\d{12}\b/.test(s)) hits.push("12-digit number (possible Aadhaar)");
    if (/\b[6-9]\d{9}\b/.test(s)) hits.push("10-digit mobile number");
    if (/\b(roll\s*(no|num|number)|application\s*(no|num|number)|registration\s*(no|num|number)|admit\s*card\s*id)\b/i.test(s)) {
      hits.push("roll/application/registration identifier");
    }
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s)) hits.push("email address");
    return hits;
  }

  function motivationMessages(metrics, attempts, goals, lang) {
    const msgs = [];
    if (metrics.cons.currentStreak >= 7) {
      msgs.push(lang === "Hindi"
        ? `शानदार! आपका ${metrics.cons.currentStreak} दिन का अध्ययन स्ट्रीक जारी है।`
        : lang === "Hinglish"
          ? `Great! Aapka ${metrics.cons.currentStreak}-day study streak chal raha hai.`
          : `Consistent pace: you have maintained a ${metrics.cons.currentStreak}-day study streak.`);
    } else if (metrics.cons.weeklyMins > 0) {
      msgs.push(lang === "Hindi"
        ? `इस सप्ताह आपने ${(metrics.cons.weeklyMins / 60).toFixed(1)} घंटे पढ़ाई की है।`
        : lang === "Hinglish"
          ? `Is hafte aapne ${(metrics.cons.weeklyMins / 60).toFixed(1)}h padhai ki hai — steady rahiye!`
          : `You logged ${(metrics.cons.weeklyMins / 60).toFixed(1)} study hours this week based on real timer logs.`);
    } else {
      msgs.push(lang === "Hindi"
        ? "अपनी तैयारी को ट्रैक करने के लिए पहला फ़ोकस सेशन शुरू करें।"
        : lang === "Hinglish"
          ? "Progress track karne ke liye aaj ek chhota focus session start karein."
          : "Start a focus session or log a mock test to build real preparation milestones.");
    }

    if (metrics.totalMocks > 0) {
      msgs.push(lang === "Hindi"
        ? `आपने ${metrics.totalMocks} मॉक टेस्ट दिए हैं (सर्वश्रेष्ठ: ${metrics.bestMockPct}%)।`
        : lang === "Hinglish"
          ? `${metrics.totalMocks} mock test logged (best score: ${metrics.bestMockPct}%).`
          : `${metrics.totalMocks} platform mock test(s) recorded (best: ${metrics.bestMockPct}%).`);
    }

    const activeGoals = goals.filter((g) => g && g.cur < g.target).length;
    if (activeGoals > 0) {
      msgs.push(`${activeGoals} personal goal(s) are currently in progress.`);
    }
    if (attempts.length > 0) {
      msgs.push(`${attempts.length} examination attempt(s) documented in your journey timeline (self-reported).`);
    }
    return msgs;
  }

  function renderTabs() {
    document.querySelectorAll("[data-ss-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.ssTab === activeTab);
    });
    document.querySelectorAll(".ss-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `ss-panel-${activeTab}`);
    });
  }

  function renderOverview() {
    const kpiEl = document.getElementById("ssKpiGrid");
    const motEl = document.getElementById("ssMotivationList");
    const tlEl = document.getElementById("ssTimelineList");
    if (!kpiEl) return;

    const ach = JobPrep.modules.achievements;
    const metrics = ach ? ach.computeRealMetrics() : { totalXp: 0, level: { lvl: 1, name: "Beginner" }, totalMocks: 0, bestMockPct: 0, attemptedPyqs: 0, cons: { currentStreak: 0, weeklyMins: 0 } };
    const badges = ach ? ach.evaluate(metrics) : [];
    const earnedBadges = badges.filter((b) => b.unlocked).length;
    const attempts = loadArr(KEYS.attempts);
    const portfolio = loadArr(KEYS.portfolio);
    const goals = loadArr(KEYS.goals);
    const stories = loadArr(KEYS.stories);
    const privacy = loadPrivacy();

    const completedGoals = goals.filter((g) => g && Number(g.cur) >= Number(g.target)).length;
    const selectedCount = attempts.filter((a) => a && a.stages?.selected).length;

    const cards = [
      ["Real Platform XP", `${metrics.totalXp} XP`, `Level ${metrics.level.lvl} • ${metrics.level.name}`],
      ["Platform Badges", `${earnedBadges}/${badges.length}`, "Auto-awarded (no duplicates)"],
      ["Exam Attempts", attempts.length, selectedCount ? `${selectedCount} self-reported selected` : "Self-reported history"],
      ["Personal Milestones", portfolio.length, "Private by default"],
      ["Personal Goals", `${completedGoals}/${goals.length}`, "Completed vs total"],
      ["Story Drafts", stories.length, `${stories.filter((s) => s && s.status === "Published").length} published`],
    ];

    kpiEl.innerHTML = cards.map(([label, val, hint]) => `
      <article class="glass-sub" style="padding:12px;">
        <div class="field-label">${esc(label)}</div>
        <div style="font-size:1.25rem;font-weight:700;margin-top:2px;">${esc(val)}</div>
        <div class="field-hint">${esc(hint)}</div>
      </article>`).join("");

    if (motEl) {
      const msgs = motivationMessages(metrics, attempts, goals, privacy.lang || "English");
      motEl.innerHTML = msgs.map((m) => `<div class="dash-mini-item"><div class="dash-mini-copy"><div class="dash-mini-title">${esc(m)}</div></div></div>`).join("");
    }

    if (tlEl) {
      const events = [];
      badges.filter((b) => b.unlocked).forEach((b) => {
        events.push({ date: "Platform", title: `${b.icon} ${b.title}`, kind: "Platform Verified", badge: "badge-emerald", detail: b.desc });
      });
      attempts.forEach((a) => {
        if (!a) return;
        events.push({ date: a.date || a.year || "—", title: `${a.exam} (${a.year}) — ${a.stage || "Attempt #" + (a.attemptNo || 1)}`, kind: "Self-Reported", badge: "badge-amber", detail: a.status || "" });
      });
      portfolio.forEach((p) => {
        if (!p) return;
        events.push({ date: p.date || "—", title: p.title, kind: p.visibility === "public" ? "Self-Reported • Public Draft" : "Self-Reported • Private", badge: "badge-purple", detail: p.category || "" });
      });
      if (!events.length) {
        tlEl.innerHTML = `<div class="empty-state">No milestones recorded yet. Log study sessions, mocks, exam attempts, or personal milestones to build your timeline.</div>`;
      } else {
        tlEl.innerHTML = events.slice(0, 12).map((ev) => `
          <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
            <div class="dash-mini-copy">
              <div class="dash-mini-title">${esc(ev.title)}</div>
              <div class="dash-mini-meta">${esc(ev.date)} ${ev.detail ? `• ${esc(ev.detail)}` : ""}</div>
            </div>
            <span class="badge ${ev.badge}">${esc(ev.kind)}</span>
          </div>`).join("");
      }
    }
  }

  function renderAttempts() {
    const listEl = document.getElementById("ssAttemptsList");
    if (!listEl) return;
    const attempts = loadArr(KEYS.attempts);
    if (!attempts.length) {
      listEl.innerHTML = `<div class="empty-state">No examination attempts logged yet. Add your real SSC, Railway, Banking, or UP exam attempts above.</div>`;
      return;
    }

    listEl.innerHTML = attempts.map((a) => {
      const stages = a.stages && typeof a.stages === "object" ? a.stages : {};
      const activeStages = Array.isArray(a.applicableStages) && a.applicableStages.length
        ? JOURNEY_STAGES.filter((st) => a.applicableStages.includes(st.key))
        : JOURNEY_STAGES;
      const doneCount = activeStages.filter((st) => Boolean(stages[st.key])).length;
      const pct = Math.round((doneCount / Math.max(1, activeStages.length)) * 100);
      return `
        <article class="glass-sub" style="padding:14px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div>
              <strong>${esc(a.exam)} — ${esc(a.year)} (Attempt #${esc(a.attemptNo || 1)})</strong>
              <div class="field-hint">${esc(a.stage || "Prelims")} ${a.date ? `• ${esc(a.date)}` : ""} ${a.score ? `• Score: ${esc(a.score)}` : ""} • ${esc(a.status || "In Progress")}</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-amber">Self-Reported</span>
              <span class="badge badge-cyan">${doneCount}/${activeStages.length} Stages (${pct}%)</span>
              <button type="button" class="icon-btn danger" data-ss-att-del="${esc(a.id)}" title="Delete attempt">✕</button>
            </div>
          </div>
          ${a.notes ? `<p class="field-hint" style="margin-top:6px;"><strong>Notes:</strong> ${esc(a.notes)}</p>` : ""}
          ${a.nextGoal ? `<p class="field-hint" style="margin-top:2px;"><strong>Next Goal:</strong> ${esc(a.nextGoal)}</p>` : ""}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
            ${activeStages.map((st) => {
              const checked = Boolean(stages[st.key]);
              return `<button type="button" class="btn btn-sm ${checked ? "btn-primary" : "btn-ghost"}" style="font-size:0.72rem;padding:4px 8px;" data-ss-stage-toggle="${esc(a.id)}" data-ss-stage-key="${esc(st.key)}">${checked ? "✓ " : ""}${esc(st.label)}</button>`;
            }).join("")}
          </div>
        </article>`;
    }).join("");
  }

  function renderPortfolio() {
    const autoEl = document.getElementById("ssAutoBadgesList");
    const manualEl = document.getElementById("ssManualPortfolioList");
    const ach = JobPrep.modules.achievements;

    if (autoEl) {
      const badges = ach ? ach.evaluate() : [];
      autoEl.innerHTML = badges.map((b) => `
        <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
          <div class="dash-mini-copy">
            <div class="dash-mini-title">${esc(b.icon)} ${esc(b.title)}</div>
            <div class="dash-mini-meta">${esc(b.desc)} • Progress: ${b.cur}/${b.target}</div>
          </div>
          <span class="badge ${b.unlocked ? "badge-emerald" : "badge-slate"}">${b.unlocked ? "Platform Earned" : `${b.pct}%`}</span>
        </div>`).join("");
    }

    if (manualEl) {
      const items = loadArr(KEYS.portfolio);
      if (!items.length) {
        manualEl.innerHTML = `<div class="empty-state">No personal milestones added yet. Manual items are private by default and do not award duplicate XP.</div>`;
        return;
      }
      manualEl.innerHTML = items.map((p) => `
        <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
          <div class="dash-mini-copy">
            <div class="dash-mini-title">${esc(p.title)}</div>
            <div class="dash-mini-meta">${esc(p.category)} • ${esc(p.exam || "General")} • ${esc(p.date || "")} ${p.desc ? `• ${esc(p.desc)}` : ""}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-amber">Self-Reported</span>
            <button type="button" class="btn btn-secondary btn-sm" data-ss-port-vis="${esc(p.id)}">${p.visibility === "public" ? "Public Draft" : "Private"}</button>
            <button type="button" class="icon-btn danger" data-ss-port-del="${esc(p.id)}" title="Delete">✕</button>
          </div>
        </div>`).join("");
    }
  }

  function renderGoals() {
    const el = document.getElementById("ssGoalsList");
    if (!el) return;
    const goals = loadArr(KEYS.goals);
    if (!goals.length) {
      el.innerHTML = `<div class="empty-state">No personal milestone goals yet. Add weekly/monthly study, mock-test, or syllabus targets above.</div>`;
      return;
    }
    el.innerHTML = goals.map((g) => {
      const cur = Math.max(0, Number(g.cur) || 0);
      const target = Math.max(1, Number(g.target) || 1);
      const pct = Math.min(100, Math.round((cur / target) * 100));
      const done = cur >= target;
      return `
        <div class="glass-sub" style="padding:12px;margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <strong>${esc(g.title)}</strong>
              <div class="field-hint">${esc(g.type || "Target")} ${g.deadline ? `• Due ${esc(g.deadline)}` : ""} • ${cur}/${target} (${pct}%)</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="badge ${done ? "badge-emerald" : "badge-cyan"}">${done ? "Completed" : "In Progress"}</span>
              <button type="button" class="btn btn-secondary btn-sm" data-ss-goal-inc="${esc(g.id)}">+1</button>
              <button type="button" class="icon-btn danger" data-ss-goal-del="${esc(g.id)}" title="Delete">✕</button>
            </div>
          </div>
          <div class="exam-progress-track" style="margin-top:8px;"><div class="exam-progress-fill" style="width:${pct}%;"></div></div>
        </div>`;
    }).join("");
  }

  function renderHistory() {
    const el = document.getElementById("ssPerfHistoryList");
    if (!el) return;
    const mocks = storage.getJSON(STORAGE_KEYS.mocks, []) || [];
    const cbt = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
    const attempts = loadArr(KEYS.attempts);

    const rows = [];
    mocks.forEach((m) => {
      if (!m) return;
      rows.push({ date: m.date || "—", title: `${m.exam || "Mock"} — ${m.name || "Test"}`, score: `${m.score ?? "—"}/${m.maxScore ?? 100}`, kind: "Platform Mock", badge: "badge-cyan" });
    });
    cbt.forEach((r) => {
      if (!r) return;
      rows.push({ date: r.date || "—", title: `${r.exam || "CBT"} — ${r.testTitle || "Mock Engine"}`, score: `${r.score ?? "—"}/${r.maxScore ?? 100}`, kind: "Platform CBT Mock", badge: "badge-cyan" });
    });
    attempts.forEach((a) => {
      if (!a) return;
      rows.push({ date: a.date || a.year || "—", title: `${a.exam} (${a.year}) — ${a.stage || "Exam"}`, score: a.score || a.status || "—", kind: "Exam Attempt (Self-Reported)", badge: "badge-amber" });
    });

    if (!rows.length) {
      el.innerHTML = `<div class="empty-state">No mock test or examination history recorded yet.</div>`;
      return;
    }
    rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    el.innerHTML = rows.slice(0, 40).map((r) => `
      <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
        <div class="dash-mini-copy">
          <div class="dash-mini-title">${esc(r.title)}</div>
          <div class="dash-mini-meta">${esc(r.date)} • Result: ${esc(r.score)}</div>
        </div>
        <span class="badge ${r.badge}">${esc(r.kind)}</span>
      </div>`).join("");
  }

  function renderStories() {
    const el = document.getElementById("ssStoriesList");
    if (!el) return;
    const all = loadArr(KEYS.stories);
    const shown = all.filter((s) => {
      if (!s) return false;
      if (storyFilterExam !== "all" && s.exam !== storyFilterExam) return false;
      if (storyFilterStatus !== "all" && s.status !== storyFilterStatus) return false;
      return true;
    });
    if (!shown.length) {
      el.innerHTML = `<div class="empty-state">No success stories saved yet. Zero fake testimonials or fabricated selections are pre-loaded. Share your own private draft above; public community stories require connecting <code>supabase/student_success_schema.sql</code>.</div>`;
      return;
    }
    el.innerHTML = shown.map((s) => {
      const badgeCls = s.status === "Verified" || s.status === "Published" ? "badge-emerald" : (s.status === "Rejected" ? "badge-rose" : "badge-amber");
      return `
        <article class="glass-sub" style="padding:14px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div>
              <strong>${esc(s.title)}</strong>
              <div class="field-hint">${esc(s.exam)} • ${esc(s.duration || "—")} • ${esc(s.year || "")} • Consent: ${s.consent ? "Given" : "Not Given"}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge ${badgeCls}">${esc(s.status || "Draft")}</span>
              <span class="badge badge-slate">${s.verified ? "Admin Verified" : "Self-Reported"}</span>
              <button type="button" class="icon-btn danger" data-ss-story-del="${esc(s.id)}" title="Delete draft">✕</button>
            </div>
          </div>
          ${s.strategy ? `<p class="field-hint" style="margin-top:6px;"><strong>Strategy:</strong> ${esc(s.strategy)}</p>` : ""}
          ${s.advice ? `<p class="field-hint" style="margin-top:4px;"><strong>Advice:</strong> ${esc(s.advice)}</p>` : ""}
          ${s.adminNotes ? `<p class="field-hint" style="margin-top:4px;"><strong>Reviewer Note:</strong> ${esc(s.adminNotes)}</p>` : ""}
        </article>`;
    }).join("");
  }

  function renderPrivacy() {
    const p = loadPrivacy();
    const bindChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
    bindChk("ssPrivPublic", p.profilePublic);
    bindChk("ssPrivTarget", p.showTargetExam);
    bindChk("ssPrivBadges", p.showPlatformBadges);
    bindChk("ssPrivMocks", p.showMockStats);
    bindChk("ssPrivResults", p.showExamResults);
    bindChk("ssPrivMilestones", p.showPersonalMilestones);
    const langSel = document.getElementById("ssLangSelect");
    if (langSel) langSel.value = p.lang || "English";

    const prev = document.getElementById("ssPublicPreview");
    if (!prev) return;
    if (!p.profilePublic) {
      prev.innerHTML = `<div class="empty-state">Your profile is <strong>Private</strong>. No achievements, mock stats, or exam results are exposed publicly.</div>`;
      return;
    }
    const profile = storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever", examGoal: "" });
    const ach = JobPrep.modules.achievements;
    const metrics = ach ? ach.computeRealMetrics() : { totalXp: 0, totalMocks: 0, bestMockPct: 0 };
    const badges = ach ? ach.evaluate(metrics).filter((b) => b.unlocked) : [];
    const pubMilestones = loadArr(KEYS.portfolio).filter((m) => m && m.visibility === "public");
    prev.innerHTML = `
      <div class="glass-sub" style="padding:14px;">
        <strong>${esc(profile.name || "Achiever")}</strong> <span class="badge badge-cyan">Preview Only (Not Published)</span>
        ${p.showTargetExam ? `<div class="field-hint">Target: ${esc(profile.examGoal || "Not set")}</div>` : ""}
        ${p.showPlatformBadges ? `<div class="field-hint" style="margin-top:6px;">Platform Badges: ${badges.length} earned</div>` : ""}
        ${p.showMockStats ? `<div class="field-hint">Mock Stats: ${metrics.totalMocks} logged (best ${metrics.bestMockPct}%)</div>` : ""}
        ${p.showExamResults ? `<div class="field-hint">Exam Attempts: ${loadArr(KEYS.attempts).length} self-reported record(s)</div>` : ""}
        ${p.showPersonalMilestones ? `<div class="field-hint">Public-draft milestones: ${pubMilestones.length}</div>` : ""}
      </div>`;
  }

  const studentSuccess = {
    render() {
      if (!document.getElementById("section-success")) return;
      renderTabs();
      renderOverview();
      renderAttempts();
      renderPortfolio();
      renderGoals();
      renderHistory();
      renderStories();
      renderPrivacy();
    },

    init() {
      if (!document.getElementById("section-success")) return;

      // Populate exam selects
      ["ssAttExam", "ssPortExam", "ssStoryExam", "ssStoryFilterExam"].forEach((id) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const first = id === "ssStoryFilterExam" ? `<option value="all">All Exams</option>` : "";
        sel.innerHTML = first + EXAMS.map((ex) => `<option value="${esc(ex)}">${esc(ex)}</option>`).join("");
      });
      const pCat = document.getElementById("ssPortCat");
      if (pCat) pCat.innerHTML = PORTFOLIO_CATS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

      const stageChecks = document.getElementById("ssApplicableStages");
      if (stageChecks) {
        stageChecks.innerHTML = JOURNEY_STAGES.map((st) => `
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.76rem;margin-right:8px;">
            <input type="checkbox" value="${esc(st.key)}" checked /> ${esc(st.label)}
          </label>`).join("");
      }

      // Tabs
      document.querySelectorAll("[data-ss-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.ssTab || "overview";
          renderTabs();
        });
      });

      // Add exam attempt
      document.getElementById("ssAttemptForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const exam = document.getElementById("ssAttExam").value;
        const year = document.getElementById("ssAttYear").value.trim() || String(new Date().getFullYear());
        const applicable = Array.from(document.querySelectorAll("#ssApplicableStages input:checked")).map((el) => el.value);
        const list = loadArr(KEYS.attempts);
        list.unshift({
          id: utils.uid("att"),
          exam,
          year,
          attemptNo: Number(document.getElementById("ssAttNo").value) || 1,
          stage: document.getElementById("ssAttStage").value,
          date: document.getElementById("ssAttDate").value,
          score: document.getElementById("ssAttScore").value.trim(),
          status: document.getElementById("ssAttStatus").value,
          notes: document.getElementById("ssAttNotes").value.trim(),
          nextGoal: document.getElementById("ssAttNextGoal").value.trim(),
          applicableStages: applicable.length ? applicable : JOURNEY_STAGES.map((s) => s.key),
          stages: { notification: true },
          sourceType: "self_reported",
          createdAt: new Date().toISOString(),
        });
        storage.setJSON(KEYS.attempts, list);
        e.target.reset();
        this.render();
        JobPrep.components?.showToast?.("Examination attempt saved (Self-Reported).", "success");
      });

      document.getElementById("ssAttemptsList")?.addEventListener("click", (e) => {
        const tog = e.target.closest("[data-ss-stage-toggle]");
        if (tog) {
          const list = loadArr(KEYS.attempts);
          const a = list.find((x) => x.id === tog.dataset.ssStageToggle);
          if (!a) return;
          a.stages = a.stages && typeof a.stages === "object" ? a.stages : {};
          const k = tog.dataset.ssStageKey;
          a.stages[k] = !a.stages[k];
          storage.setJSON(KEYS.attempts, list);
          this.render();
          return;
        }
        const del = e.target.closest("[data-ss-att-del]");
        if (del) {
          storage.setJSON(KEYS.attempts, loadArr(KEYS.attempts).filter((x) => x.id !== del.dataset.ssAttDel));
          this.render();
        }
      });

      // Personal milestone portfolio (manual items do NOT grant duplicate XP)
      document.getElementById("ssPortfolioForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("ssPortTitle").value.trim();
        if (!title) return;
        const list = loadArr(KEYS.portfolio);
        list.unshift({
          id: utils.uid("mil"),
          title,
          category: document.getElementById("ssPortCat").value,
          exam: document.getElementById("ssPortExam").value,
          date: document.getElementById("ssPortDate").value || utils.date.formatDateISO(new Date()),
          desc: document.getElementById("ssPortDesc").value.trim(),
          visibility: document.getElementById("ssPortVis").value || "private",
          evidenceStatus: "self_reported",
        });
        storage.setJSON(KEYS.portfolio, list);
        e.target.reset();
        this.render();
        JobPrep.components?.showToast?.("Personal milestone saved (no duplicate XP awarded).", "success");
      });

      document.getElementById("ssManualPortfolioList")?.addEventListener("click", (e) => {
        const vis = e.target.closest("[data-ss-port-vis]");
        if (vis) {
          const list = loadArr(KEYS.portfolio);
          const p = list.find((x) => x.id === vis.dataset.ssPortVis);
          if (!p) return;
          p.visibility = p.visibility === "public" ? "private" : "public";
          storage.setJSON(KEYS.portfolio, list);
          this.render();
          return;
        }
        const del = e.target.closest("[data-ss-port-del]");
        if (del) {
          storage.setJSON(KEYS.portfolio, loadArr(KEYS.portfolio).filter((x) => x.id !== del.dataset.ssPortDel));
          this.render();
        }
      });

      // Personal goals
      document.getElementById("ssGoalForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("ssGoalTitle").value.trim();
        const target = Math.max(1, Number(document.getElementById("ssGoalTarget").value) || 1);
        if (!title) return;
        const list = loadArr(KEYS.goals);
        list.unshift({
          id: utils.uid("goal"),
          title,
          type: document.getElementById("ssGoalType").value,
          target,
          cur: 0,
          deadline: document.getElementById("ssGoalDeadline").value,
          createdAt: new Date().toISOString(),
        });
        storage.setJSON(KEYS.goals, list);
        e.target.reset();
        this.render();
        JobPrep.components?.showToast?.("Personal goal added!", "success");
      });

      document.getElementById("ssGoalsList")?.addEventListener("click", (e) => {
        const inc = e.target.closest("[data-ss-goal-inc]");
        if (inc) {
          const list = loadArr(KEYS.goals);
          const g = list.find((x) => x.id === inc.dataset.ssGoalInc);
          if (!g) return;
          g.cur = Math.min(Number(g.target) || 1, (Number(g.cur) || 0) + 1);
          storage.setJSON(KEYS.goals, list);
          this.render();
          return;
        }
        const del = e.target.closest("[data-ss-goal-del]");
        if (del) {
          storage.setJSON(KEYS.goals, loadArr(KEYS.goals).filter((x) => x.id !== del.dataset.ssGoalDel));
          this.render();
        }
      });

      // Success stories draft submission (explicit consent + PII scan)
      document.getElementById("ssStoryForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("ssStoryTitle").value.trim();
        const strategy = document.getElementById("ssStoryStrategy").value.trim();
        const advice = document.getElementById("ssStoryAdvice").value.trim();
        const consent = Boolean(document.getElementById("ssStoryConsent").checked);
        if (!title) return;

        const hits = scanSensitiveText(`${title} ${strategy} ${advice}`);
        const warnEl = document.getElementById("ssStoryPiiWarning");
        if (hits.length && warnEl) {
          warnEl.textContent = `Privacy check warning: detected possible ${hits.join(", ")}. Remove sensitive identifiers before submitting or sharing.`;
          warnEl.classList.remove("hidden");
        } else if (warnEl) {
          warnEl.classList.add("hidden");
        }

        const requestedStatus = consent ? "Submitted" : "Draft";
        const list = loadArr(KEYS.stories);
        list.unshift({
          id: utils.uid("story"),
          title,
          exam: document.getElementById("ssStoryExam").value,
          year: document.getElementById("ssStoryYear").value.trim() || String(new Date().getFullYear()),
          duration: document.getElementById("ssStoryDuration").value.trim(),
          challenges: document.getElementById("ssStoryChallenges").value.trim(),
          strategy,
          resources: document.getElementById("ssStoryResources").value.trim(),
          advice,
          consent,
          status: requestedStatus,
          verified: false,
          adminNotes: "",
          createdAt: new Date().toISOString(),
        });
        storage.setJSON(KEYS.stories, list);
        e.target.reset();
        this.render();
        JobPrep.components?.showToast?.(
          consent ? "Story saved as Submitted (pending admin review once backend is connected)." : "Story saved privately as Draft (consent not checked).",
          "success"
        );
      });

      document.getElementById("ssStoryFilterExam")?.addEventListener("change", (e) => {
        storyFilterExam = e.target.value || "all";
        renderStories();
      });
      document.getElementById("ssStoryFilterStatus")?.addEventListener("change", (e) => {
        storyFilterStatus = e.target.value || "all";
        renderStories();
      });
      document.getElementById("ssStoriesList")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-ss-story-del]");
        if (!del) return;
        storage.setJSON(KEYS.stories, loadArr(KEYS.stories).filter((x) => x.id !== del.dataset.ssStoryDel));
        this.render();
      });

      // Privacy settings
      document.getElementById("ssPrivacyForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const next = {
          profilePublic: Boolean(document.getElementById("ssPrivPublic").checked),
          showTargetExam: Boolean(document.getElementById("ssPrivTarget").checked),
          showPlatformBadges: Boolean(document.getElementById("ssPrivBadges").checked),
          showMockStats: Boolean(document.getElementById("ssPrivMocks").checked),
          showExamResults: Boolean(document.getElementById("ssPrivResults").checked),
          showPersonalMilestones: Boolean(document.getElementById("ssPrivMilestones").checked),
          lang: document.getElementById("ssLangSelect").value || "English",
        };
        storage.setJSON(KEYS.privacy, next);
        this.render();
        JobPrep.components?.showToast?.("Privacy & language preferences saved.", "success");
      });

      // Export & Delete
      document.getElementById("ssExportBtn")?.addEventListener("click", () => {
        const bundle = {
          exportedAt: new Date().toISOString(),
          attempts: loadArr(KEYS.attempts),
          portfolio: loadArr(KEYS.portfolio),
          goals: loadArr(KEYS.goals),
          stories: loadArr(KEYS.stories),
          privacy: loadPrivacy(),
        };
        utils.downloadFile("job-prep-student-success-portfolio.json", JSON.stringify(bundle, null, 2), "application/json");
      });

      document.getElementById("ssDeleteAllBtn")?.addEventListener("click", () => {
        if (!window.confirm("Delete all local Student Success attempts, milestones, goals, and story drafts? This cannot be undone.")) return;
        Object.values(KEYS).forEach((k) => { try { window.localStorage.removeItem(k); } catch { /* ignore */ } });
        this.render();
        JobPrep.components?.showToast?.("All local Student Success data deleted.", "info");
      });

      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studentSuccess = studentSuccess;
})();
