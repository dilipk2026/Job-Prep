/**
 * js/modules/revision.js — Verified 1–3–7–21 SRS with Dedup, Reschedule & History
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const DEFAULT_STAGES = [1, 3, 7, 21];

  function parseStages(raw) {
    if (Array.isArray(raw)) {
      const clean = raw.map((n) => Math.max(1, Math.min(180, Math.round(Number(n) || 0)))).filter((n) => n > 0);
      return clean.length >= 2 ? [...new Set(clean)].sort((a, b) => a - b).slice(0, 6) : DEFAULT_STAGES;
    }
    if (typeof raw === "string") {
      return parseStages(raw.split(/[\s,–-]+/));
    }
    return DEFAULT_STAGES;
  }

  const revision = {
    SRS_STAGES: DEFAULT_STAGES,

    getStages() {
      const cfg = storage.getJSON(STORAGE_KEYS.srsConfig, null);
      return cfg && Array.isArray(cfg.intervals) ? parseStages(cfg.intervals) : DEFAULT_STAGES;
    },

    setStages(input) {
      const intervals = parseStages(input);
      storage.setJSON(STORAGE_KEYS.srsConfig, { intervals, updatedAt: new Date().toISOString() });
      this.SRS_STAGES = intervals;
      JobPrep.emit("data:changed");
      return intervals;
    },

    getCards() {
      const c = storage.getJSON(STORAGE_KEYS.srs, []);
      return Array.isArray(c) ? c : [];
    },

    getHistory() {
      const h = storage.getJSON(STORAGE_KEYS.srsHistory, []);
      return Array.isArray(h) ? h : [];
    },

    recordHistory(card, outcome) {
      const hist = this.getHistory();
      hist.unshift({
        id: utils.uid("rvh"),
        cardFront: card.front.slice(0, 80),
        subject: card.subject || "General",
        outcome,
        date: dateU.formatDateISO(new Date()),
        time: dateU.formatShortTime(new Date()),
      });
      storage.setJSON(STORAGE_KEYS.srsHistory, hist.slice(0, 50));
    },

    saveCards(cards) {
      storage.setJSON(STORAGE_KEYS.srs, cards);
      JobPrep.sync?.syncAppState({ silent: true });
      JobPrep.emit("data:changed");
    },

    addCard({ front, back, subject = "Quant", difficulty = "Medium" }) {
      const cleanFront = String(front || "").trim();
      const cleanBack = String(back || "").trim();
      if (!cleanFront || !cleanBack) return { ok: false, reason: "empty" };

      const cards = this.getCards();
      const dup = cards.some((c) => c && String(c.front).trim().toLowerCase() === cleanFront.toLowerCase());
      if (dup) {
        JobPrep.components.showToast("Duplicate card prevented — this trigger already exists!", "warn");
        return { ok: false, reason: "duplicate" };
      }

      const card = {
        id: utils.uid("srs"),
        front: cleanFront,
        back: cleanBack,
        subject,
        difficulty,
        stageIndex: 0,
        dueDate: dateU.addDaysToISO(dateU.formatDateISO(new Date()), 0), // Due immediately for Day 1 review
        mastered: false,
      };
      cards.push(card);
      this.saveCards(cards);
      return { ok: true, card };
    },

    updateCard(id, patch) {
      const cards = this.getCards();
      const target = cards.find((c) => c.id === id);
      if (!target) return false;
      Object.assign(target, patch);
      this.saveCards(cards);
      return true;
    },

    deleteCard(id) {
      this.saveCards(this.getCards().filter((c) => c.id !== id));
    },

    getDueCards() {
      const todayISO = dateU.formatDateISO(new Date());
      return this.getCards().filter((c) => c && !c.mastered && (!c.dueDate || c.dueDate <= todayISO));
    },

    getDueCount() {
      return this.getDueCards().length;
    },

    rescheduleMissed() {
      const todayISO = dateU.formatDateISO(new Date());
      const cards = this.getCards();
      let moved = 0;
      cards.forEach((c) => {
        if (c && !c.mastered && c.dueDate && c.dueDate < todayISO) {
          c.dueDate = todayISO;
          moved += 1;
        }
      });
      if (moved === 0) {
        JobPrep.components.showToast("No missed revisions to reschedule!", "info");
        return;
      }
      this.saveCards(cards);
      JobPrep.components.showToast(`Rescheduled ${moved} missed card(s) to today.`, "success");
    },

    gradeCard(id, good) {
      const stages = this.getStages();
      const cards = this.getCards();
      const card = cards.find((c) => c.id === id);
      if (!card) return;
      const todayISO = dateU.formatDateISO(new Date());
      if (!good) {
        card.stageIndex = 0;
        card.dueDate = dateU.addDaysToISO(todayISO, stages[0]); // Reset to first interval
        card.mastered = false;
        this.recordHistory(card, `Reset → Day ${stages[0]}`);
        JobPrep.components.showToast(`Reset to Day ${stages[0]} interval.`, "warn");
      } else {
        const nextIdx = (Number(card.stageIndex) || 0) + 1;
        if (nextIdx >= stages.length) {
          card.mastered = true;
          this.recordHistory(card, `Mastered (${stages.join("–")}d complete)`);
          JobPrep.components.launchConfetti();
          JobPrep.components.showToast(`Card mastered! Completed ${stages.join("–")} day cycle.`, "success");
        } else {
          card.stageIndex = nextIdx;
          card.dueDate = dateU.addDaysToISO(todayISO, stages[nextIdx]);
          this.recordHistory(card, `Advanced → Day ${stages[nextIdx]}`);
          JobPrep.components.showToast(`Next review in ${SRS_STAGES[nextIdx]} days (${card.dueDate})`, "success");
        }
      }
      this.saveCards(cards);
    },

    render() {
      const cards = this.getCards();
      const due = this.getDueCards();
      const todayISO = dateU.formatDateISO(new Date());

      SRS_STAGES.forEach((days, idx) => {
        const el = document.getElementById(`srsStageCount${idx}`);
        if (el) el.textContent = String(cards.filter((c) => c && !c.mastered && (Number(c.stageIndex) || 0) === idx).length);
      });

      const dueBadge = document.getElementById("srsDueCountBadge");
      if (dueBadge) dueBadge.textContent = `${due.length} due today`;

      const listEl = document.getElementById("srsQueueList");
      if (listEl) {
        const active = [...cards]
          .filter((c) => c && !c.mastered)
          .sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || "")));
        if (active.length === 0) {
          listEl.innerHTML = `<div class="empty-state">All caught up! Add a mistake or formula card above.</div>`;
        } else {
          listEl.innerHTML = active
            .map((c) => {
              const stageDays = SRS_STAGES[c.stageIndex || 0] || 1;
              const isOverdue = c.dueDate && c.dueDate < todayISO;
              const isDueToday = !c.dueDate || c.dueDate === todayISO;
              const statusCls = isOverdue ? "badge-rose" : (isDueToday ? "badge-amber" : "badge-cyan");
              const statusTxt = isOverdue ? `Missed • ${c.dueDate}` : (isDueToday ? "Due Today" : `Due ${c.dueDate}`);
              return `
                <div class="srs-queue-item">
                  <div style="min-width:0;flex:1;">
                    <div style="font-weight:600;font-size:0.89rem;">${esc(c.front)}</div>
                    <div class="task-meta" style="margin-top:4px;">
                      <span class="badge badge-purple">${esc(c.subject || "General")}</span>
                      <span class="badge ${statusCls}">Day ${stageDays} • ${esc(statusTxt)}</span>
                    </div>
                  </div>
                  <div class="task-actions">
                    <button type="button" class="btn btn-emerald btn-sm" data-srs-good="${esc(c.id)}">Got It</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-srs-again="${esc(c.id)}">Reset</button>
                    <button type="button" class="icon-btn danger" data-srs-del="${esc(c.id)}" title="Delete">✕</button>
                  </div>
                </div>`;
            })
            .join("");
        }
      }

      const masteredEl = document.getElementById("srsMasteredList");
      if (masteredEl) {
        const mastered = cards.filter((c) => c && c.mastered);
        masteredEl.innerHTML = mastered.length === 0
          ? `<div class="empty-state">Cards completing all 1–3–7–21 reviews appear here.</div>`
          : mastered
              .map(
                (c) => `
                <div class="srs-queue-item">
                  <div>
                    <strong>${esc(c.front)}</strong>
                    <div class="field-hint">${esc(c.subject || "General")} • Mastered</div>
                  </div>
                  <span class="badge badge-emerald">✓ Mastered</span>
                </div>`
              )
              .join("");
      }

      const histEl = document.getElementById("srsHistoryList");
      if (histEl) {
        const hist = this.getHistory();
        histEl.innerHTML = hist.length === 0
          ? `<div class="empty-state">Complete a review to record revision history.</div>`
          : hist
              .slice(0, 12)
              .map(
                (h) => `
                <div class="sync-log-item">
                  <span><strong>${esc(h.cardFront)}</strong> <span class="text-muted">(${esc(h.subject)})</span></span>
                  <span class="badge badge-purple">${esc(h.outcome)}</span>
                </div>`
              )
              .join("");
      }
    },

    init() {
      this.render();

      document.getElementById("srsRescheduleBtn")?.addEventListener("click", () => this.rescheduleMissed());

      document.getElementById("srsAddForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const res = this.addCard({
          front: document.getElementById("srsFrontInput").value,
          back: document.getElementById("srsBackInput").value,
          subject: document.getElementById("srsSubjectSelect").value,
          difficulty: document.getElementById("srsDifficultySelect")?.value || "Medium",
        });
        if (res.ok) {
          e.target.reset();
          JobPrep.components.showToast("Added to 1–3–7–21 revision hub!", "success");
        }
      });

      document.getElementById("srsQueueList")?.addEventListener("click", (e) => {
        const good = e.target.closest("[data-srs-good]");
        if (good) { this.gradeCard(good.dataset.srsGood, true); return; }
        const again = e.target.closest("[data-srs-again]");
        if (again) { this.gradeCard(again.dataset.srsAgain, false); return; }
        const del = e.target.closest("[data-srs-del]");
        if (del) {
          this.deleteCard(del.dataset.srsDel);
          JobPrep.components.showToast("Card removed.", "info");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.revision = revision;
})();
