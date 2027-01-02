/**
 * js/modules/govt-jobs.js — Official Recruitment Portals, Personal Application
 * Deadline Tracker, Confirmed/Tentative Badge, Search/Sort, Application Checklist,
 * Side-by-Side Comparison & Private In-Memory Age Eligibility Checker.
 *
 * Strictly zero fabricated vacancies, fake notifications, fake salaries, or
 * unverified dates. DOB is NEVER stored. Job-Prep never submits applications.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const TRACKER_KEY = "examTracker_jobTracker_v21";

  const OFFICIAL_PORTALS = [
    { name: "SSC Official", cat: "SSC", url: "https://ssc.gov.in/" },
    { name: "RRB Official", cat: "Railway", url: "https://www.rrbcdg.gov.in/" },
    { name: "IBPS Official", cat: "Banking", url: "https://www.ibps.in/" },
    { name: "SBI Careers", cat: "Banking", url: "https://sbi.co.in/web/careers" },
    { name: "RBI Opportunities", cat: "Banking", url: "https://opportunities.rbi.org.in/" },
    { name: "UPPSC", cat: "UP Govt", url: "https://uppsc.up.nic.in/" },
    { name: "UPSSSC", cat: "UP Govt", url: "https://upsssc.gov.in/" },
    { name: "UP Police (UPPRPB)", cat: "UP Govt", url: "https://uppbpb.gov.in/" },
    { name: "UPSC Official", cat: "Other", url: "https://upsc.gov.in/" },
    { name: "NCS Portal", cat: "Other", url: "https://www.ncs.gov.in/" },
    { name: "India.gov.in Jobs", cat: "Other", url: "https://www.india.gov.in/topics/employment" },
  ];

  const APP_STATUSES = ["Interested", "Preparing", "Application Started", "Applied", "Not Interested"];

  const CHECKLIST_STEPS = [
    { k: "read_pdf", label: "Read Official PDF" },
    { k: "eligibility", label: "Checked Eligibility" },
    { k: "docs", label: "Documents Ready" },
    { k: "photo_sig", label: "Photo & Signature" },
    { k: "submitted", label: "Submitted Officially" },
    { k: "receipt", label: "Saved Confirmation" },
  ];

  let catFilter = "all";
  let sortBy = "deadline";
  let searchQ = "";
  const compareIds = new Set();

  function loadTracked() {
    const arr = storage.getJSON(TRACKER_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveTracked(arr) {
    storage.setJSON(TRACKER_KEY, arr);
    JobPrep.emit("data:changed");
  }

  function deadlineBadge(lastDate) {
    if (!lastDate) return `<span class="badge badge-slate">No date set</span>`;
    const d = utils.date.daysUntil(lastDate);
    if (d < 0) return `<span class="badge badge-slate">Closed</span>`;
    if (d === 0) return `<span class="badge badge-rose">Last Day!</span>`;
    if (d <= 7) return `<span class="badge badge-amber">Closing in ${d}d</span>`;
    return `<span class="badge badge-emerald">${d}d left</span>`;
  }

  function calcExactAge(dobStr, cutoffStr) {
    const dob = new Date(`${dobStr}T00:00:00`);
    const cut = new Date(`${cutoffStr}T00:00:00`);
    if (isNaN(dob.getTime()) || isNaN(cut.getTime()) || dob > cut) return null;
    let years = cut.getFullYear() - dob.getFullYear();
    let months = cut.getMonth() - dob.getMonth();
    let days = cut.getDate() - dob.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(cut.getFullYear(), cut.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return { years, months, days, decimal: years + months / 12 + days / 365.25 };
  }

  function renderComparison(all) {
    const box = document.getElementById("gjCompareBox");
    if (!box) return;
    const picked = all.filter((j) => j && compareIds.has(j.id));
    if (picked.length < 2) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-size:0.88rem;">Side-by-Side Comparison (${picked.length})</strong>
        <button type="button" class="btn btn-ghost btn-sm" id="gjClearCompareBtn">Clear</button>
      </div>
      <div class="table-wrap" style="overflow-x:auto;">
        <table class="data-table">
          <thead><tr><th>Field</th>${picked.map((p) => `<th>${esc(p.title)}</th>`).join("")}</tr></thead>
          <tbody>
            <tr><td>Category</td>${picked.map((p) => `<td>${esc(p.category || "Unavailable")}</td>`).join("")}</tr>
            <tr><td>Closing Date</td>${picked.map((p) => `<td>${esc(p.lastDate || "Unavailable")} (${esc(p.dateType || "Confirmed")})</td>`).join("")}</tr>
            <tr><td>Status</td>${picked.map((p) => `<td>${esc(p.status || "Interested")}</td>`).join("")}</tr>
            <tr><td>Checklist</td>${picked.map((p) => {
              const chk = p.checklist && typeof p.checklist === "object" ? p.checklist : {};
              const done = CHECKLIST_STEPS.filter((s) => chk[s.k]).length;
              return `<td>${done}/${CHECKLIST_STEPS.length} done</td>`;
            }).join("")}</tr>
            <tr><td>Notes / Eligibility</td>${picked.map((p) => `<td>${esc(p.notes || "Unavailable")}</td>`).join("")}</tr>
            <tr><td>Official URL</td>${picked.map((p) => {
              const s = p.url ? utils.safeUrl(p.url) : "";
              return `<td>${s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">Official ↗</a>` : "Unavailable"}</td>`;
            }).join("")}</tr>
          </tbody>
        </table>
      </div>`;
    document.getElementById("gjClearCompareBtn")?.addEventListener("click", () => {
      compareIds.clear();
      this.render();
    });
  }

  const govtJobs = {
    render() {
      const portalsEl = document.getElementById("gjOfficialPortals");
      if (portalsEl) {
        portalsEl.innerHTML = OFFICIAL_PORTALS.map(
          (p) => `<a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">${esc(p.name)} <span class="badge badge-slate" style="margin-left:4px;">${esc(p.cat)}</span> ↗</a>`
        ).join("");
      }

      const listEl = document.getElementById("gjTrackedList");
      if (!listEl) return;
      const all = loadTracked();
      const tokens = searchQ
        ? (JobPrep.i18n?.expandQueryTokens ? JobPrep.i18n.expandQueryTokens(searchQ) : [searchQ.toLowerCase()])
        : [];

      const shown = all.filter((j) => {
        if (!j) return false;
        if (catFilter !== "all" && j.category !== catFilter) return false;
        if (tokens.length) {
          const hay = `${j.title} ${j.category || ""} ${j.notes || ""}`.toLowerCase();
          if (!tokens.some((t) => hay.includes(t))) return false;
        }
        return true;
      });

      if (sortBy === "deadline") {
        shown.sort((a, b) => String(a.lastDate || "9999-12-31").localeCompare(String(b.lastDate || "9999-12-31")));
      } else {
        shown.sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")));
      }

      renderComparison.call(this, all);

      if (!shown.length) {
        listEl.innerHTML = `<div class="empty-state">No recruitment deadlines saved yet. Check official portals above and add verified notices you are applying for (zero fake job posts are pre-loaded).</div>`;
        return;
      }

      listEl.innerHTML = shown
        .map((j) => {
          const safe = j.url ? utils.safeUrl(j.url) : "";
          const chk = j.checklist && typeof j.checklist === "object" ? j.checklist : {};
          const doneCount = CHECKLIST_STEPS.filter((s) => chk[s.k]).length;
          return `
            <div class="dash-mini-item" style="flex-direction:column;align-items:stretch;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;">
                <div class="dash-mini-copy">
                  <div class="dash-mini-title">${esc(j.title)}</div>
                  <div class="dash-mini-meta">
                    <span class="badge badge-purple">${esc(j.category || "Govt")}</span>
                    ${deadlineBadge(j.lastDate)}
                    <span class="badge badge-slate">${esc(j.dateType || "Confirmed")}</span>
                    <span class="badge badge-cyan">${doneCount}/${CHECKLIST_STEPS.length} checklist</span>
                    ${j.lastDate ? `Last date: ${esc(j.lastDate)}` : ""}
                    ${j.notes ? ` • ${esc(j.notes)}` : ""}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  <button type="button" class="btn ${compareIds.has(j.id) ? "btn-primary" : "btn-ghost"} btn-sm" data-gj-cmp="${esc(j.id)}">${compareIds.has(j.id) ? "Comparing" : "Compare"}</button>
                  <select class="select" style="width:auto;min-height:30px;padding:3px 8px;font-size:0.75rem;" data-gj-status="${esc(j.id)}" aria-label="Application status">
                    ${APP_STATUSES.map((s) => `<option value="${esc(s)}" ${j.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                  </select>
                  ${safe ? `<a class="btn btn-ghost btn-sm" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">Official ↗</a>` : ""}
                  <button type="button" class="icon-btn danger" data-gj-del="${esc(j.id)}" title="Remove">✕</button>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                ${CHECKLIST_STEPS.map((st) => `<button type="button" class="btn btn-sm ${chk[st.k] ? "btn-secondary" : "btn-ghost"}" style="font-size:0.7rem;padding:2px 7px;min-height:26px;" data-gj-chk="${esc(j.id)}" data-gj-chk-key="${esc(st.k)}">${chk[st.k] ? "✓ " : ""}${esc(st.label)}</button>`).join("")}
              </div>
            </div>`;
        })
        .join("");
    },

    init() {
      this.render();

      document.getElementById("gjCatFilter")?.addEventListener("change", (e) => {
        catFilter = e.target.value || "all";
        this.render();
      });
      document.getElementById("gjSortSelect")?.addEventListener("change", (e) => {
        sortBy = e.target.value || "deadline";
        this.render();
      });
      document.getElementById("gjSearchInput")?.addEventListener("input", (e) => {
        searchQ = e.target.value || "";
        this.render();
      });

      document.getElementById("gjAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("gjTitleInput").value.trim();
        const lastDate = document.getElementById("gjLastDateInput").value;
        const url = utils.safeUrl(document.getElementById("gjUrlInput").value.trim());
        const dateType = document.getElementById("gjDateTypeInput")?.value || "Confirmed";
        if (!title) return;
        const list = loadTracked();
        list.unshift({
          id: utils.uid("job"),
          title,
          category: document.getElementById("gjCatInput").value,
          lastDate,
          dateType,
          url,
          status: "Interested",
          notes: document.getElementById("gjNotesInput").value.trim(),
          checklist: {},
          addedAt: new Date().toISOString(),
        });
        saveTracked(list);
        e.target.reset();
        this.render();
        JobPrep.components.showToast("Official recruitment deadline saved!", "success");
      });

      document.getElementById("gjTrackedList")?.addEventListener("change", (e) => {
        const sel = e.target.closest("[data-gj-status]");
        if (!sel) return;
        const list = loadTracked();
        const it = list.find((x) => x.id === sel.dataset.gjStatus);
        if (!it) return;
        it.status = sel.value;
        saveTracked(list);
      });

      document.getElementById("gjTrackedList")?.addEventListener("click", (e) => {
        const cmp = e.target.closest("[data-gj-cmp]");
        if (cmp) {
          const id = cmp.dataset.gjCmp;
          if (compareIds.has(id)) compareIds.delete(id);
          else if (compareIds.size < 3) compareIds.add(id);
          else JobPrep.components?.showToast?.("Compare up to 3 notices at a time.", "info");
          this.render();
          return;
        }
        const chk = e.target.closest("[data-gj-chk]");
        if (chk) {
          const list = loadTracked();
          const it = list.find((x) => x.id === chk.dataset.gjChk);
          if (!it) return;
          it.checklist = it.checklist && typeof it.checklist === "object" ? it.checklist : {};
          const k = chk.dataset.gjChkKey;
          it.checklist[k] = !it.checklist[k];
          saveTracked(list);
          return;
        }
        const del = e.target.closest("[data-gj-del]");
        if (!del) return;
        compareIds.delete(del.dataset.gjDel);
        saveTracked(loadTracked().filter((x) => x.id !== del.dataset.gjDel));
        this.render();
      });

      // Private, in-memory Age Eligibility Checker (DOB is NEVER stored)
      document.getElementById("gjAgeForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const out = document.getElementById("gjAgeResult");
        const dob = document.getElementById("gjDobInput").value;
        const cutoff = document.getElementById("gjCutoffInput").value;
        const minAge = Number(document.getElementById("gjMinAgeInput").value) || 18;
        const maxAge = Number(document.getElementById("gjMaxAgeInput").value) || 30;
        const relax = Math.max(0, Number(document.getElementById("gjRelaxInput").value) || 0);
        const age = calcExactAge(dob, cutoff);
        if (!out || !age) {
          if (out) out.textContent = "Enter a valid Date of Birth and Cutoff Date.";
          return;
        }
        const effMax = maxAge + relax;
        const ok = age.decimal >= minAge && age.decimal <= effMax;
        out.innerHTML = `<span class="badge ${ok ? "badge-emerald" : "badge-rose"}">${ok ? "Appears Eligible" : "Appears Ineligible"}</span> Age on ${esc(cutoff)}: <strong>${age.years}y ${age.months}m ${age.days}d</strong> (Limit: ${minAge}–${effMax}y incl. +${relax}y relaxation). <em>Always verify against the official notification PDF. DOB is not saved.</em>`;
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.govtJobs = govtJobs;
})();
