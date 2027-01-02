/**
 * js/modules/study-vault.js — Formula/GK Cheat-Sheet Vault & Daily Vocab Builder
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DEFAULT_SHEETS = [
    { id: "cs_si", category: "Quant Formula", title: "SI vs CI (2-Year Difference)", body: "CI − SI = P × (r / 100)²", pinned: true },
    { id: "cs_sp", category: "Quant Formula", title: "Average Speed (Equal Distance)", body: "Avg Speed = (2ab) / (a + b)", pinned: false },
    { id: "cs_art", category: "Static GK", title: "Fundamental Rights Articles", body: "Part III — Articles 12 to 35 of the Indian Constitution.", pinned: false },
    { id: "cs_rbi", category: "Banking", title: "Repo vs Reverse Repo", body: "Repo: RBI lends to banks. Reverse Repo: RBI absorbs liquidity from banks.", pinned: false },
  ];

  const studyVault = {
    getSheets() {
      const s = storage.getJSON(STORAGE_KEYS.cheatSheets, null);
      if (Array.isArray(s)) return s;
      storage.setJSON(STORAGE_KEYS.cheatSheets, DEFAULT_SHEETS);
      return [...DEFAULT_SHEETS];
    },

    getVocab() {
      const v = storage.getJSON(STORAGE_KEYS.vocab, []);
      return Array.isArray(v) ? v : [];
    },

    render() {
      // Cheat sheets
      const q = (document.getElementById("vaultSearchInput")?.value || "").trim().toLowerCase();
      const csEl = document.getElementById("vaultSheetsGrid");
      if (csEl) {
        const sheets = [...this.getSheets()]
          .filter((c) => !q || `${c.title} ${c.category} ${c.body}`.toLowerCase().includes(q))
          .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

        csEl.innerHTML = sheets.length
          ? sheets
              .map(
                (c) => `
                <article class="resource-card" style="${c.pinned ? "border-color:var(--border-glow);" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span class="badge badge-purple">${esc(c.category)}</span>
                    <div style="display:flex;gap:4px;">
                      <button type="button" class="icon-btn" data-cs-pin="${esc(c.id)}" title="Pin">${c.pinned ? "📌" : "📍"}</button>
                      <button type="button" class="icon-btn danger" data-cs-del="${esc(c.id)}" title="Delete">✕</button>
                    </div>
                  </div>
                  <h3 class="resource-title">${esc(c.title)}</h3>
                  <p class="resource-note">${esc(c.body)}</p>
                </article>`
              )
              .join("")
          : `<div class="empty-state" style="grid-column:1/-1;">No matching cheat-sheet cards. Add your own formula or GK card above.</div>`;
      }

      // Vocab builder
      const vEl = document.getElementById("vocabList");
      if (vEl) {
        const vocab = this.getVocab();
        vEl.innerHTML = vocab.length
          ? [...vocab]
              .reverse()
              .slice(0, 15)
              .map(
                (v) => `
                <div class="srs-queue-item">
                  <div style="min-width:0;flex:1;">
                    <div><strong>${esc(v.word)}</strong> <span class="badge badge-cyan">${esc(v.type)}</span></div>
                    <div class="field-hint">${esc(v.meaning)}${v.root ? ` • Root: ${esc(v.root)}` : ""}</div>
                  </div>
                  <div class="task-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-voc-srs="${esc(v.id)}">+ SRS</button>
                    <button type="button" class="icon-btn danger" data-voc-del="${esc(v.id)}" title="Delete">✕</button>
                  </div>
                </div>`
              )
              .join("")
          : `<div class="empty-state">Add synonyms, antonyms, idioms, or one-word substitutions above.</div>`;
      }
    },

    init() {
      this.render();

      document.getElementById("vaultSearchInput")?.addEventListener("input", utils.debounce(() => this.render(), 140));

      document.getElementById("vaultAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const card = {
          id: utils.uid("cs"),
          category: document.getElementById("vaultCatSelect").value,
          title: document.getElementById("vaultTitleInput").value.trim(),
          body: document.getElementById("vaultBodyInput").value.trim(),
          pinned: false,
        };
        if (!card.title || !card.body) return;
        const list = this.getSheets();
        list.unshift(card);
        storage.setJSON(STORAGE_KEYS.cheatSheets, list);
        e.target.reset();
        this.render();
        JobPrep.components.showToast("Cheat-sheet card saved!", "success");
      });

      document.getElementById("vaultSheetsGrid")?.addEventListener("click", (e) => {
        const pin = e.target.closest("[data-cs-pin]");
        if (pin) {
          const list = this.getSheets();
          const item = list.find((c) => c.id === pin.dataset.csPin);
          if (item) item.pinned = !item.pinned;
          storage.setJSON(STORAGE_KEYS.cheatSheets, list);
          this.render();
          return;
        }
        const del = e.target.closest("[data-cs-del]");
        if (del) {
          storage.setJSON(STORAGE_KEYS.cheatSheets, this.getSheets().filter((c) => c.id !== del.dataset.csDel));
          this.render();
        }
      });

      document.getElementById("vocabAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const item = {
          id: utils.uid("voc"),
          word: document.getElementById("vocabWordInput").value.trim(),
          type: document.getElementById("vocabTypeSelect").value,
          meaning: document.getElementById("vocabMeaningInput").value.trim(),
          root: document.getElementById("vocabRootInput").value.trim(),
        };
        if (!item.word || !item.meaning) return;
        const list = this.getVocab();
        list.push(item);
        storage.setJSON(STORAGE_KEYS.vocab, list);
        e.target.reset();
        this.render();
        JobPrep.components.showToast(`Added "${item.word}" to Vocab Builder!`, "success");
      });

      document.getElementById("vocabList")?.addEventListener("click", (e) => {
        const srsBtn = e.target.closest("[data-voc-srs]");
        if (srsBtn) {
          const v = this.getVocab().find((x) => x.id === srsBtn.dataset.vocSrs);
          if (v && JobPrep.modules.revision) {
            const res = JobPrep.modules.revision.addCard({
              front: `[${v.type}] ${v.word}`,
              back: `${v.meaning}${v.root ? ` (Root: ${v.root})` : ""}`,
              subject: "English",
              difficulty: "Medium",
            });
            if (res.ok) JobPrep.components.showToast("Sent word to 1–3–7–21 SRS queue!", "success");
          }
          return;
        }
        const del = e.target.closest("[data-voc-del]");
        if (del) {
          storage.setJSON(STORAGE_KEYS.vocab, this.getVocab().filter((x) => x.id !== del.dataset.vocDel));
          this.render();
        }
      });

      document.getElementById("vaultExportBtn")?.addEventListener("click", () => {
        const payload = {
          exportedAt: new Date().toISOString(),
          cheatSheets: this.getSheets(),
          vocab: this.getVocab(),
          mnemonics: storage.getJSON(STORAGE_KEYS.mnemonics, []) || [],
        };
        utils.downloadFile("job-prep-knowledge-vault.json", JSON.stringify(payload, null, 2), "application/json");
        JobPrep.components.showToast("Knowledge Vault exported as JSON.", "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studyVault = studyVault;
})();
