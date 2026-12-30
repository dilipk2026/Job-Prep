/**
 * js/modules/study-extras.js — Stage 8 Productivity & Exam-Prep Extras
 *  1. Interactive Mnemonics Board (GK/Dates/Amendments/Rivers + tag filter)
 *  2. 4-4-4 Breathing Reset & 20-20-20 Eye-Strain Guard
 *  3. Full-Screen Exam Clock & Scratchpad Mode (for offline PDF mocks)
 *  4. Tomorrow's Top 3 Priorities (auto-pins into Study Tasks)
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  let breathTimer = null;
  let breathStep = 0;
  let simTimer = null;
  let simEndAt = 0;
  let mnemTag = "all";

  const BREATH_PHASES = [
    { label: "Inhale smoothly...", sec: 4 },
    { label: "Hold gently...", sec: 4 },
    { label: "Exhale slowly...", sec: 4 },
  ];

  const studyExtras = {
    /* -------------------- 1. Mnemonics Board -------------------- */
    getMnemonics() {
      const m = storage.getJSON(STORAGE_KEYS.mnemonics, []);
      return Array.isArray(m) ? m : [];
    },

    renderMnemonics() {
      const el = document.getElementById("mnemonicsGrid");
      if (!el) return;
      const list = this.getMnemonics().filter((m) => mnemTag === "all" || m.tag === mnemTag);
      el.innerHTML = list.length
        ? [...list]
            .reverse()
            .map(
              (m) => `
              <article class="resource-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="badge badge-amber">${esc(m.tag)}</span>
                  <button type="button" class="icon-btn danger" data-mnem-del="${esc(m.id)}" title="Delete">✕</button>
                </div>
                <h3 class="resource-title">${esc(m.topic)}</h3>
                <p class="resource-note">${esc(m.cue)}</p>
              </article>`
            )
            .join("")
        : `<div class="empty-state" style="grid-column:1/-1;">Add tricky dates, articles, parks, or formulas as memorable cues above.</div>`;
    },

    /* -------------------- 2. Breathing Reset (4-4-4) -------------------- */
    toggleBreath() {
      const btn = document.getElementById("breathToggleBtn");
      const status = document.getElementById("breathStatusText");
      if (breathTimer) {
        window.clearInterval(breathTimer);
        breathTimer = null;
        if (btn) btn.textContent = "Start 4-4-4 Reset";
        if (status) status.textContent = "20-20-20 Tip: Look 20 ft away for 20s every 20m.";
        return;
      }
      breathStep = 0;
      const step = () => {
        const p = BREATH_PHASES[breathStep % BREATH_PHASES.length];
        if (status) status.textContent = `${p.label} (${p.sec}s)`;
        breathStep += 1;
      };
      step();
      breathTimer = window.setInterval(step, 4000);
      if (btn) btn.textContent = "Stop Breathing";
    },

    /* -------------------- 3. Full-Screen Exam Clock & Scratchpad -------------------- */
    openExamSim() {
      const mins = Math.max(5, Math.min(240, Number(document.getElementById("examSimMinutes")?.value || 60)));
      simEndAt = Date.now() + mins * 60 * 1000;
      document.getElementById("examSimOverlay")?.classList.remove("hidden");
      const tick = () => {
        const rem = Math.max(0, Math.ceil((simEndAt - Date.now()) / 1000));
        const tEl = document.getElementById("examSimClock");
        if (tEl) tEl.textContent = dateU.formatClock(rem);
        if (rem <= 0) {
          this.closeExamSim();
          JobPrep.notifications?.triggerAlert({ title: "Paper Mock Time Up!", message: "Stop writing and begin error analysis." });
        }
      };
      tick();
      if (simTimer) window.clearInterval(simTimer);
      simTimer = window.setInterval(tick, 500);
    },

    closeExamSim() {
      if (simTimer) {
        window.clearInterval(simTimer);
        simTimer = null;
      }
      document.getElementById("examSimOverlay")?.classList.add("hidden");
    },

    /* -------------------- 4. Tomorrow's Top 3 Priorities -------------------- */
    getTop3Map() {
      return storage.getJSON(STORAGE_KEYS.top3, {}) || {};
    },

    renderTop3() {
      const todayISO = dateU.formatDateISO(new Date());
      const tomorrowISO = dateU.addDaysToISO(todayISO, 1);
      const map = this.getTop3Map();

      const pinnedEl = document.getElementById("todayTop3Banner");
      const todayItems = Array.isArray(map[todayISO]) ? map[todayISO].filter(Boolean) : [];
      if (pinnedEl) {
        pinnedEl.classList.toggle("hidden", todayItems.length === 0);
        const listEl = document.getElementById("todayTop3List");
        if (listEl) {
          listEl.innerHTML = todayItems.map((x) => `<span class="badge badge-cyan">★ ${esc(x)}</span>`).join("");
        }
      }

      const tmw = Array.isArray(map[tomorrowISO]) ? map[tomorrowISO] : ["", "", ""];
      ["top3In1", "top3In2", "top3In3"].forEach((id, i) => {
        const input = document.getElementById(id);
        if (input && document.activeElement !== input) input.value = tmw[i] || "";
      });
    },

    render() {
      this.renderMnemonics();
      this.renderTop3();
    },

    init() {
      this.render();

      document.getElementById("mnemTagFilter")?.addEventListener("change", (e) => {
        mnemTag = e.target.value;
        this.renderMnemonics();
      });

      document.getElementById("mnemonicForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const item = {
          id: utils.uid("mnem"),
          tag: document.getElementById("mnemTagSelect").value,
          topic: document.getElementById("mnemTopicInput").value.trim(),
          cue: document.getElementById("mnemCueInput").value.trim(),
        };
        if (!item.topic || !item.cue) return;
        const list = this.getMnemonics();
        list.push(item);
        storage.setJSON(STORAGE_KEYS.mnemonics, list);
        e.target.reset();
        this.renderMnemonics();
        JobPrep.components.showToast("Mnemonic saved!", "success");
      });

      document.getElementById("mnemonicsGrid")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-mnem-del]");
        if (!del) return;
        storage.setJSON(STORAGE_KEYS.mnemonics, this.getMnemonics().filter((m) => m.id !== del.dataset.mnemDel));
        this.renderMnemonics();
      });

      document.getElementById("breathToggleBtn")?.addEventListener("click", () => this.toggleBreath());
      document.getElementById("openExamSimBtn")?.addEventListener("click", () => this.openExamSim());
      document.getElementById("closeExamSimBtn")?.addEventListener("click", () => this.closeExamSim());

      document.getElementById("top3Form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const tomorrowISO = dateU.addDaysToISO(dateU.formatDateISO(new Date()), 1);
        const vals = ["top3In1", "top3In2", "top3In3"]
          .map((id) => (document.getElementById(id)?.value || "").trim())
          .filter(Boolean);
        const map = this.getTop3Map();
        map[tomorrowISO] = vals;
        storage.setJSON(STORAGE_KEYS.top3, map);
        this.renderTop3();
        JobPrep.components.showToast(`Saved ${vals.length} priority goal(s) for tomorrow!`, "success");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.studyExtras = studyExtras;
})();
