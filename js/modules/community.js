/**
 * js/modules/community.js — Community Forums Directory, Personal Doubt Workbench,
 * Study Group Blueprints, Solo Study Room Launcher & Moderation Report Log.
 *
 * Strictly zero fabricated community posts, fake mentors, fake educators,
 * fake upvotes, or fake live participant counts.
 * Real multi-user posting, voting, OCR & live rooms require connecting
 * `supabase/community_schema.sql` + `supabase/community_ext_schema.sql`.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const KEYS = {
    doubts: "examTracker_doubtDrafts_v23",
    groups: "examTracker_studyGroups_v23",
    reports: "examTracker_communityReports_v23",
  };

  const FORUMS = {
    SSC: ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD", "SSC Stenographer"],
    Railway: ["RRB NTPC", "RRB Group D", "RRB ALP", "RRB Technician"],
    Banking: ["IBPS PO", "IBPS Clerk", "SBI PO", "SBI Clerk", "RBI Assistant"],
    "UP Govt": ["UPPSC", "UPSSSC PET", "UP Police", "UP Lekhpal", "UP RO/ARO"],
    Other: ["UPSC", "State PSC", "Teaching", "Defence", "Other Exams"],
  };

  const SUBJECTS = [
    "Mathematics", "Reasoning", "English", "Hindi", "General Awareness",
    "General Science", "History", "Geography", "Indian Polity", "Indian Economy",
    "Computer Awareness", "Banking Awareness", "UP GK",
  ];

  let activeTab = "forums";
  let filterForum = "all";
  let filterSubject = "all";
  let filterLang = "all";
  let filterBookmarked = false;
  let searchQuery = "";

  function loadArr(key) {
    const raw = storage.getJSON(key, []);
    return Array.isArray(raw) ? raw : [];
  }

  function scanSensitiveText(text) {
    const s = String(text || "");
    const hits = [];
    if (/\b\d{12}\b/.test(s)) hits.push("12-digit number (possible Aadhaar)");
    if (/\b[6-9]\d{9}\b/.test(s)) hits.push("10-digit mobile number");
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s)) hits.push("email address");
    return hits;
  }

  function renderTabs() {
    document.querySelectorAll("[data-com-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.comTab === activeTab);
    });
    document.querySelectorAll(".com-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `com-panel-${activeTab}`);
    });
  }

  function renderForums() {
    const el = document.getElementById("comForumsGrid");
    if (!el) return;
    el.innerHTML = Object.entries(FORUMS).map(([group, exams]) => `
      <article class="glass-sub" style="padding:14px;">
        <strong style="display:block;margin-bottom:8px;">${esc(group)} Community</strong>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${exams.map((ex) => `<button type="button" class="btn btn-secondary btn-sm" style="font-size:0.75rem;" data-com-pick-forum="${esc(ex)}">${esc(ex)}</button>`).join("")}
        </div>
      </article>`).join("");

    const subjEl = document.getElementById("comSubjectsStrip");
    if (subjEl) {
      subjEl.innerHTML = SUBJECTS.map((s) => `<button type="button" class="btn btn-ghost btn-sm" style="font-size:0.75rem;" data-com-pick-subj="${esc(s)}">${esc(s)}</button>`).join("");
    }
  }

  function renderDoubts() {
    const el = document.getElementById("comDoubtsList");
    if (!el) return;
    const all = loadArr(KEYS.doubts);
    const tokens = searchQuery
      ? (JobPrep.i18n?.expandQueryTokens ? JobPrep.i18n.expandQueryTokens(searchQuery) : [searchQuery.toLowerCase()])
      : [];

    const shown = all.filter((d) => {
      if (!d || d.hidden) return false;
      if (filterForum !== "all" && d.exam !== filterForum) return false;
      if (filterSubject !== "all" && d.subject !== filterSubject) return false;
      if (filterLang !== "all" && d.lang !== filterLang) return false;
      if (filterBookmarked && !d.bookmarked) return false;
      if (tokens.length) {
        const hay = `${d.title} ${d.body} ${d.exam} ${d.subject} ${d.topic || ""} ${d.tags || ""}`.toLowerCase();
        if (!tokens.some((t) => hay.includes(t))) return false;
      }
      return true;
    });

    if (!shown.length) {
      el.innerHTML = `<div class="empty-state">No doubt drafts match your filters. Zero fake community threads or synthetic answers are pre-loaded — connect <code>supabase/community_schema.sql</code> + <code>supabase/community_ext_schema.sql</code> for live multi-user forums.</div>`;
      return;
    }

    el.innerHTML = shown.map((d) => `
      <article class="glass-sub" style="padding:14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
          <div>
            <strong>${esc(d.title)}</strong>
            <div class="field-hint">${esc(d.exam)} • ${esc(d.subject)}${d.topic ? ` / ${esc(d.topic)}` : ""} • ${esc(d.lang)} • ${esc(d.visibility === "public_draft" ? "Public Draft" : "Private Draft")} • ${esc(d.date || "")}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="badge ${d.solved ? "badge-emerald" : "badge-amber"}">${d.solved ? "Solved" : "Open Draft"}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-com-ask-mentor="${esc(d.id)}">Ask Mentor</button>
            <button type="button" class="btn btn-ghost btn-sm" data-com-doubt-solve="${esc(d.id)}">${d.solved ? "Reopen" : "Mark Solved"}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-com-doubt-bm="${esc(d.id)}">${d.bookmarked ? "★ Saved" : "☆ Save"}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-com-doubt-report="${esc(d.id)}">Flag</button>
            <button type="button" class="icon-btn danger" data-com-doubt-del="${esc(d.id)}" title="Delete">✕</button>
          </div>
        </div>
        ${d.body ? `<p style="font-size:0.86rem;margin-top:8px;white-space:pre-wrap;">${esc(d.body)}</p>` : ""}
        ${d.tags ? `<div class="field-hint" style="margin-top:6px;">Tags: ${esc(d.tags)}</div>` : ""}
      </article>`).join("");
  }

  function renderGroups() {
    const el = document.getElementById("comGroupsList");
    if (!el) return;
    const groups = loadArr(KEYS.groups);
    if (!groups.length) {
      el.innerHTML = `<div class="empty-state">No study group blueprints created yet. Live multi-member groups &amp; join requests activate after connecting Supabase Auth.</div>`;
      return;
    }
    el.innerHTML = groups.map((g) => `
      <article class="glass-sub" style="padding:14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
          <div>
            <strong>${esc(g.name)}</strong>
            <div class="field-hint">${esc(g.exam)} • ${esc(g.privacy)} • Local blueprint (0 remote members connected)</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-com-room-start="${esc(g.name)}">Start Focus Room</button>
            <button type="button" class="icon-btn danger" data-com-grp-del="${esc(g.id)}" title="Delete">✕</button>
          </div>
        </div>
        ${g.goal ? `<p class="field-hint" style="margin-top:6px;"><strong>Goal:</strong> ${esc(g.goal)}</p>` : ""}
        ${g.rules ? `<p class="field-hint" style="margin-top:2px;"><strong>Rules:</strong> ${esc(g.rules)}</p>` : ""}
      </article>`).join("");
  }

  const community = {
    render() {
      if (!document.getElementById("section-community")) return;
      renderTabs();
      renderForums();
      renderDoubts();
      renderGroups();
    },

    init() {
      if (!document.getElementById("section-community")) return;

      const allExams = Object.values(FORUMS).flat();
      ["comDoubtExam", "comFilterForum", "comGroupExam"].forEach((id) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = (id === "comFilterForum" ? `<option value="all">All Exams</option>` : "") +
          allExams.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join("");
      });
      ["comDoubtSubj", "comFilterSubj"].forEach((id) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = (id === "comFilterSubj" ? `<option value="all">All Subjects</option>` : "") +
          SUBJECTS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
      });

      document.querySelectorAll("[data-com-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.comTab || "forums";
          renderTabs();
        });
      });

      document.getElementById("comForumsGrid")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-com-pick-forum]");
        if (!btn) return;
        filterForum = btn.dataset.comPickForum;
        const sel = document.getElementById("comFilterForum");
        if (sel) sel.value = filterForum;
        activeTab = "doubts";
        this.render();
      });

      document.getElementById("comSubjectsStrip")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-com-pick-subj]");
        if (!btn) return;
        filterSubject = btn.dataset.comPickSubj;
        const sel = document.getElementById("comFilterSubj");
        if (sel) sel.value = filterSubject;
        activeTab = "doubts";
        this.render();
      });

      // Doubt form
      document.getElementById("comDoubtForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("comDoubtTitle").value.trim();
        const body = document.getElementById("comDoubtBody").value.trim();
        if (!title) return;
        const piiHits = scanSensitiveText(`${title} ${body}`);
        const warnEl = document.getElementById("comPiiWarn");
        if (piiHits.length && warnEl) {
          warnEl.textContent = `Privacy warning: detected possible ${piiHits.join(", ")}. Never share personal contact details or IDs.`;
          warnEl.classList.remove("hidden");
        } else if (warnEl) {
          warnEl.classList.add("hidden");
        }
        const list = loadArr(KEYS.doubts);
        list.unshift({
          id: utils.uid("dbt"),
          title,
          body,
          exam: document.getElementById("comDoubtExam").value,
          subject: document.getElementById("comDoubtSubj").value,
          topic: document.getElementById("comDoubtTopic").value.trim(),
          tags: document.getElementById("comDoubtTags").value.trim(),
          lang: document.getElementById("comDoubtLang").value,
          visibility: document.getElementById("comDoubtVis").value,
          date: utils.date.formatDateISO(new Date()),
          solved: false,
          bookmarked: false,
          hidden: false,
        });
        storage.setJSON(KEYS.doubts, list);
        e.target.reset();
        this.render();
        JobPrep.components?.showToast?.("Doubt draft saved locally.", "success");
      });

      document.getElementById("comFilterForum")?.addEventListener("change", (e) => { filterForum = e.target.value; renderDoubts(); });
      document.getElementById("comFilterSubj")?.addEventListener("change", (e) => { filterSubject = e.target.value; renderDoubts(); });
      document.getElementById("comFilterLang")?.addEventListener("change", (e) => { filterLang = e.target.value; renderDoubts(); });
      document.getElementById("comFilterBm")?.addEventListener("change", (e) => { filterBookmarked = e.target.checked; renderDoubts(); });
      document.getElementById("comSearchInput")?.addEventListener("input", (e) => { searchQuery = e.target.value; renderDoubts(); });

      document.getElementById("comDoubtsList")?.addEventListener("click", (e) => {
        const mentorBtn = e.target.closest("[data-com-ask-mentor]");
        if (mentorBtn) {
          const d = loadArr(KEYS.doubts).find((x) => x.id === mentorBtn.dataset.comAskMentor);
          if (d) {
            JobPrep.navigation?.switchView("mentor");
            const input = document.getElementById("mentorQuestionInput");
            if (input) { input.value = `[${d.exam} • ${d.subject} • ${d.lang}] ${d.title} — ${d.body || ""}`.trim(); input.focus(); }
            JobPrep.components?.showToast?.("Loaded into AI Study Mentor (local guidance, not verified teacher answer).", "info");
          }
          return;
        }
        const sol = e.target.closest("[data-com-doubt-solve]");
        if (sol) {
          const list = loadArr(KEYS.doubts);
          const d = list.find((x) => x.id === sol.dataset.comDoubtSolve);
          if (d) { d.solved = !d.solved; storage.setJSON(KEYS.doubts, list); renderDoubts(); }
          return;
        }
        const bm = e.target.closest("[data-com-doubt-bm]");
        if (bm) {
          const list = loadArr(KEYS.doubts);
          const d = list.find((x) => x.id === bm.dataset.comDoubtBm);
          if (d) { d.bookmarked = !d.bookmarked; storage.setJSON(KEYS.doubts, list); renderDoubts(); }
          return;
        }
        const rep = e.target.closest("[data-com-doubt-report]");
        if (rep) {
          const id = rep.dataset.comDoubtReport;
          const reports = loadArr(KEYS.reports);
          reports.unshift({
            id: utils.uid("rep"),
            targetType: "doubt_draft",
            targetId: id,
            reason: "Flagged for owner moderation review",
            status: "open",
            createdAt: new Date().toLocaleString("en-IN"),
          });
          storage.setJSON(KEYS.reports, reports.slice(0, 200));
          JobPrep.components?.showToast?.("Flagged and queued in Owner CMS Moderation.", "info");
          return;
        }
        const del = e.target.closest("[data-com-doubt-del]");
        if (del) {
          storage.setJSON(KEYS.doubts, loadArr(KEYS.doubts).filter((x) => x.id !== del.dataset.comDoubtDel));
          renderDoubts();
        }
      });

      // Study Group Blueprints
      document.getElementById("comGroupForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("comGroupName").value.trim();
        if (!name) return;
        const list = loadArr(KEYS.groups);
        list.unshift({
          id: utils.uid("grp"),
          name,
          exam: document.getElementById("comGroupExam").value,
          privacy: document.getElementById("comGroupPrivacy").value,
          goal: document.getElementById("comGroupGoal").value.trim(),
          rules: document.getElementById("comGroupRules").value.trim(),
          createdAt: new Date().toISOString(),
        });
        storage.setJSON(KEYS.groups, list);
        e.target.reset();
        renderGroups();
        JobPrep.components?.showToast?.("Study group blueprint saved.", "success");
      });

      document.getElementById("comGroupsList")?.addEventListener("click", (e) => {
        const room = e.target.closest("[data-com-room-start]");
        if (room) {
          JobPrep.modules.focusTimer?.startWithMinutes(50, `Study Room: ${room.dataset.comRoomStart}`);
          JobPrep.navigation?.switchView("focus");
          return;
        }
        const del = e.target.closest("[data-com-grp-del]");
        if (del) {
          storage.setJSON(KEYS.groups, loadArr(KEYS.groups).filter((x) => x.id !== del.dataset.comGrpDel));
          renderGroups();
        }
      });

      // Standalone Solo Study Room launcher
      document.getElementById("comLaunchRoomBtn")?.addEventListener("click", () => {
        const mins = Math.max(10, Math.min(180, Number(document.getElementById("comRoomMins")?.value) || 50));
        const goal = (document.getElementById("comRoomGoal")?.value || "Focused Study Room").trim();
        JobPrep.modules.focusTimer?.startWithMinutes(mins, goal);
        JobPrep.navigation?.switchView("focus");
      });

      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.community = community;
})();
