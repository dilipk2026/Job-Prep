/**
 * js/admin.js — Owner CMS & Content Management Studio Controller
 * Manages real browser stores & optional Code.gs v8 server-verified writes.
 * ZERO hardcoded passwords, ZERO fake auth, ZERO fake user counts.
 * Admin token is kept strictly in sessionStorage (cleared on tab close).
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const esc = (s) => (JobPrep.utils?.escapeHtml ? JobPrep.utils.escapeHtml(s) : String(s ?? ""));
  const safeUrl = (u) => (JobPrep.utils?.safeUrl ? JobPrep.utils.safeUrl(u) : "");

  const KEYS = {
    courses: "examTracker_courseVideos_v17",
    pyqs: "examTracker_pyqBank_v13",
    ca: "examTracker_currentAffairs_v4",
    mocks: "examTracker_mocks_v3",
    srs: "examTracker_srs_v3",
    notes: "examTracker_notesLib_v15",
    audit: "examTracker_adminAudit_v1",
    syncLog: "examTracker_syncLog_v2",
    theme: "examTracker_theme_v1",
    sessionToken: "jobPrep_cmsSessionToken_v1",
  };

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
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

  function logAudit(action, entity, recordId) {
    const arr = readJSON(KEYS.audit, []);
    arr.unshift({
      at: new Date().toLocaleString("en-IN"),
      action: String(action || ""),
      entity: String(entity || ""),
      recordId: String(recordId || ""),
    });
    writeJSON(KEYS.audit, arr.slice(0, 100));
  }

  function setStatus(msg) {
    const el = document.getElementById("cmsStatusText");
    if (el) el.textContent = msg;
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

  function renderOverview() {
    const grid = document.getElementById("cmsKpiGrid");
    if (!grid) return;
    const courses = readJSON(KEYS.courses, []) || [];
    const pyqs = readJSON(KEYS.pyqs, []) || [];
    const ca = readJSON(KEYS.ca, []) || [];
    const mocks = readJSON(KEYS.mocks, []) || [];
    const srs = readJSON(KEYS.srs, []) || [];
    const notes = readJSON(KEYS.notes, []) || [];
    const audit = readJSON(KEYS.audit, []) || [];
    const unverified = courses.filter((c) => c && c.verifyStatus === "Needs Review").length;

    const cards = [
      ["Free Courses / Playlists", courses.length, `${unverified} needing link review`],
      ["PYQ Bank Questions", pyqs.length, "Verified / user-entered"],
      ["Current Affairs", ca.length, "Saved / RSS-fetched"],
      ["Logged Mock Tests", mocks.length, "Actual student history"],
      ["SRS Flashcards", srs.length, "1–3–7–21 revision queue"],
      ["Digital Notes", notes.length, "Workspace records"],
      ["Audit Log Events", audit.length, "CMS mutations logged"],
      ["Backend Token", getSessionToken() ? "Set (Session)" : "Not Set", "sessionStorage only"],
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
    const list = readJSON(KEYS.courses, []) || [];
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="6" class="text-muted">No courses saved yet.</td></tr>`;
      return;
    }
    tb.innerHTML = list
      .map((c) => {
        const st = c.verifyStatus || "Needs Review";
        const badgeCls = st === "Verified" ? "badge-emerald" : (st === "Broken" ? "badge-rose" : "badge-amber");
        return `
          <tr>
            <td><strong>${esc(c.title)}</strong><div class="field-hint">${esc(c.url || "")}</div></td>
            <td>${esc(c.subject || "")}</td>
            <td>${esc(c.exam || "All Exams")}</td>
            <td>${esc(c.portal || "")}</td>
            <td><span class="badge ${badgeCls}">${esc(st)}</span></td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a class="btn btn-ghost btn-sm" href="${esc(safeUrl(c.url) || "#")}" target="_blank" rel="noopener noreferrer">Open ↗</a>
                <button type="button" class="btn btn-secondary btn-sm" data-cms-c-verify="${esc(c.id)}">Cycle Status</button>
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
      tb.innerHTML = `<tr><td colspan="5" class="text-muted">No Current Affairs saved yet.</td></tr>`;
      return;
    }
    tb.innerHTML = list
      .slice(0, 60)
      .map(
        (a) => `
        <tr>
          <td>${esc(a.date || "")}</td>
          <td><span class="badge badge-cyan">${esc(a.category || "News")}</span></td>
          <td><strong>${esc(a.headline)}</strong><div class="field-hint">${esc(a.summary || a.keyFact || "")}</div></td>
          <td>${a.sourceUrl ? `<a href="${esc(safeUrl(a.sourceUrl) || "#")}" target="_blank" rel="noopener noreferrer">${esc(a.source || "Source")} ↗</a>` : esc(a.source || "Manual")}</td>
          <td><button type="button" class="icon-btn danger" data-cms-ca-del="${esc(a.id)}" title="Delete">✕</button></td>
        </tr>`
      )
      .join("");
  }

  function renderAudit() {
    const tb = document.getElementById("cmsAuditTbody");
    if (!tb) return;
    const localAudit = readJSON(KEYS.audit, []) || [];
    if (!localAudit.length) {
      tb.innerHTML = `<tr><td colspan="4" class="text-muted">No CMS actions recorded yet.</td></tr>`;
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
    renderAudit();
    const authEl = document.getElementById("cmsAuthStatus");
    if (authEl) {
      authEl.textContent = getSessionToken()
        ? "Session token is set (kept in sessionStorage only — cleared when tab closes)."
        : "No session token set. Local edits work; server-protected Code.gs calls require your SHARED_SECRET.";
    }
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

    document.getElementById("cmsAddCourseForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = safeUrl(document.getElementById("cmsCourseUrl").value.trim());
      const title = document.getElementById("cmsCourseTitle").value.trim();
      if (!title || !url) return setStatus("Enter a valid https/http URL and title.");
      const list = readJSON(KEYS.courses, []) || [];
      const rec = {
        id: JobPrep.utils?.uid ? JobPrep.utils.uid("vid") : `vid_${Date.now()}`,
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
      const cyc = e.target.closest("[data-cms-c-verify]");
      if (cyc) {
        const order = ["Needs Review", "Verified", "Broken"];
        const list = readJSON(KEYS.courses, []) || [];
        const c = list.find((x) => x.id === cyc.dataset.cmsCVerify);
        if (!c) return;
        c.verifyStatus = order[(order.indexOf(c.verifyStatus || "Needs Review") + 1) % order.length];
        writeJSON(KEYS.courses, list);
        logAudit("status_change", "Course", c.id);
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

    document.getElementById("cmsPyqSearch")?.addEventListener("input", () => renderPyqs());
    document.getElementById("cmsPyqTbody")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-cms-p-del]");
      if (!del) return;
      const id = del.dataset.cmsPDel;
      writeJSON(KEYS.pyqs, (readJSON(KEYS.pyqs, []) || []).filter((x) => x.id !== id));
      logAudit("delete", "PYQ", id);
      renderAll();
    });

    document.getElementById("cmsAddCaForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const headline = document.getElementById("cmsCaHeadline").value.trim();
      const date = document.getElementById("cmsCaDate").value;
      if (!headline || !date) return;
      const srcUrl = safeUrl(document.getElementById("cmsCaUrl").value.trim());
      const item = {
        id: JobPrep.utils?.uid ? JobPrep.utils.uid("ca") : `ca_${Date.now()}`,
        headline,
        date,
        publishedDate: date,
        category: document.getElementById("cmsCaCategory").value,
        sourceUrl: srcUrl,
        source: "CMS Verified Entry",
        summary: document.getElementById("cmsCaSummary").value.trim(),
        keyFact: document.getElementById("cmsCaSummary").value.trim(),
        read: false,
        bookmarked: false,
      };
      const list = readJSON(KEYS.ca, []) || [];
      list.unshift(item);
      writeJSON(KEYS.ca, list);
      logAudit("publish", "CurrentAffairs", item.id);
      e.target.reset();
      renderAll();
      const sync = await postToSheet({ type: "ca", item });
      setStatus(sync.ok ? "Current affair published & synced!" : "Saved locally (sheet sync unavailable or token missing).");
    });

    document.getElementById("cmsCaTbody")?.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-cms-ca-del]");
      if (!del) return;
      const id = del.dataset.cmsCaDel;
      writeJSON(KEYS.ca, (readJSON(KEYS.ca, []) || []).filter((x) => x.id !== id));
      logAudit("delete", "CurrentAffairs", id);
      renderAll();
      await postToSheet({ type: "ca_delete", id });
    });

    const dl = (name, data) => {
      if (JobPrep.utils?.downloadFile) {
        JobPrep.utils.downloadFile(name, JSON.stringify(data, null, 2), "application/json");
      }
    };
    document.getElementById("cmsExportCoursesBtn")?.addEventListener("click", () => {
      dl("job-prep-courses-export.json", readJSON(KEYS.courses, []));
      logAudit("export", "Course", "all");
      renderAudit();
    });
    document.getElementById("cmsExportPyqBtn")?.addEventListener("click", () => {
      dl("job-prep-pyqs-export.json", readJSON(KEYS.pyqs, []));
      logAudit("export", "PYQ", "all");
      renderAudit();
    });
    document.getElementById("cmsPyqExportBtn")?.addEventListener("click", () => {
      dl("job-prep-pyqs-export.json", readJSON(KEYS.pyqs, []));
      logAudit("export", "PYQ", "all");
      renderAudit();
    });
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
