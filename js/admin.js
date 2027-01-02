/**
 * js/admin.js — Owner CMS & Content Management Studio Controller
 * Manages real browser stores & optional Code.gs v8 server-verified writes.
 * ZERO hardcoded passwords, ZERO fake auth, ZERO fake user counts, ZERO fake HTTP checks.
 * Admin token is kept strictly in sessionStorage (cleared on tab close).
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const utils = JobPrep.utils || {};
  const esc = (s) => (utils.escapeHtml ? utils.escapeHtml(s) : String(s ?? ""));
  const safeUrl = (u) => (utils.safeUrl ? utils.safeUrl(u) : "");
  const csvEscape = (v) => (utils.csvEscape ? utils.csvEscape(v) : `"${String(v ?? "").replace(/"/g, '""')}"`);
  const parseCsvLine = (line) => (utils.parseCsvLine ? utils.parseCsvLine(line) : String(line || "").split(",").map((x) => x.trim()));
  const stripDangerous = (obj) => (utils.stripDangerousKeys ? utils.stripDangerousKeys(obj) : obj);

  const KEYS = {
    courses: "examTracker_courseVideos_v17",
    pyqs: "examTracker_pyqBank_v13",
    ca: "examTracker_currentAffairs_v4",
    jobs: "examTracker_jobTracker_v21",
    stories: "examTracker_successStories_v22",
    doubts: "examTracker_doubtDrafts_v23",
    reports: "examTracker_communityReports_v23",
    tickets: "examTracker_supportTickets_v28",
    mocks: "examTracker_mocks_v3",
    srs: "examTracker_srs_v3",
    notes: "examTracker_notesLib_v15",
    audit: "examTracker_adminAudit_v1",
    syncLog: "examTracker_syncLog_v2",
    theme: "examTracker_theme_v1",
    sessionToken: "jobPrep_cmsSessionToken_v1",
  };

  const STAGES = ["Draft", "Pending Review", "Published"];
  const VERIFY_STATES = ["Needs Review", "Verified", "Broken"];
  const JOB_STATUSES = ["Interested", "Preparing", "Application Started", "Applied", "Not Interested"];
  const STORY_STATUSES = ["Draft", "Submitted", "Under Review", "Verified", "Changes Requested", "Published", "Rejected"];

  let pendingImport = null; // { target, rows: [] }

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? stripDangerous(JSON.parse(raw)) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function getSessionToken() {
    try { return window.sessionStorage.getItem(KEYS.sessionToken) || ""; } catch { return ""; }
  }

  function todayIso() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function isHttpsUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return false;
    try {
      return new URL(s).protocol === "https:";
    } catch {
      return false;
    }
  }

  function logAudit(action, entity, recordId) {
    const arr = readJSON(KEYS.audit, []);
    arr.unshift({
      at: new Date().toLocaleString("en-IN"),
      action: String(action || ""),
      entity: String(entity || ""),
      recordId: String(recordId || ""),
    });
    writeJSON(KEYS.audit, arr.slice(0, 200));
  }

  function setStatus(msg) {
    const el = document.getElementById("cmsStatusText");
    if (el) el.textContent = msg;
  }

  function stageBadgeClass(stage) {
    if (stage === "Published") return "badge-emerald";
    if (stage === "Pending Review") return "badge-amber";
    return "badge-slate";
  }

  async function postToSheet(payload) {
    const sheets = JobPrep.integrations?.googleSheets;
    if (!sheets?.getScriptUrl?.()) return { ok: false, reason: "no_url" };
    const token = getSessionToken();
    const body = token ? { ...payload, token } : payload;
    try {
      const res = await sheets.post(body);
      return { ok: Boolean(res && res.status === "ok"), res };
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  function computeQualityIssues() {
    const issues = [];
    const courses = readJSON(KEYS.courses, []) || [];
    const ca = readJSON(KEYS.ca, []) || [];
    const jobs = readJSON(KEYS.jobs, []) || [];
    const today = todayIso();

    const seenCourseUrls = new Set();
    const seenCourseTitles = new Set();
    courses.forEach((c) => {
      if (!c) return;
      const label = String(c.title || c.id || "Untitled course");
      if (!isHttpsUrl(c.url)) {
        issues.push({ severity: "High", store: "Courses", issue: "Missing or non-HTTPS URL", record: label });
      } else {
        const keyUrl = String(c.url).trim().toLowerCase().replace(/\/+$/, "");
        if (seenCourseUrls.has(keyUrl)) {
          issues.push({ severity: "Medium", store: "Courses", issue: "Duplicate course URL", record: label });
        }
        seenCourseUrls.add(keyUrl);
      }
      const keyTitle = String(c.title || "").trim().toLowerCase();
      if (keyTitle) {
        if (seenCourseTitles.has(keyTitle)) {
          issues.push({ severity: "Low", store: "Courses", issue: "Duplicate course title", record: label });
        }
        seenCourseTitles.add(keyTitle);
      }
      if (!String(c.subject || "").trim()) {
        issues.push({ severity: "Low", store: "Courses", issue: "Missing subject tag", record: label });
      }
      if (!String(c.portal || "").trim()) {
        issues.push({ severity: "Low", store: "Courses", issue: "Missing channel / teacher attribution", record: label });
      }
      if (c.verifyStatus === "Broken") {
        issues.push({ severity: "High", store: "Courses", issue: "Marked Broken — needs replacement URL", record: label });
      } else if (!c.verifyStatus || c.verifyStatus === "Needs Review") {
        issues.push({ severity: "Low", store: "Courses", issue: "Link verification status: Needs Review", record: label });
      }
    });

    const seenHeadlines = new Set();
    ca.forEach((a) => {
      if (!a) return;
      const label = String(a.headline || a.id || "Untitled CA");
      const hKey = String(a.headline || "").trim().toLowerCase();
      if (hKey && seenHeadlines.has(hKey)) {
        issues.push({ severity: "Medium", store: "Current Affairs", issue: "Duplicate headline", record: label });
      }
      if (hKey) seenHeadlines.add(hKey);
      if (a.sourceUrl && !isHttpsUrl(a.sourceUrl)) {
        issues.push({ severity: "High", store: "Current Affairs", issue: "Non-HTTPS source URL", record: label });
      }
      if (!String(a.sourceUrl || "").trim() && !String(a.source || "").trim()) {
        issues.push({ severity: "Medium", store: "Current Affairs", issue: "Missing source attribution", record: label });
      }
      if (!String(a.summary || a.keyFact || "").trim()) {
        issues.push({ severity: "Low", store: "Current Affairs", issue: "Missing summary / key fact", record: label });
      }
    });

    jobs.forEach((j) => {
      if (!j) return;
      const label = String(j.title || j.id || "Untitled notice");
      if (j.url && !isHttpsUrl(j.url)) {
        issues.push({ severity: "High", store: "Recruitment", issue: "Non-HTTPS official URL", record: label });
      }
      if (!String(j.url || "").trim()) {
        issues.push({ severity: "Medium", store: "Recruitment", issue: "Missing official notification URL", record: label });
      }
      if (j.lastDate && j.lastDate < today && j.status !== "Applied" && j.status !== "Not Interested") {
        issues.push({ severity: "Medium", store: "Recruitment", issue: `Closing date passed (${j.lastDate})`, record: label });
      }
    });

    return issues;
  }

  function renderOverview() {
    const grid = document.getElementById("cmsKpiGrid");
    if (!grid) return;
    const courses = readJSON(KEYS.courses, []) || [];
    const pyqs = readJSON(KEYS.pyqs, []) || [];
    const ca = readJSON(KEYS.ca, []) || [];
    const jobs = readJSON(KEYS.jobs, []) || [];
    const mocks = readJSON(KEYS.mocks, []) || [];
    const notes = readJSON(KEYS.notes, []) || [];
    const audit = readJSON(KEYS.audit, []) || [];
    const issues = computeQualityIssues();
    const highIssues = issues.filter((x) => x.severity === "High").length;
    const pendingItems =
      courses.filter((c) => c && (c.editorialStatus === "Draft" || c.editorialStatus === "Pending Review")).length +
      ca.filter((a) => a && (a.editorialStatus === "Draft" || a.editorialStatus === "Pending Review")).length;

    const pill = document.getElementById("cmsNavQualityCount");
    if (pill) pill.textContent = String(issues.length);

    const cards = [
      ["Free Courses / Playlists", courses.length, `${courses.filter((c) => c && c.verifyStatus === "Needs Review").length} needing link review`],
      ["PYQ Bank Questions", pyqs.length, "Verified / user-entered"],
      ["Current Affairs", ca.length, "Saved / RSS-fetched"],
      ["Recruitment Notices", jobs.length, `${jobs.filter((j) => j && j.lastDate && j.lastDate >= todayIso()).length} active closing dates`],
      ["Draft / Pending Review", pendingItems, "Editorial workflow queue"],
      ["Quality Flags", issues.length, `${highIssues} high severity`],
      ["Logged Mock Tests", mocks.length, "Actual student history"],
      ["Digital Notes", notes.length, `${audit.length} audit events • ${getSessionToken() ? "Token set" : "No token"}`],
    ];

    grid.innerHTML = cards
      .map(
        ([label, val, hint]) => `
        <article class="glass-card kpi-card">
          <span class="kpi-label">${esc(label)}</span>
          <div class="kpi-value">${esc(val)}</div>
          <div class="kpi-hint">${esc(hint)}</div>
        </article>`
      )
      .join("");
  }

  function renderCourses() {
    const tb = document.getElementById("cmsCoursesTbody");
    if (!tb) return;
    const q = (document.getElementById("cmsCourseSearch")?.value || "").trim().toLowerCase();
    const stFilter = document.getElementById("cmsCourseStageFilter")?.value || "all";
    const list = (readJSON(KEYS.courses, []) || []).filter((c) => {
      if (!c) return false;
      const stage = c.editorialStatus || "Published";
      if (stFilter !== "all" && stage !== stFilter) return false;
      if (q && !`${c.title} ${c.subject} ${c.portal} ${c.exam}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="7" class="text-muted">No matching courses found.</td></tr>`;
      return;
    }
    tb.innerHTML = list
      .map((c) => {
        const st = c.verifyStatus || "Needs Review";
        const badgeCls = st === "Verified" ? "badge-emerald" : (st === "Broken" ? "badge-rose" : "badge-amber");
        const stage = c.editorialStatus || "Published";
        const href = safeUrl(c.url);
        return `
          <tr>
            <td><strong>${esc(c.title)}</strong><div class="field-hint">${esc(c.url || "")}</div></td>
            <td>${esc(c.subject || "")}</td>
            <td>${esc(c.exam || "All Exams")}</td>
            <td>${esc(c.portal || "")}</td>
            <td><span class="badge ${stageBadgeClass(stage)}">${esc(stage)}</span></td>
            <td><span class="badge ${badgeCls}">${esc(st)}</span></td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${href ? `<a class="btn btn-ghost btn-sm" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ""}
                <button type="button" class="btn btn-secondary btn-sm" data-cms-c-stage="${esc(c.id)}">Stage</button>
                <button type="button" class="btn btn-secondary btn-sm" data-cms-c-verify="${esc(c.id)}">Link</button>
                <button type="button" class="icon-btn danger" data-cms-c-del="${esc(c.id)}" title="Delete">✕</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  function renderPyqs() {
    const tb = document.getElementById("cmsPyqTbody");
    if (!tb) return;
    const q = (document.getElementById("cmsPyqSearch")?.value || "").trim().toLowerCase();
    const list = (readJSON(KEYS.pyqs, []) || []).filter(
      (item) => item && (!q || `${item.question} ${item.exam} ${item.subject} ${item.topic}`.toLowerCase().includes(q))
    );
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="5" class="text-muted">No matching PYQs found.</td></tr>`;
      return;
    }
    tb.innerHTML = list
      .slice(0, 60)
      .map(
        (p) => `
        <tr>
          <td><span class="badge badge-purple">${esc(p.exam || "Custom")}</span></td>
          <td>${esc(p.subject || "")} / ${esc(p.topic || "")}</td>
          <td>${esc(String(p.question || "").slice(0, 140))}</td>
          <td>${esc(p.year || "—")} • ${esc(p.difficulty || "Medium")}</td>
          <td><button type="button" class="icon-btn danger" data-cms-p-del="${esc(p.id)}" title="Delete">✕</button></td>
        </tr>`
      )
      .join("");
  }

  function renderCa() {
    const tb = document.getElementById("cmsCaTbody");
    if (!tb) return;
    const list = readJSON(KEYS.ca, []) || [];
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="text-muted">No Current Affairs saved yet.</td></tr>`;
      return;
    }
    tb.innerHTML = list
      .slice(0, 60)
      .map((a) => {
        const stage = a.editorialStatus || "Published";
        const href = safeUrl(a.sourceUrl);
        return `
        <tr>
          <td>${esc(a.date || "")}</td>
          <td><span class="badge badge-cyan">${esc(a.category || "News")}</span></td>
          <td><strong>${esc(a.headline)}</strong><div class="field-hint">${esc(a.summary || a.keyFact || "")}</div></td>
          <td><span class="badge ${stageBadgeClass(stage)}">${esc(stage)}</span></td>
          <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(a.source || "Source")} ↗</a>` : esc(a.source || "Manual")}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-cms-ca-stage="${esc(a.id)}">Stage</button>
              <button type="button" class="icon-btn danger" data-cms-ca-del="${esc(a.id)}" title="Delete">✕</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderJobs() {
    const tb = document.getElementById("cmsJobsTbody");
    if (!tb) return;
    const cat = document.getElementById("cmsJobCatFilter")?.value || "all";
    const list = (readJSON(KEYS.jobs, []) || []).filter((j) => j && (cat === "all" || j.category === cat));
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="text-muted">No recruitment notices recorded yet.</td></tr>`;
      return;
    }
    const today = todayIso();
    tb.innerHTML = list
      .map((j) => {
        const href = safeUrl(j.url);
        const closed = j.lastDate && j.lastDate < today;
        return `
          <tr>
            <td><strong>${esc(j.title)}</strong>${j.notes ? `<div class="field-hint">${esc(j.notes)}</div>` : ""}</td>
            <td><span class="badge badge-purple">${esc(j.category || "Govt")}</span></td>
            <td>${j.lastDate ? `${esc(j.lastDate)} ${closed ? `<span class="badge badge-slate">Closed</span>` : `<span class="badge badge-emerald">Open</span>`}` : "—"}</td>
            <td>
              <select class="select" style="width:auto;min-height:30px;padding:3px 8px;font-size:0.75rem;" data-cms-job-status="${esc(j.id)}" aria-label="Status">
                ${JOB_STATUSES.map((s) => `<option value="${esc(s)}" ${j.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
              </select>
            </td>
            <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">Official ↗</a>` : "—"}</td>
            <td><button type="button" class="icon-btn danger" data-cms-job-del="${esc(j.id)}" title="Delete">✕</button></td>
          </tr>`;
      })
      .join("");
  }

  function renderStories() {
    const tb = document.getElementById("cmsStoriesTbody");
    if (!tb) return;
    const filter = document.getElementById("cmsStoryStatusFilter")?.value || "all";
    const list = (readJSON(KEYS.stories, []) || []).filter((s) => s && (filter === "all" || (s.status || "Draft") === filter));
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="text-muted">No student success stories in this queue yet. Zero fake testimonials are pre-loaded.</td></tr>`;
      return;
    }
    tb.innerHTML = list.map((s) => `
      <tr>
        <td><strong>${esc(s.title)}</strong><div class="field-hint">${esc(String(s.strategy || "").slice(0, 120))}</div></td>
        <td>${esc(s.exam || "—")} • ${esc(s.year || "")}</td>
        <td><span class="badge ${s.consent ? "badge-emerald" : "badge-rose"}">${s.consent ? "Consented" : "No Consent"}</span></td>
        <td><button type="button" class="btn btn-secondary btn-sm" data-cms-story-verify="${esc(s.id)}">${s.verified ? "Admin Verified" : "Self-Reported"}</button></td>
        <td>
          <select class="select" style="width:auto;min-height:30px;padding:3px 8px;font-size:0.75rem;" data-cms-story-status="${esc(s.id)}" aria-label="Story status">
            ${STORY_STATUSES.map((st) => `<option value="${esc(st)}" ${(s.status || "Draft") === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
          </select>
        </td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input type="text" class="input" style="max-width:150px;min-height:30px;padding:3px 8px;font-size:0.75rem;" value="${esc(s.adminNotes || "")}" placeholder="Reviewer note" data-cms-story-note="${esc(s.id)}" />
            <button type="button" class="btn btn-ghost btn-sm" data-cms-story-save-note="${esc(s.id)}">Save</button>
          </div>
        </td>
      </tr>`).join("");
  }

  function renderModeration() {
    const tb = document.getElementById("cmsModerationTbody");
    if (!tb) return;
    const reports = readJSON(KEYS.reports, []) || [];
    if (!reports.length) {
      tb.innerHTML = `<tr><td colspan="5" class="text-muted">No flagged items in the moderation queue.</td></tr>`;
      return;
    }
    tb.innerHTML = reports.map((r) => `
      <tr>
        <td>${esc(r.createdAt || "")}</td>
        <td><code>${esc(r.targetType)}:${esc(r.targetId)}</code></td>
        <td>${esc(r.reason || "")}</td>
        <td><span class="badge ${r.status === "open" ? "badge-amber" : "badge-slate"}">${esc(r.status || "open")}</span></td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" data-cms-mod-hide="${esc(r.id)}" data-cms-mod-target="${esc(r.targetId)}">Hide Doubt</button>
            <button type="button" class="btn btn-ghost btn-sm" data-cms-mod-dismiss="${esc(r.id)}">Dismiss</button>
          </div>
        </td>
      </tr>`).join("");
  }

  function computeLocalStorageKB() {
    let bytes = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i) || "";
        if (k.startsWith("examTracker_") || k.startsWith("jobPrep_")) {
          bytes += (k.length + (window.localStorage.getItem(k) || "").length) * 2;
        }
      }
    } catch { /* ignore */ }
    return (bytes / 1024).toFixed(1);
  }

  function renderAnalytics() {
    const hGrid = document.getElementById("cmsHealthGrid");
    const tb = document.getElementById("cmsAnalyticsTbody");
    if (!hGrid || !tb) return;

    const courses = readJSON(KEYS.courses, []) || [];
    const pyqs = readJSON(KEYS.pyqs, []) || [];
    const ca = readJSON(KEYS.ca, []) || [];
    const jobs = readJSON(KEYS.jobs, []) || [];
    const stories = readJSON(KEYS.stories, []) || [];
    const reports = readJSON(KEYS.reports, []) || [];
    const doubts = readJSON(KEYS.doubts, []) || [];
    const audit = readJSON(KEYS.audit, []) || [];
    const swActive = Boolean(navigator.serviceWorker && navigator.serviceWorker.controller);

    const healthCards = [
      ["Network Status", navigator.onLine ? "Online" : "Offline", "navigator.onLine"],
      ["Service Worker", swActive ? "Active" : "Not Controlling", "Offline shell cache"],
      ["Browser Storage", `${computeLocalStorageKB()} KB`, "examTracker_* UTF-16 estimate"],
      ["Backend Token", getSessionToken() ? "Set (Session)" : "Not Set", "Code.gs v8 sessionStorage"],
    ];
    hGrid.innerHTML = healthCards.map(([l, v, h]) => `
      <article class="glass-card kpi-card">
        <span class="kpi-label">${esc(l)}</span>
        <div class="kpi-value" style="font-size:1.15rem;">${esc(v)}</div>
        <div class="kpi-hint">${esc(h)}</div>
      </article>`).join("");

    const cPub = courses.filter((c) => c && (c.editorialStatus || "Published") === "Published").length;
    const cVer = courses.filter((c) => c && c.verifyStatus === "Verified").length;
    const cBrk = courses.filter((c) => c && c.verifyStatus === "Broken").length;
    const caDraft = ca.filter((a) => a && a.editorialStatus === "Draft").length;
    const jOpen = jobs.filter((j) => j && j.lastDate && j.lastDate >= todayIso()).length;
    const stSub = stories.filter((s) => s && (s.status === "Submitted" || s.status === "Under Review")).length;
    const repOpen = reports.filter((r) => r && r.status === "open").length;

    const rows = [
      ["Courses & Playlists", courses.length, `${cPub} published • ${cVer} verified • ${cBrk} broken`, "Local / Code.gs"],
      ["PYQ Bank", pyqs.length, `${pyqs.filter((q) => q && q.lastAttempt).length} attempted locally`, "Local"],
      ["Current Affairs", ca.length, `${caDraft} draft • ${ca.length - caDraft} active`, "Local / RSS"],
      ["Recruitment Notices", jobs.length, `${jOpen} open closing date(s)`, "Local (shared w/ Student App)"],
      ["Success Stories", stories.length, `${stSub} awaiting review • ${stories.filter((s) => s && s.status === "Published").length} published`, "Local"],
      ["Community Doubt Drafts", doubts.length, `${doubts.filter((d) => d && d.hidden).length} hidden • ${repOpen} open flag(s)`, "Local"],
      ["Audit Log Events", audit.length, "Mutations & exports logged (no secrets)", "Local"],
      ["DAU / Registered Users / AI Spend", "N/A", "Requires connected Supabase + AI proxy", "Backend Required"],
    ];
    tb.innerHTML = rows.map(([name, total, brk, scope]) => `
      <tr><td><strong>${esc(name)}</strong></td><td>${esc(total)}</td><td>${esc(brk)}</td><td><span class="badge badge-slate">${esc(scope)}</span></td></tr>`).join("");
  }

  function renderGlobalSearch() {
    const inp = document.getElementById("cmsGlobalSearch");
    const out = document.getElementById("cmsGlobalSearchResults");
    if (!inp || !out) return;
    const q = inp.value.trim().toLowerCase();
    if (!q) { out.innerHTML = ""; return; }
    const hits = [];
    (readJSON(KEYS.courses, []) || []).forEach((c) => {
      if (c && `${c.title} ${c.subject} ${c.exam}`.toLowerCase().includes(q)) hits.push({ label: c.title, type: "Course", view: "courses" });
    });
    (readJSON(KEYS.pyqs, []) || []).forEach((p) => {
      if (p && `${p.question} ${p.exam} ${p.subject}`.toLowerCase().includes(q)) hits.push({ label: String(p.question).slice(0, 70), type: "PYQ", view: "pyqs" });
    });
    (readJSON(KEYS.ca, []) || []).forEach((a) => {
      if (a && `${a.headline} ${a.category}`.toLowerCase().includes(q)) hits.push({ label: a.headline, type: "CA", view: "ca" });
    });
    (readJSON(KEYS.jobs, []) || []).forEach((j) => {
      if (j && `${j.title} ${j.category}`.toLowerCase().includes(q)) hits.push({ label: j.title, type: "Recruitment", view: "jobs" });
    });
    (readJSON(KEYS.stories, []) || []).forEach((s) => {
      if (s && `${s.title} ${s.exam}`.toLowerCase().includes(q)) hits.push({ label: s.title, type: "Story", view: "stories" });
    });
    out.innerHTML = hits.length
      ? hits.slice(0, 12).map((h) => `<button type="button" class="btn btn-ghost btn-sm" style="margin:2px 4px 2px 0;" data-cms-jump="${esc(h.view)}">[${esc(h.type)}] ${esc(h.label)}</button>`).join("")
      : `<span class="field-hint">No matches in local CMS stores for "${esc(q)}".</span>`;
  }

  function renderTickets() {
    const tb = document.getElementById("cmsTicketsTbody");
    if (!tb) return;
    const list = readJSON(KEYS.tickets, []) || [];
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="5" class="text-muted">No support tickets queued locally.</td></tr>`;
      return;
    }
    const statuses = ["Open", "Assigned", "In Progress", "Waiting for Student", "Escalated", "Resolved", "Closed"];
    tb.innerHTML = list.map((t) => `
      <tr>
        <td><code>${esc(t.ticketNo)}</code></td>
        <td><strong>${esc(t.subject)}</strong><div class="field-hint">${esc(t.category)} • ${esc(t.description || "")}</div></td>
        <td><span class="badge ${t.priority === "Urgent" || t.priority === "High" ? "badge-rose" : "badge-slate"}">${esc(t.priority)}</span></td>
        <td>
          <select class="select" style="width:auto;min-height:30px;padding:3px 8px;font-size:0.75rem;" data-cms-tkt-status="${esc(t.id)}" aria-label="Ticket status">
            ${statuses.map((s) => `<option value="${esc(s)}" ${(t.status || "Open") === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input type="text" class="input" style="max-width:160px;min-height:30px;padding:3px 8px;font-size:0.75rem;" value="${esc(t.reply || "")}" placeholder="Public reply..." data-cms-tkt-reply="${esc(t.id)}" />
            <button type="button" class="btn btn-ghost btn-sm" data-cms-tkt-save="${esc(t.id)}">Save</button>
          </div>
        </td>
      </tr>`).join("");
  }

  function renderQuality() {
    const tb = document.getElementById("cmsQualityTbody");
    const sum = document.getElementById("cmsQualitySummary");
    if (!tb) return;
    const issues = computeQualityIssues();
    const hi = issues.filter((i) => i.severity === "High").length;
    const med = issues.filter((i) => i.severity === "Medium").length;
    const lo = issues.filter((i) => i.severity === "Low").length;
    if (sum) {
      sum.textContent = issues.length
        ? `${issues.length} local metadata flag(s): ${hi} High • ${med} Medium • ${lo} Low`
        : "No local metadata issues found.";
    }
    if (!issues.length) {
      tb.innerHTML = `<tr><td colspan="4" class="text-muted">All local metadata checks passed (live HTTP link reachability requires a server worker).</td></tr>`;
      return;
    }
    tb.innerHTML = issues
      .map((i) => {
        const cls = i.severity === "High" ? "badge-rose" : (i.severity === "Medium" ? "badge-amber" : "badge-slate");
        return `<tr><td><span class="badge ${cls}">${esc(i.severity)}</span></td><td>${esc(i.store)}</td><td>${esc(i.issue)}</td><td>${esc(i.record)}</td></tr>`;
      })
      .join("");
  }

  function renderAudit() {
    const tb = document.getElementById("cmsAuditTbody");
    if (!tb) return;
    const filter = document.getElementById("cmsAuditEntityFilter")?.value || "all";
    const localAudit = (readJSON(KEYS.audit, []) || []).filter((r) => r && (filter === "all" || r.entity === filter));
    if (!localAudit.length) {
      tb.innerHTML = `<tr><td colspan="4" class="text-muted">No matching CMS actions recorded yet.</td></tr>`;
      return;
    }
    tb.innerHTML = localAudit
      .map((row) => `<tr><td>${esc(row.at)}</td><td><strong>${esc(row.action)}</strong></td><td>${esc(row.entity)}</td><td><code>${esc(row.recordId)}</code></td></tr>`)
      .join("");
  }

  function renderAll() {
    renderOverview();
    renderCourses();
    renderPyqs();
    renderCa();
    renderJobs();
    renderStories();
    renderModeration();
    renderTickets();
    renderQuality();
    renderAnalytics();
    renderAudit();
    const authEl = document.getElementById("cmsAuthStatus");
    if (authEl) {
      authEl.textContent = getSessionToken()
        ? "Session token is set (kept in sessionStorage only — cleared when tab closes)."
        : "No session token set. Local edits work; server-protected Code.gs calls require your SHARED_SECRET.";
    }
  }

  function downloadJson(name, data) {
    if (utils.downloadFile) {
      utils.downloadFile(name, JSON.stringify(data, null, 2), "application/json");
    }
  }

  function exportBundle() {
    const bundle = {
      schemaVersion: "job-prep-cms-bundle-v1",
      exportedAt: new Date().toISOString(),
      courses: readJSON(KEYS.courses, []),
      pyqs: readJSON(KEYS.pyqs, []),
      currentAffairs: readJSON(KEYS.ca, []),
      recruitmentNotices: readJSON(KEYS.jobs, []),
      auditLog: readJSON(KEYS.audit, []),
    };
    downloadJson("job-prep-cms-full-bundle.json", bundle);
    logAudit("export_bundle", "BulkImport", "all");
    renderAudit();
    setStatus("Exported full CMS JSON bundle (courses, PYQs, CA, recruitment notices & audit log).");
  }

  function parseImportPayload(raw, target) {
    const text = String(raw || "").trim();
    if (!text) return { error: "Paste JSON array or CSV content first." };
    let rows = [];
    if (text.startsWith("[") || text.startsWith("{")) {
      try {
        const parsed = stripDangerous(JSON.parse(text));
        rows = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return { error: "Invalid JSON syntax." };
      }
    } else {
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return { error: "CSV requires a header row plus at least one data row." };
      const headers = parseCsvLine(lines[0]).map((h) => h.trim());
      rows = lines.slice(1).map((line) => {
        const cols = parseCsvLine(line);
        const obj = {};
        headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ""; });
        return obj;
      });
    }

    const existingKey = target === "courses" ? KEYS.courses : (target === "ca" ? KEYS.ca : KEYS.jobs);
    const existing = readJSON(existingKey, []) || [];
    const dupSet = new Set(
      existing.map((item) => {
        if (target === "courses") return String(item?.url || "").trim().toLowerCase();
        if (target === "ca") return String(item?.headline || "").trim().toLowerCase();
        return `${String(item?.title || "").trim().toLowerCase()}|${String(item?.lastDate || "").trim()}`;
      }).filter(Boolean)
    );

    const validNew = [];
    let duplicateCount = 0;
    let invalidCount = 0;

    rows.forEach((r) => {
      if (!r || typeof r !== "object") { invalidCount += 1; return; }
      if (target === "courses") {
        const title = String(r.title || "").trim();
        const url = safeUrl(r.url);
        if (!title || !isHttpsUrl(url)) { invalidCount += 1; return; }
        const dk = url.toLowerCase();
        if (dupSet.has(dk)) { duplicateCount += 1; return; }
        dupSet.add(dk);
        validNew.push({
          id: utils.uid ? utils.uid("vid") : `vid_${Date.now()}_${validNew.length}`,
          title,
          url,
          subject: String(r.subject || "General Knowledge").trim(),
          portal: String(r.portal || r.channel || "Open Portal").trim(),
          exam: String(r.exam || "All Exams").trim(),
          language: String(r.language || "English").trim(),
          level: String(r.level || "Beginner").trim(),
          status: "Not Started",
          bookmarked: false,
          verifyStatus: VERIFY_STATES.includes(r.verifyStatus) ? r.verifyStatus : "Needs Review",
          editorialStatus: STAGES.includes(r.editorialStatus) ? r.editorialStatus : "Draft",
        });
      } else if (target === "ca") {
        const headline = String(r.headline || "").trim();
        const date = String(r.date || r.publishedDate || todayIso()).trim();
        if (!headline) { invalidCount += 1; return; }
        const dk = headline.toLowerCase();
        if (dupSet.has(dk)) { duplicateCount += 1; return; }
        dupSet.add(dk);
        const srcUrl = r.sourceUrl ? safeUrl(r.sourceUrl) : "";
        validNew.push({
          id: utils.uid ? utils.uid("ca") : `ca_${Date.now()}_${validNew.length}`,
          headline,
          date,
          publishedDate: date,
          category: String(r.category || "National News").trim(),
          sourceUrl: srcUrl && isHttpsUrl(srcUrl) ? srcUrl : "",
          source: String(r.source || "CMS Bulk Import").trim(),
          summary: String(r.summary || r.keyFact || "").trim(),
          keyFact: String(r.keyFact || r.summary || "").trim(),
          editorialStatus: STAGES.includes(r.editorialStatus) ? r.editorialStatus : "Draft",
          read: false,
          bookmarked: false,
        });
      } else {
        const title = String(r.title || "").trim();
        if (!title) { invalidCount += 1; return; }
        const lastDate = String(r.lastDate || "").trim();
        const dk = `${title.toLowerCase()}|${lastDate}`;
        if (dupSet.has(dk)) { duplicateCount += 1; return; }
        dupSet.add(dk);
        const jUrl = r.url ? safeUrl(r.url) : "";
        validNew.push({
          id: utils.uid ? utils.uid("job") : `job_${Date.now()}_${validNew.length}`,
          title,
          category: String(r.category || "Other").trim(),
          lastDate,
          url: jUrl && isHttpsUrl(jUrl) ? jUrl : "",
          status: JOB_STATUSES.includes(r.status) ? r.status : "Interested",
          notes: String(r.notes || "").trim(),
          addedAt: new Date().toISOString(),
        });
      }
    });

    return { validNew, duplicateCount, invalidCount, total: rows.length };
  }

  function init() {
    const theme = window.localStorage.getItem(KEYS.theme) || "light";
    document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "midnight");

    document.querySelectorAll("[data-cms-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = btn.dataset.cmsView;
        document.querySelectorAll("[data-cms-view]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll(".cms-view").forEach((sec) => sec.classList.toggle("is-active", sec.id === `cms-${v}`));
      });
    });

    document.getElementById("cmsToggleThemeBtn")?.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "light" ? "midnight" : "light";
      document.documentElement.setAttribute("data-theme", next);
      window.localStorage.setItem(KEYS.theme, next);
    });

    document.getElementById("cmsSaveTokenBtn")?.addEventListener("click", () => {
      const val = (document.getElementById("cmsTokenInput")?.value || "").trim();
      try {
        window.sessionStorage.setItem(KEYS.sessionToken, val);
        document.getElementById("cmsTokenInput").value = "";
      } catch { /* ignore */ }
      logAudit("token_set", "Auth", "session");
      renderAll();
    });

    document.getElementById("cmsClearTokenBtn")?.addEventListener("click", () => {
      try { window.sessionStorage.removeItem(KEYS.sessionToken); } catch { /* ignore */ }
      logAudit("token_cleared", "Auth", "session");
      renderAll();
    });

    // Courses
    document.getElementById("cmsCourseSearch")?.addEventListener("input", () => renderCourses());
    document.getElementById("cmsCourseStageFilter")?.addEventListener("change", () => renderCourses());

    document.getElementById("cmsAddCourseForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = safeUrl(document.getElementById("cmsCourseUrl").value.trim());
      const title = document.getElementById("cmsCourseTitle").value.trim();
      if (!title || !isHttpsUrl(url)) return setStatus("Enter a valid HTTPS URL and course title.");
      const list = readJSON(KEYS.courses, []) || [];
      const rec = {
        id: utils.uid ? utils.uid("vid") : `vid_${Date.now()}`,
        title,
        url,
        subject: document.getElementById("cmsCourseSubject").value.trim() || "General Knowledge",
        portal: document.getElementById("cmsCourseChannel").value.trim() || "Open Portal",
        exam: document.getElementById("cmsCourseExam").value,
        language: "English",
        level: "Beginner",
        status: "Not Started",
        bookmarked: false,
        verifyStatus: document.getElementById("cmsCourseVerify").value,
        editorialStatus: document.getElementById("cmsCourseStage").value,
      };
      list.unshift(rec);
      writeJSON(KEYS.courses, list);
      logAudit("create", "Course", rec.id);
      e.target.reset();
      renderAll();
      const sync = await postToSheet({ type: "video", video: rec });
      setStatus(sync.ok ? "Course saved & pushed to CourseVideos sheet!" : "Course saved locally (sheet sync unavailable or token missing).");
    });

    document.getElementById("cmsCoursesTbody")?.addEventListener("click", async (e) => {
      const stageBtn = e.target.closest("[data-cms-c-stage]");
      if (stageBtn) {
        const list = readJSON(KEYS.courses, []) || [];
        const c = list.find((x) => x.id === stageBtn.dataset.cmsCStage);
        if (!c) return;
        c.editorialStatus = STAGES[(STAGES.indexOf(c.editorialStatus || "Published") + 1) % STAGES.length];
        writeJSON(KEYS.courses, list);
        logAudit(`stage:${c.editorialStatus}`, "Course", c.id);
        renderAll();
        return;
      }
      const cyc = e.target.closest("[data-cms-c-verify]");
      if (cyc) {
        const list = readJSON(KEYS.courses, []) || [];
        const c = list.find((x) => x.id === cyc.dataset.cmsCVerify);
        if (!c) return;
        c.verifyStatus = VERIFY_STATES[(VERIFY_STATES.indexOf(c.verifyStatus || "Needs Review") + 1) % VERIFY_STATES.length];
        writeJSON(KEYS.courses, list);
        logAudit(`verify:${c.verifyStatus}`, "Course", c.id);
        renderAll();
        return;
      }
      const del = e.target.closest("[data-cms-c-del]");
      if (del) {
        const id = del.dataset.cmsCDel;
        writeJSON(KEYS.courses, (readJSON(KEYS.courses, []) || []).filter((x) => x.id !== id));
        logAudit("delete", "Course", id);
        renderAll();
        await postToSheet({ type: "video_delete", id });
      }
    });

    // PYQs
    document.getElementById("cmsPyqSearch")?.addEventListener("input", () => renderPyqs());
    document.getElementById("cmsPyqTbody")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-cms-p-del]");
      if (!del) return;
      const id = del.dataset.cmsPDel;
      writeJSON(KEYS.pyqs, (readJSON(KEYS.pyqs, []) || []).filter((x) => x.id !== id));
      logAudit("delete", "PYQ", id);
      renderAll();
    });

    // Current Affairs
    document.getElementById("cmsAddCaForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const headline = document.getElementById("cmsCaHeadline").value.trim();
      const date = document.getElementById("cmsCaDate").value;
      if (!headline || !date) return;
      const rawUrl = document.getElementById("cmsCaUrl").value.trim();
      if (rawUrl && !isHttpsUrl(rawUrl)) return setStatus("Current Affairs source URL must use HTTPS.");
      const srcUrl = rawUrl ? safeUrl(rawUrl) : "";
      const summary = document.getElementById("cmsCaSummary").value.trim();
      const item = {
        id: utils.uid ? utils.uid("ca") : `ca_${Date.now()}`,
        headline,
        date,
        publishedDate: date,
        category: document.getElementById("cmsCaCategory").value,
        sourceUrl: srcUrl,
        source: document.getElementById("cmsCaSource").value.trim() || "CMS Verified Entry",
        summary,
        keyFact: summary,
        editorialStatus: document.getElementById("cmsCaStage").value,
        read: false,
        bookmarked: false,
      };
      const list = readJSON(KEYS.ca, []) || [];
      list.unshift(item);
      writeJSON(KEYS.ca, list);
      logAudit(`save:${item.editorialStatus}`, "CurrentAffairs", item.id);
      e.target.reset();
      renderAll();
      const sync = item.editorialStatus === "Published" ? await postToSheet({ type: "ca", item }) : { ok: false };
      setStatus(sync.ok ? "Current affair published & synced!" : `Saved locally as ${item.editorialStatus}.`);
    });

    document.getElementById("cmsCaTbody")?.addEventListener("click", async (e) => {
      const stBtn = e.target.closest("[data-cms-ca-stage]");
      if (stBtn) {
        const list = readJSON(KEYS.ca, []) || [];
        const a = list.find((x) => x.id === stBtn.dataset.cmsCaStage);
        if (!a) return;
        a.editorialStatus = STAGES[(STAGES.indexOf(a.editorialStatus || "Published") + 1) % STAGES.length];
        writeJSON(KEYS.ca, list);
        logAudit(`stage:${a.editorialStatus}`, "CurrentAffairs", a.id);
        renderAll();
        return;
      }
      const del = e.target.closest("[data-cms-ca-del]");
      if (!del) return;
      const id = del.dataset.cmsCaDel;
      writeJSON(KEYS.ca, (readJSON(KEYS.ca, []) || []).filter((x) => x.id !== id));
      logAudit("delete", "CurrentAffairs", id);
      renderAll();
      await postToSheet({ type: "ca_delete", id });
    });

    // Recruitment Notices
    document.getElementById("cmsJobCatFilter")?.addEventListener("change", () => renderJobs());
    document.getElementById("cmsAddJobForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("cmsJobTitle").value.trim();
      const rawUrl = document.getElementById("cmsJobUrl").value.trim();
      if (!title) return;
      if (rawUrl && !isHttpsUrl(rawUrl)) return setStatus("Official recruitment URL must use HTTPS.");
      const list = readJSON(KEYS.jobs, []) || [];
      const rec = {
        id: utils.uid ? utils.uid("job") : `job_${Date.now()}`,
        title,
        category: document.getElementById("cmsJobCategory").value,
        lastDate: document.getElementById("cmsJobLastDate").value,
        url: rawUrl ? safeUrl(rawUrl) : "",
        status: document.getElementById("cmsJobStatus").value,
        notes: document.getElementById("cmsJobNotes").value.trim(),
        addedAt: new Date().toISOString(),
      };
      list.unshift(rec);
      writeJSON(KEYS.jobs, list);
      logAudit("create", "Recruitment", rec.id);
      e.target.reset();
      renderAll();
      setStatus("Verified recruitment notice saved to tracker.");
    });

    document.getElementById("cmsJobsTbody")?.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-cms-job-status]");
      if (!sel) return;
      const list = readJSON(KEYS.jobs, []) || [];
      const j = list.find((x) => x.id === sel.dataset.cmsJobStatus);
      if (!j) return;
      j.status = sel.value;
      writeJSON(KEYS.jobs, list);
      logAudit(`status:${sel.value}`, "Recruitment", j.id);
      renderAll();
    });

    document.getElementById("cmsJobsTbody")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-cms-job-del]");
      if (!del) return;
      const id = del.dataset.cmsJobDel;
      writeJSON(KEYS.jobs, (readJSON(KEYS.jobs, []) || []).filter((x) => x.id !== id));
      logAudit("delete", "Recruitment", id);
      renderAll();
    });

    // Bulk Import (Dry-Run Safe)
    document.getElementById("cmsImportFile")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ta = document.getElementById("cmsImportTextarea");
        if (ta) ta.value = String(reader.result || "");
      };
      reader.readAsText(file);
    });

    document.getElementById("cmsImportPreviewBtn")?.addEventListener("click", () => {
      const target = document.getElementById("cmsImportTarget").value;
      const raw = document.getElementById("cmsImportTextarea").value;
      const out = document.getElementById("cmsImportSummary");
      const commitBtn = document.getElementById("cmsImportCommitBtn");
      const result = parseImportPayload(raw, target);
      if (result.error) {
        pendingImport = null;
        if (commitBtn) commitBtn.disabled = true;
        if (out) out.innerHTML = `<span class="badge badge-rose">Error</span> ${esc(result.error)}`;
        return;
      }
      pendingImport = { target, rows: result.validNew };
      if (commitBtn) commitBtn.disabled = result.validNew.length === 0;
      if (out) {
        out.innerHTML = `
          <span class="badge badge-emerald">${result.validNew.length} New Valid</span>
          <span class="badge badge-amber">${result.duplicateCount} Duplicate Skipped</span>
          <span class="badge badge-rose">${result.invalidCount} Invalid Skipped</span>
          <span class="field-hint" style="margin-left:8px;">(Parsed ${result.total} row(s) — dry run only, nothing saved yet.)</span>`;
      }
    });

    document.getElementById("cmsImportCommitBtn")?.addEventListener("click", () => {
      if (!pendingImport || !pendingImport.rows.length) return;
      const { target, rows } = pendingImport;
      const key = target === "courses" ? KEYS.courses : (target === "ca" ? KEYS.ca : KEYS.jobs);
      const existing = readJSON(key, []) || [];
      writeJSON(key, [...rows, ...existing]);
      logAudit(`import:${rows.length}`, "BulkImport", target);
      const out = document.getElementById("cmsImportSummary");
      if (out) out.innerHTML = `<span class="badge badge-emerald">Imported ${rows.length} record(s) into ${esc(target)}.</span>`;
      pendingImport = null;
      document.getElementById("cmsImportCommitBtn").disabled = true;
      renderAll();
    });

    // Success Stories Review Queue
    document.getElementById("cmsStoryStatusFilter")?.addEventListener("change", () => renderStories());
    document.getElementById("cmsExportStoriesBtn")?.addEventListener("click", () => {
      downloadJson("job-prep-success-stories-export.json", readJSON(KEYS.stories, []));
      logAudit("export", "SuccessStory", "all");
      renderAudit();
    });
    document.getElementById("cmsStoriesTbody")?.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-cms-story-status]");
      if (!sel) return;
      const list = readJSON(KEYS.stories, []) || [];
      const s = list.find((x) => x.id === sel.dataset.cmsStoryStatus);
      if (!s) return;
      if (sel.value === "Published" && !s.consent) {
        setStatus("Blocked: cannot mark story Published without explicit student consent.");
        renderStories();
        return;
      }
      s.status = sel.value;
      writeJSON(KEYS.stories, list);
      logAudit(`status:${sel.value}`, "SuccessStory", s.id);
      renderAll();
    });
    document.getElementById("cmsStoriesTbody")?.addEventListener("click", (e) => {
      const ver = e.target.closest("[data-cms-story-verify]");
      if (ver) {
        const list = readJSON(KEYS.stories, []) || [];
        const s = list.find((x) => x.id === ver.dataset.cmsStoryVerify);
        if (!s) return;
        s.verified = !s.verified;
        writeJSON(KEYS.stories, list);
        logAudit(`verify:${s.verified}`, "SuccessStory", s.id);
        renderAll();
        return;
      }
      const saveNote = e.target.closest("[data-cms-story-save-note]");
      if (saveNote) {
        const id = saveNote.dataset.cmsStorySaveNote;
        const inp = Array.from(document.querySelectorAll("[data-cms-story-note]")).find((el) => el.dataset.cmsStoryNote === id);
        const list = readJSON(KEYS.stories, []) || [];
        const s = list.find((x) => x.id === id);
        if (!s || !inp) return;
        s.adminNotes = inp.value.trim();
        writeJSON(KEYS.stories, list);
        logAudit("reviewer_note", "SuccessStory", id);
        renderAll();
      }
    });

    document.getElementById("cmsModerationTbody")?.addEventListener("click", (e) => {
      const hideBtn = e.target.closest("[data-cms-mod-hide]");
      if (hideBtn) {
        const repId = hideBtn.dataset.cmsModHide;
        const targetId = hideBtn.dataset.cmsModTarget;
        const doubts = readJSON(KEYS.doubts, []) || [];
        const d = doubts.find((x) => x.id === targetId);
        if (d) { d.hidden = true; writeJSON(KEYS.doubts, doubts); }
        const reps = readJSON(KEYS.reports, []) || [];
        const r = reps.find((x) => x.id === repId);
        if (r) { r.status = "actioned"; writeJSON(KEYS.reports, reps); }
        logAudit("hide_doubt", "Moderation", targetId);
        renderAll();
        return;
      }
      const disBtn = e.target.closest("[data-cms-mod-dismiss]");
      if (disBtn) {
        const repId = disBtn.dataset.cmsModDismiss;
        const reps = readJSON(KEYS.reports, []) || [];
        const r = reps.find((x) => x.id === repId);
        if (r) { r.status = "dismissed"; writeJSON(KEYS.reports, reps); }
        logAudit("dismiss_report", "Moderation", repId);
        renderAll();
      }
    });

    // Global CMS Search & Analytics Export
    document.getElementById("cmsGlobalSearch")?.addEventListener("input", () => renderGlobalSearch());
    document.getElementById("cmsGlobalSearchResults")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cms-jump]");
      if (!btn) return;
      const v = btn.dataset.cmsJump;
      document.querySelectorAll("[data-cms-view]").forEach((b) => b.classList.toggle("is-active", b.dataset.cmsView === v));
      document.querySelectorAll(".cms-view").forEach((sec) => sec.classList.toggle("is-active", sec.id === `cms-${v}`));
    });
    document.getElementById("cmsExportAnalyticsCsvBtn")?.addEventListener("click", () => {
      const rows = [
        ["Courses", (readJSON(KEYS.courses, []) || []).length],
        ["PYQs", (readJSON(KEYS.pyqs, []) || []).length],
        ["CurrentAffairs", (readJSON(KEYS.ca, []) || []).length],
        ["RecruitmentNotices", (readJSON(KEYS.jobs, []) || []).length],
        ["SuccessStories", (readJSON(KEYS.stories, []) || []).length],
        ["DoubtDrafts", (readJSON(KEYS.doubts, []) || []).length],
        ["ModerationReports", (readJSON(KEYS.reports, []) || []).length],
        ["AuditEvents", (readJSON(KEYS.audit, []) || []).length],
        ["LocalStorageKB", computeLocalStorageKB()],
      ];
      const csv = ["Metric,Value", ...rows.map((r) => r.map(csvEscape).join(","))].join("\n");
      if (utils.downloadFile) utils.downloadFile("job-prep-cms-summary.csv", csv, "text/csv;charset=utf-8");
      logAudit("export_summary_csv", "Analytics", "all");
      renderAudit();
    });

    document.getElementById("cmsTicketsTbody")?.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-cms-tkt-status]");
      if (!sel) return;
      const list = readJSON(KEYS.tickets, []) || [];
      const t = list.find((x) => x.id === sel.dataset.cmsTktStatus);
      if (!t) return;
      t.status = sel.value;
      writeJSON(KEYS.tickets, list);
      logAudit(`status:${sel.value}`, "SupportTicket", t.ticketNo || t.id);
      renderAll();
    });
    document.getElementById("cmsTicketsTbody")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cms-tkt-save]");
      if (!btn) return;
      const id = btn.dataset.cmsTktSave;
      const inp = Array.from(document.querySelectorAll("[data-cms-tkt-reply]")).find((el) => el.dataset.cmsTktReply === id);
      const list = readJSON(KEYS.tickets, []) || [];
      const t = list.find((x) => x.id === id);
      if (!t || !inp) return;
      t.reply = inp.value.trim();
      writeJSON(KEYS.tickets, list);
      logAudit("reply", "SupportTicket", t.ticketNo || t.id);
      renderAll();
    });

    // Quality Checker
    document.getElementById("cmsQualityRefreshBtn")?.addEventListener("click", () => {
      renderOverview();
      renderQuality();
    });

    // Audit Log
    document.getElementById("cmsAuditEntityFilter")?.addEventListener("change", () => renderAudit());
    document.getElementById("cmsExportAuditCsvBtn")?.addEventListener("click", () => {
      const rows = readJSON(KEYS.audit, []) || [];
      const header = ["Timestamp", "Action", "Entity", "RecordID"].join(",");
      const body = rows.map((r) => [r.at, r.action, r.entity, r.recordId].map(csvEscape).join(","));
      if (utils.downloadFile) {
        utils.downloadFile("job-prep-cms-audit.csv", [header, ...body].join("\n"), "text/csv;charset=utf-8");
      }
    });

    // Exports & Sheet Sync
    document.getElementById("cmsExportBundleBtn")?.addEventListener("click", exportBundle);
    document.getElementById("cmsExportBundleBtn2")?.addEventListener("click", exportBundle);
    document.getElementById("cmsExportCoursesBtn")?.addEventListener("click", () => {
      downloadJson("job-prep-courses-export.json", readJSON(KEYS.courses, []));
      logAudit("export", "Course", "all");
      renderAudit();
    });
    const exportPyqs = () => {
      downloadJson("job-prep-pyqs-export.json", readJSON(KEYS.pyqs, []));
      logAudit("export", "PYQ", "all");
      renderAudit();
    };
    document.getElementById("cmsExportPyqBtn")?.addEventListener("click", exportPyqs);
    document.getElementById("cmsPyqExportBtn")?.addEventListener("click", exportPyqs);
    document.getElementById("cmsExportCaBtn")?.addEventListener("click", () => {
      downloadJson("job-prep-current-affairs-export.json", readJSON(KEYS.ca, []));
      logAudit("export", "CurrentAffairs", "all");
      renderAudit();
    });
    const exportJobs = () => {
      downloadJson("job-prep-recruitment-export.json", readJSON(KEYS.jobs, []));
      logAudit("export", "Recruitment", "all");
      renderAudit();
    };
    document.getElementById("cmsExportJobsBtn")?.addEventListener("click", exportJobs);
    document.getElementById("cmsExportJobsBtn2")?.addEventListener("click", exportJobs);

    document.getElementById("cmsSyncSheetsBtn")?.addEventListener("click", async () => {
      const courses = readJSON(KEYS.courses, []) || [];
      const r = await postToSheet({ type: "video_batch", videos: courses });
      logAudit("sync_batch", "CourseVideos", String(courses.length));
      renderAudit();
      setStatus(r.ok ? `Synced ${courses.length} course(s) to CourseVideos sheet!` : "Sync failed — check Code.gs URL or session token.");
    });

    renderAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
