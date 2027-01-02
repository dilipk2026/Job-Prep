/**
 * js/modules/gk-hub.js — Static GK Library (16 topics), Banking Awareness (10 modules)
 * & Uttar Pradesh GK Hub (5 pillars) with Official Sources & 1–3–7–21 SRS integration.
 * Strictly factual reference checklists — zero fabricated news or statistics.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PROGRESS_KEY = "examTracker_gkProgress_v20";

  const OFFICIAL_SOURCES = [
    { name: "PIB India", url: "https://pib.gov.in/", note: "Official Govt of India press releases" },
    { name: "RBI", url: "https://www.rbi.org.in/", note: "Monetary policy & banking circulars" },
    { name: "ISRO", url: "https://www.isro.gov.in/", note: "Space missions & launch updates" },
    { name: "Election Commission", url: "https://www.eci.gov.in/", note: "Constitutional & election data" },
    { name: "UP Govt Portal", url: "https://up.gov.in/", note: "Uttar Pradesh schemes & notifications" },
    { name: "News on AIR", url: "https://newsonair.gov.in/", note: "All India Radio public bulletins" },
  ];

  const TABS = [
    {
      id: "static",
      label: "Static GK (16)",
      items: [
        { id: "gk_hist", title: "Indian History", note: "Indus Valley, Vedic, Maurya, Gupta, Medieval Dynasties & Modern Freedom Movement (1857–1947)." },
        { id: "gk_geo", title: "Indian Geography", note: "Physiographic divisions, Himalayan & Peninsular rivers, monsoons, soils & natural vegetation." },
        { id: "gk_polity", title: "Indian Polity", note: "Preamble, Fundamental Rights/Duties, DPSP, Parliament, Judiciary, Constitutional Amendments & Panchayati Raj." },
        { id: "gk_econ", title: "Indian Economy", note: "National income (GDP/GNP), inflation (CPI/WPI), Five-Year Plans, fiscal policy, GST & Union Budget." },
        { id: "gk_sci", title: "General Science", note: "Everyday science applications, SI units, measuring instruments & scientific laws." },
        { id: "gk_phy", title: "Physics", note: "Motion, force, optics, electricity, magnetism, sound, heat, work-power-energy." },
        { id: "gk_chem", title: "Chemistry", note: "Periodic table, acids/bases/salts, metals & alloys, carbon compounds & chemical reactions." },
        { id: "gk_bio", title: "Biology", note: "Cell structure, human organ systems, vitamins, diseases, plant physiology & genetics." },
        { id: "gk_comp", title: "Computer Awareness", note: "Hardware/software, OS, MS Office shortcuts, networking, internet protocols & cyber security." },
        { id: "gk_days", title: "Important Days", note: "National & international observance dates and official themes for SSC, Railway & Banking." },
        { id: "gk_books", title: "Books and Authors", note: "Historical classics, freedom-fighter writings & notable contemporary Indian authors." },
        { id: "gk_awards", title: "Awards and Honours", note: "Bharat Ratna, Padma awards, Gallantry awards, Nobel, Jnanpith, Booker & sports honours." },
        { id: "gk_parks", title: "National Parks", note: "Biosphere reserves, tiger reserves, Ramsar wetlands & wildlife sanctuaries by state." },
        { id: "gk_dams", title: "Rivers and Dams", note: "Major river origins, tributaries, multipurpose hydro projects & cities on river banks." },
        { id: "gk_census", title: "Census and Demographics", note: "Census 2011 literacy, sex ratio, population density, highest/lowest states & UTs." },
        { id: "gk_culture", title: "Indian Culture", note: "Classical dances, folk arts, music gharanas, temples, UNESCO heritage sites & festivals." },
      ],
    },
    {
      id: "banking",
      label: "Banking Awareness (10)",
      items: [
        { id: "bk_rbi", title: "RBI and Its Functions", note: "Central banking role, currency issuance, banker to Govt/banks, regulation & supervision." },
        { id: "bk_terms", title: "Banking Terminology", note: "CASA, NPA, CRR, SLR, Repo, Reverse Repo, MSF, Bank Rate, Basel norms & KYC/AML." },
        { id: "bk_mp", title: "Monetary Policy", note: "MPC structure, inflation targeting framework & quantitative vs qualitative policy tools." },
        { id: "bk_inst", title: "Financial Institutions", note: "NABARD, SIDBI, EXIM Bank, NHB, SEBI, IRDAI, PFRDA & DICGC mandates." },
        { id: "bk_acc", title: "Types of Bank Accounts", note: "Savings, Current, Fixed Deposit, Recurring Deposit, NRE/NRO/FCNR & BSBD accounts." },
        { id: "bk_dig", title: "Digital Banking", note: "Core Banking Solution (CBS), mobile/net banking, CBDC (e-Rupee) & tokenization." },
        { id: "bk_pay", title: "Payment Systems", note: "NPCI, UPI, IMPS, NEFT, RTGS, AePS, BBPS, NACH, FASTag & RuPay basics." },
        { id: "bk_incl", title: "Financial Inclusion", note: "PMJDY, Business Correspondents, Priority Sector Lending (PSL) targets & Small Finance Banks." },
        { id: "bk_sch", title: "Govt Financial Schemes", note: "PMJJBY, PMSBY, APY, Mudra Yojana, Stand-Up India, Sukanya Samriddhi & PPF." },
        { id: "bk_ca", title: "Banking Current Affairs", note: "Track RBI bi-monthly MPC reviews, bank mergers, penalties & financial-stability updates." },
      ],
    },
    {
      id: "upgk",
      label: "Uttar Pradesh GK (5 Pillars)",
      items: [
        { id: "up_hist", title: "UP History", note: "Mahajanapadas (Kashi, Kosala, Vatsa), Sultanate/Mughal heritage, 1857 revolt (Meerut/Lucknow/Jhansi) & freedom movement." },
        { id: "up_geo", title: "UP Geography", note: "75 districts, 18 divisions, Ganga-Yamuna-Gomti-Ghaghara basins, Terai/Plains/Bundelkhand & dams." },
        { id: "up_cult", title: "UP Culture", note: "Kathak, Raslila, Nautanki, Kajari, Biraha, Kumbh Mela, ODOP craft hubs & historical monuments." },
        { id: "up_admin", title: "UP Administration", note: "Bicameral legislature (Vidhan Sabha/Parishad), High Court (Prayagraj/Lucknow bench) & state commissions." },
        { id: "up_econ", title: "UP Economy & Current Affairs", note: "Agriculture (wheat/sugarcane), expressways, industrial corridors, UP state budget, welfare schemes & sports/awards." },
      ],
    },
    {
      id: "schemes",
      label: "Govt Schemes (Ref)",
      items: [
        { id: "sch_myscheme", title: "myScheme Official Portal (Central & State)", note: "Verify current scheme eligibility & benefits directly on myscheme.gov.in — zero fabricated amounts stored locally." },
        { id: "sch_pmjdy", title: "Financial Inclusion Schemes", note: "Track PMJDY, PMJJBY, PMSBY, APY, Mudra & Stand-Up India official ministry updates." },
        { id: "sch_agri", title: "Agriculture & Rural Development", note: "Track PM-KISAN, PMFBY, MGNREGA, PMGSY & Soil Health Card official guidelines." },
        { id: "sch_health", title: "Health, Education & Skill Missions", note: "Track Ayushman Bharat (PM-JAY), NEP 2020 initiatives, PM SHRI & Skill India." },
        { id: "sch_up", title: "Uttar Pradesh Flagship Schemes", note: "Verify latest UP schemes (ODOP, Kanya Sumangala, Mukhyamantri Abhyudaya, etc.) on up.gov.in." },
      ],
    },
    {
      id: "reports",
      label: "Reports & Indices (Ref)",
      items: [
        { id: "rep_budget", title: "Union Budget & Economic Survey", note: "Always verify edition year on indiabudget.gov.in — never mix figures across financial years." },
        { id: "rep_rbi", title: "RBI Financial Stability & Annual Report", note: "Track official macro/banking metrics on rbi.org.in." },
        { id: "rep_mospi", title: "MoSPI CPI, GDP & Periodic Labour Survey", note: "Official national statistical releases on mospi.gov.in." },
        { id: "rep_niti", title: "NITI Aayog SDG India & Health Indices", note: "Check state rankings and methodology directly on niti.gov.in." },
        { id: "rep_global", title: "Global Indices (HDI, GII, Climate)", note: "Record publishing body, edition year, and India's exact rank from official releases (e.g. undp.org)." },
      ],
    },
  ];

  let activeTab = "static";

  function loadDone() {
    const raw = storage.getJSON(PROGRESS_KEY, {});
    return raw && typeof raw === "object" ? raw : {};
  }

  function saveDone(obj) {
    storage.setJSON(PROGRESS_KEY, obj);
  }

  const gkHub = {
    render() {
      const box = document.getElementById("gkHubContent");
      const tabsEl = document.getElementById("gkHubTabs");
      if (!box) return;
      const done = loadDone();

      if (tabsEl) {
        tabsEl.innerHTML = TABS.map((t) => {
          const c = t.items.filter((x) => done[x.id]).length;
          return `<button type="button" class="chip ${activeTab === t.id ? "is-active" : ""}" data-gk-tab="${esc(t.id)}">${esc(t.label)} • ${c}/${t.items.length}</button>`;
        }).join("");
      }

      const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
      const completed = tab.items.filter((x) => done[x.id]).length;
      const pct = Math.round((completed / tab.items.length) * 100);

      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong style="font-size:0.9rem;">${esc(tab.label)} Mastery</strong>
          <span class="badge ${pct === 100 ? "badge-emerald" : "badge-cyan"}">${completed}/${tab.items.length} revised (${pct}%)</span>
        </div>
        <div class="exam-progress-track" style="margin-bottom:14px;"><div class="exam-progress-fill" style="width:${pct}%;"></div></div>
        <div class="resource-grid">
          ${tab.items
            .map((it) => {
              const checked = Boolean(done[it.id]);
              return `
                <article class="resource-card" style="gap:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:650;color:var(--text-primary);font-size:0.9rem;">
                      <input type="checkbox" data-gk-check="${esc(it.id)}" ${checked ? "checked" : ""} style="width:16px;height:16px;accent-color:var(--accent-purple);" />
                      <span>${esc(it.title)}</span>
                    </label>
                    <button type="button" class="btn btn-ghost btn-sm" data-gk-srs="${esc(it.id)}">+ SRS</button>
                  </div>
                  <p class="resource-note" style="margin:0;">${esc(it.note)}</p>
                </article>`;
            })
            .join("")}
        </div>
        <div style="margin-top:16px;">
          <div class="field-label" style="margin-bottom:8px;">Verified Official Sources (No Login)</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${OFFICIAL_SOURCES.map(
              (s) => `<a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" title="${esc(s.note)}">${esc(s.name)} ↗</a>`
            ).join("")}
          </div>
        </div>`;
    },

    init() {
      this.render();
      document.getElementById("gkHubTabs")?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-gk-tab]");
        if (!b) return;
        activeTab = b.dataset.gkTab;
        this.render();
      });
      document.getElementById("gkHubContent")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-gk-check]");
        if (!cb) return;
        const done = loadDone();
        if (cb.checked) done[cb.dataset.gkCheck] = true;
        else delete done[cb.dataset.gkCheck];
        saveDone(done);
        this.render();
      });
      document.getElementById("gkHubContent")?.addEventListener("click", (e) => {
        const srsBtn = e.target.closest("[data-gk-srs]");
        if (!srsBtn || !JobPrep.modules.revision) return;
        let found = null;
        TABS.forEach((t) => t.items.forEach((it) => { if (it.id === srsBtn.dataset.gkSrs) found = { ...it, tab: t.label }; }));
        if (!found) return;
        const res = JobPrep.modules.revision.addCard({
          front: `GK Revise: ${found.title}`,
          back: found.note,
          subject: "General Awareness",
          difficulty: "Medium",
        });
        if (res && res.ok) JobPrep.components.showToast(`Added "${found.title}" to 1–3–7–21 SRS queue!`, "success");
      });

      document.getElementById("caExportDigestBtn")?.addEventListener("click", () => {
        const all = storage.getJSON(STORAGE_KEYS.currentAffairs, []) || [];
        const month = document.getElementById("caMonthFilter")?.value || "";
        const filtered = month ? all.filter((a) => a && String(a.date || a.publishedDate || "").startsWith(month)) : all;
        const payload = {
          exportedAt: new Date().toISOString(),
          monthFilter: month || "all",
          count: filtered.length,
          articles: filtered,
        };
        utils.downloadFile(`job-prep-ca-digest-${month || "all"}.json`, JSON.stringify(payload, null, 2), "application/json");
        JobPrep.components?.showToast?.(`Exported ${filtered.length} current affairs item(s)!`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.gkHub = gkHub;
})();
