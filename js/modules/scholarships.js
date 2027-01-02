/**
 * js/modules/scholarships.js — Official Government Scholarship Portals,
 * Free Learning & Skill Platforms (clear free-vs-cert-fee & login indicators),
 * and Reusable Scholarship Documents Checklist.
 *
 * Strictly zero fabricated scholarship amounts, dates, or eligibility rules.
 * Complements existing `#officialRefsCard` (NCERT, e-PG Pathshala, NDLI, Budget).
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DOCS_KEY = "examTracker_scholarshipDocs_v27";

  const PORTALS = [
    {
      name: "National Scholarship Portal (NSP)",
      group: "scholarship",
      scope: "Central & State",
      cost: "Free portal",
      login: "Login required to apply",
      url: "https://scholarships.gov.in/",
      note: "Official Govt of India portal for central, UGC/AICTE & state scholarship schemes. Verify exact eligibility/dates per academic year.",
    },
    {
      name: "UP Scholarship Portal",
      group: "scholarship",
      scope: "Uttar Pradesh",
      cost: "Free portal",
      login: "Login required to apply",
      url: "https://scholarship.up.gov.in/",
      note: "Official UP Pre-Matric, Post-Matric & Dashmottar scholarship applications and status verification.",
    },
    {
      name: "myScheme (Central & State)",
      group: "scholarship",
      scope: "All India",
      cost: "Free portal",
      login: "No login to browse",
      url: "https://www.myscheme.gov.in/",
      note: "Official Govt of India scheme discovery engine for scholarships & financial assistance.",
    },
    {
      name: "AICTE Student Schemes",
      group: "scholarship",
      scope: "Technical / Higher Ed",
      cost: "Free info",
      login: "Apply via NSP",
      url: "https://www.aicte-india.org/schemes/students-development-schemes",
      note: "Official information for Pragati, Saksham & Swanath scholarships.",
    },
    {
      name: "SWAYAM",
      group: "course",
      scope: "Free Courses",
      cost: "Free audit • Optional exam fee",
      login: "Login to enroll",
      url: "https://swayam.gov.in/",
      note: "Ministry of Education MOOCs. Video lectures & notes are free; proctored certificate exam may carry an optional fee.",
    },
    {
      name: "NPTEL",
      group: "course",
      scope: "Free Courses",
      cost: "Free videos • Optional cert fee",
      login: "No login to watch",
      url: "https://nptel.ac.in/",
      note: "IIT/IISc open engineering, science & humanities courses.",
    },
    {
      name: "DIKSHA",
      group: "course",
      scope: "School & Teaching",
      cost: "100% Free",
      login: "No login to browse",
      url: "https://diksha.gov.in/",
      note: "Official NCERT/MoE digital textbook & teacher-learning platform (Hindi, English & regional languages).",
    },
    {
      name: "Skill India Digital Hub",
      group: "course",
      scope: "Skill Development",
      cost: "Free / Govt-supported",
      login: "Login to enroll",
      url: "https://www.skillindiadigital.gov.in/",
      note: "Official digital literacy, office skills, data entry & career readiness courses.",
    },
    {
      name: "PM eVIDYA",
      group: "course",
      scope: "Open Education",
      cost: "100% Free",
      login: "No login required",
      url: "https://pmevidya.education.gov.in/",
      note: "Multi-mode digital/TV/radio education resources from Ministry of Education.",
    },
  ];

  const DOC_CHECKLIST = [
    { id: "doc_aadhaar", label: "Identity proof (as required by official scheme)", req: "Conditional" },
    { id: "doc_marks", label: "Previous class / semester mark sheets & certificates", req: "Mandatory" },
    { id: "doc_income", label: "Valid income certificate (for need-based schemes)", req: "Conditional" },
    { id: "doc_caste", label: "Category certificate (if applying under reserved category)", req: "Conditional" },
    { id: "doc_domicile", label: "Domicile / residence certificate (state schemes e.g. UP)", req: "Conditional" },
    { id: "doc_bank", label: "Student bank passbook / DBT-enabled account details", req: "Mandatory" },
    { id: "doc_photo", label: "Recent passport-size photograph & signature", req: "Mandatory" },
    { id: "doc_inst", label: "Institution bonafide / fee receipt & verification", req: "Mandatory" },
  ];

  let activeFilter = "all";

  function loadDocs() {
    const raw = storage.getJSON(DOCS_KEY, {});
    return raw && typeof raw === "object" ? raw : {};
  }

  function render() {
    const grid = document.getElementById("schPortalsGrid");
    if (grid) {
      const shown = PORTALS.filter((p) => activeFilter === "all" || p.group === activeFilter);
      grid.innerHTML = shown.map((p) => `
        <article class="resource-card">
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge ${p.group === "scholarship" ? "badge-emerald" : "badge-cyan"}">${esc(p.scope)}</span>
            <span class="badge badge-slate">${esc(p.cost)}</span>
            <span class="badge badge-amber">${esc(p.login)}</span>
          </div>
          <h3 class="resource-title">${esc(p.name)}</h3>
          <p class="resource-note">${esc(p.note)}</p>
          <div class="resource-foot">
            <a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">Open Official ↗</a>
          </div>
        </article>`).join("");
    }

    const docsEl = document.getElementById("schDocsChecklist");
    const badgeEl = document.getElementById("schDocsBadge");
    if (docsEl) {
      const done = loadDocs();
      const cnt = DOC_CHECKLIST.filter((d) => done[d.id]).length;
      if (badgeEl) badgeEl.textContent = `${cnt}/${DOC_CHECKLIST.length} ready`;
      docsEl.innerHTML = DOC_CHECKLIST.map((d) => `
        <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.83rem;padding:6px 0;border-bottom:1px solid var(--border-subtle);cursor:pointer;">
          <span style="display:flex;align-items:center;gap:8px;">
            <input type="checkbox" data-sch-doc="${esc(d.id)}" ${done[d.id] ? "checked" : ""} />
            <span>${esc(d.label)}</span>
          </span>
          <span class="badge ${d.req === "Mandatory" ? "badge-purple" : "badge-slate"}">${esc(d.req)}</span>
        </label>`).join("");
    }
  }

  const scholarships = {
    render,
    init() {
      if (!document.getElementById("scholarshipsCard")) return;
      render();
      document.getElementById("schFilterSelect")?.addEventListener("change", (e) => {
        activeFilter = e.target.value || "all";
        render();
      });
      document.getElementById("schDocsChecklist")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-sch-doc]");
        if (!cb) return;
        const done = loadDocs();
        if (cb.checked) done[cb.dataset.schDoc] = true;
        else delete done[cb.dataset.schDoc];
        storage.setJSON(DOCS_KEY, done);
        render();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.scholarships = scholarships;
})();
