/**
 * js/modules/resources.js — Free CA Magazines, Exam Links & Study Materials
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DEFAULT_LINKS = [
    { id: "lnk_pib", label: "PIB Official News", url: "https://pib.gov.in/", note: "Official Government of India press releases" },
    { id: "lnk_rbi", label: "RBI Press Releases", url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx", note: "Monetary policy, repo rate & banking updates" },
    { id: "lnk_ssc", label: "SSC Portal", url: "https://ssc.gov.in/", note: "Official SSC CGL, CHSL & MTS notifications" },
    { id: "lnk_ibps", label: "IBPS Official", url: "https://www.ibps.in/", note: "PO, Clerk & RRB recruitment updates" },
  ];

  const DEFAULT_MAGAZINES = [
    { id: "mag_def_sumati", title: "Monthly Current Affairs Magazine", monthYear: "December 2026", exam: "UPSC / IAS", language: "English", publisher: "Sumati IAS", url: "https://www.sumatiias.com/monthly-current-affairs" },
    { id: "mag_def_tatva", title: "TATVA Monthly + Practice Questions", monthYear: "December 2026", exam: "UPSC / IAS", language: "English", publisher: "InstiCloud", url: "https://insti.cloud/upsc-current-affairs" },
    { id: "mag_def_disha_hi", title: "प्रगति मासिक करंट अफेयर्स", monthYear: "December 2026", exam: "SSC Exams", language: "Hindi", publisher: "Disha Pragati", url: "https://dishapublication.com/pages/disha-free-monthly-current-affairs-e-magazine" },
    { id: "mag_def_padhai", title: "Subject-Wise CA Compilation", monthYear: "December 2026", exam: "Banking", language: "English", publisher: "PadhAI", url: "https://padhai.ai/news/monthly-magazines" },
    { id: "mag_def_brain", title: "Monthly Revision Digest", monthYear: "December 2026", exam: "State PSC", language: "Both", publisher: "BrainParrot", url: "https://brainparrot.com/monthly" },
  ];

  let examFilter = "all";

  const resources = {
    getLinks() {
      const l = storage.getJSON(STORAGE_KEYS.links, null);
      if (Array.isArray(l) && l.length > 0) return l;
      storage.setJSON(STORAGE_KEYS.links, DEFAULT_LINKS);
      return DEFAULT_LINKS;
    },

    getMagazines() {
      const m = storage.getJSON(STORAGE_KEYS.magazines, null);
      if (Array.isArray(m) && m.length > 0) return m;
      storage.setJSON(STORAGE_KEYS.magazines, DEFAULT_MAGAZINES);
      return DEFAULT_MAGAZINES;
    },

    render() {
      const linksEl = document.getElementById("resourcesQuickLinksGrid");
      if (linksEl) {
        linksEl.innerHTML = this.getLinks()
          .map(
            (l) => `
            <article class="resource-card">
              <span class="badge badge-cyan">Official Link</span>
              <h3 class="resource-title">${esc(l.label)}</h3>
              <p class="resource-note">${esc(l.note || l.url)}</p>
              <div class="resource-foot">
                <a class="btn btn-primary btn-sm" href="${esc(utils.safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">Open ↗</a>
                <button type="button" class="icon-btn danger" data-link-del="${esc(l.id)}" title="Remove">✕</button>
              </div>
            </article>`
          )
          .join("");
      }

      const magsEl = document.getElementById("resourcesMagazinesGrid");
      if (magsEl) {
        const filtered = examFilter === "all"
          ? this.getMagazines()
          : this.getMagazines().filter((m) => m.exam === examFilter);

        magsEl.innerHTML = filtered
          .map(
            (m) => `
            <article class="resource-card">
              <div style="display:flex;justify-content:space-between;gap:6px;">
                <span class="badge badge-purple">${esc(m.exam)}</span>
                <span class="badge badge-emerald">${esc(m.language || "English")}</span>
              </div>
              <h3 class="resource-title">${esc(m.title)}</h3>
              <p class="resource-note">${esc(m.publisher)} • ${esc(m.monthYear)}</p>
              <div class="resource-foot">
                <a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(m.url))}" target="_blank" rel="noopener noreferrer">Read / PDF ↗</a>
                <button type="button" class="icon-btn danger" data-mag-del="${esc(m.id)}" title="Remove">✕</button>
              </div>
            </article>`
          )
          .join("");
      }
    },

    init() {
      this.render();

      document.querySelectorAll("[data-res-exam]").forEach((chip) => {
        chip.addEventListener("click", () => {
          examFilter = chip.dataset.resExam;
          document.querySelectorAll("[data-res-exam]").forEach((c) => c.classList.toggle("is-active", c === chip));
          this.render();
        });
      });

      document.getElementById("addResourceLinkForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const label = document.getElementById("resLinkLabel").value.trim();
        const url = document.getElementById("resLinkUrl").value.trim();
        if (!label || !url) return;
        const list = this.getLinks();
        list.push({ id: utils.uid("lnk"), label, url, note: "Custom study bookmark" });
        storage.setJSON(STORAGE_KEYS.links, list);
        e.target.reset();
        this.render();
        JobPrep.components.showToast("Resource link added!", "success");
      });

      document.getElementById("pullMagsBtn")?.addEventListener("click", async () => {
        try {
          const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "mags" });
          if (res && res.status === "ok" && Array.isArray(res.mags)) {
            if (res.mags.length > 0) storage.setJSON(STORAGE_KEYS.magazines, res.mags);
            this.render();
            JobPrep.components.showToast(`Pulled ${res.mags.length} magazine(s) from Sheet!`, "success");
          } else {
            JobPrep.components.showToast("Redeploy local Code.gs v6 to enable ?action=mags.", "warn");
          }
        } catch {
          JobPrep.components.showToast("Could not pull magazines right now.", "warn");
        }
      });

      document.getElementById("addMagazineForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const mag = {
          id: utils.uid("mag"),
          title: document.getElementById("magTitle").value.trim(),
          publisher: document.getElementById("magPublisher").value.trim(),
          monthYear: document.getElementById("magMonth").value.trim(),
          exam: document.getElementById("magExam").value,
          language: document.getElementById("magLang").value,
          url: document.getElementById("magUrl").value.trim(),
        };
        if (!mag.title || !mag.url) return;
        const list = this.getMagazines();
        list.unshift(mag);
        storage.setJSON(STORAGE_KEYS.magazines, list);
        e.target.reset();
        this.render();
        JobPrep.components.showToast("Magazine added to library!", "success");
        JobPrep.integrations.googleSheets.post({ type: "mag", mag }).catch(() => {});
      });

      document.getElementById("resourcesQuickLinksGrid")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-link-del]");
        if (!del) return;
        storage.setJSON(STORAGE_KEYS.links, this.getLinks().filter((l) => l.id !== del.dataset.linkDel));
        this.render();
      });

      document.getElementById("resourcesMagazinesGrid")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-mag-del]");
        if (!del) return;
        const id = del.dataset.magDel;
        storage.setJSON(STORAGE_KEYS.magazines, this.getMagazines().filter((m) => m.id !== id));
        this.render();
        JobPrep.integrations.googleSheets.post({ type: "mag_delete", id }).catch(() => {});
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.resources = resources;
})();
