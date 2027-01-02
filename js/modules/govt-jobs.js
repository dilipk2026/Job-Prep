/**
 * js/modules/govt-jobs.js — Official Recruitment Portals, Personal Application
 * Deadline Tracker & Private In-Memory Age Eligibility Checker.
 * Strictly zero fabricated vacancies, fake notifications, or unverified dates.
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
    { name: "UPPSC", cat: "UP Govt", url: "https://uppsc.up.nic.in/" },
    { name: "UPSSSC", cat: "UP Govt", url: "https://upsssc.gov.in/" },
    { name: "UP Police (UPPRPB)", cat: "UP Govt", url: "https://uppbpb.gov.in/" },
    { name: "UPSC Official", cat: "Other", url: "https://upsc.gov.in/" },
  ];

  const APP_STATUSES = ["Interested", "Preparing", "Application Started", "Applied", "Not Interested"];
  let catFilter = "all";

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
      const shown = all.filter((j) => j && (catFilter === "all" || j.category === catFilter));
      if (!shown.length) {
        listEl.innerHTML = `<div class="empty-state">No recruitment deadlines saved yet. Check official portals above and add verified notices you are applying for (zero fake job posts are pre-loaded).</div>`;
        return;
      }

      listEl.innerHTML = shown
        .map((j) => {
          const safe = j.url ? utils.safeUrl(j.url) : "";
          return `
            <div class="dash-mini-item" style="flex-wrap:wrap;gap:10px;">
              <div class="dash-mini-copy">
                <div class="dash-mini-title">${esc(j.title)}</div>
                <div class="dash-mini-meta">
                  <span class="badge badge-purple">${esc(j.category || "Govt")}</span>
                  ${deadlineBadge(j.lastDate)}
                  ${j.lastDate ? `Last date: ${esc(j.lastDate)}` : ""}
                  ${j.notes ? ` • ${esc(j.notes)}` : ""}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <select class="select" style="width:auto;min-height:30px;padding:3px 8px;font-size:0.75rem;" data-gj-status="${esc(j.id)}" aria-label="Application status">
                  ${APP_STATUSES.map((s) => `<option value="${esc(s)}" ${j.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                </select>
                ${safe ? `<a class="btn btn-ghost btn-sm" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">Official ↗</a>` : ""}
                <button type="button" class="icon-btn danger" data-gj-del="${esc(j.id)}" title="Remove">✕</button>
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

      document.getElementById("gjAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("gjTitleInput").value.trim();
        const lastDate = document.getElementById("gjLastDateInput").value;
        const url = utils.safeUrl(document.getElementById("gjUrlInput").value.trim());
        if (!title) return;
        const list = loadTracked();
        list.unshift({
          id: utils.uid("job"),
          title,
          category: document.getElementById("gjCatInput").value,
          lastDate,
          url,
          status: "Interested",
          notes: document.getElementById("gjNotesInput").value.trim(),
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
        const del = e.target.closest("[data-gj-del]");
        if (!del) return;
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
        out.innerHTML = `<span class="badge ${ok ? "badge-emerald" : "badge-rose"}">${ok ? "Potentially Eligible" : "Potentially Not Eligible"}</span> Age on ${esc(cutoff)}: <strong>${age.years}y ${age.months}m ${age.days}d</strong> (Limit: ${minAge}–${effMax}y incl. +${relax}y relaxation). <em>Always confirm against the official PDF notice. DOB is not saved.</em>`;
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.govtJobs = govtJobs;
})();
