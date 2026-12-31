/**
 * js/modules/cbt-quiz.js — CBT-Style Timed Mini-Quiz Runner with Negative Marking
 * Strictly pulls REAL user SRS flashcards & Current Affairs notes — zero fake questions.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const MARKING = {
    ssc: { label: "SSC (+2 / −0.5)", right: 2, wrong: -0.5 },
    bank: { label: "Banking (+1 / −0.25)", right: 1, wrong: -0.25 },
    none: { label: "No Negative (+1 / 0)", right: 1, wrong: 0 },
  };

  let quiz = {
    items: [],
    idx: 0,
    statuses: [], // "unvisited" | "correct" | "wrong" | "marked"
    scheme: "ssc",
    endAt: 0,
    timerId: null,
  };

  const cbtQuiz = {
    buildPool(source) {
      const pool = [];
      if (source === "srs" || source === "mixed") {
        (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((c) => {
          if (c && c.front && c.back) {
            pool.push({ q: c.front, a: c.back, tag: c.subject || "SRS" });
          }
        });
      }
      if (source === "ca" || source === "mixed") {
        (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).forEach((c) => {
          if (c && c.headline) {
            pool.push({ q: c.headline, a: c.keyFact || "Review your saved source link.", tag: c.category || "CA" });
          }
        });
      }
      return pool.sort(() => Math.random() - 0.5).slice(0, 10);
    },

    launch() {
      const source = document.getElementById("cbtSourceSelect")?.value || "mixed";
      quiz.scheme = document.getElementById("cbtMarkingSelect")?.value || "ssc";
      const pool = this.buildPool(source);
      if (pool.length === 0) {
        JobPrep.components.showToast("Add Flashcards/SRS items or Current Affairs notes first to launch a CBT quiz.", "warn");
        return;
      }
      quiz.items = pool;
      quiz.idx = 0;
      quiz.statuses = pool.map(() => "unvisited");
      quiz.endAt = Date.now() + pool.length * 45 * 1000;

      document.getElementById("cbtResultArea")?.classList.add("hidden");
      document.getElementById("cbtPlayArea")?.classList.remove("hidden");
      JobPrep.components.openModal("cbtQuizModal");
      this.renderStep();

      if (quiz.timerId) window.clearInterval(quiz.timerId);
      quiz.timerId = window.setInterval(() => {
        const rem = Math.max(0, Math.ceil((quiz.endAt - Date.now()) / 1000));
        const tEl = document.getElementById("cbtTimerBadge");
        if (tEl) tEl.textContent = utils.date.formatClock(rem);
        if (rem <= 0) this.finish();
      }, 400);
    },

    renderStep() {
      const item = quiz.items[quiz.idx];
      if (!item) return;
      document.getElementById("cbtQMeta").textContent = `Q${quiz.idx + 1} / ${quiz.items.length} • ${item.tag}`;
      document.getElementById("cbtQuestionText").textContent = item.q;
      const ans = document.getElementById("cbtAnswerBox");
      ans.textContent = item.a;
      ans.classList.add("hidden");

      const pal = document.getElementById("cbtPalette");
      if (pal) {
        pal.innerHTML = quiz.statuses
          .map((st, i) => {
            const cls = st === "correct" ? "badge-emerald" : (st === "wrong" ? "badge-rose" : (st === "marked" ? "badge-amber" : "badge-slate"));
            return `<button type="button" class="badge ${cls}" style="${i === quiz.idx ? "outline:2px solid var(--accent-cyan);" : ""}" data-cbt-jump="${i}">${i + 1}</button>`;
          })
          .join("");
      }
    },

    mark(status) {
      const item = quiz.items[quiz.idx];
      quiz.statuses[quiz.idx] = status;
      if (status === "wrong" && item && JobPrep.modules.wrongNotebook) {
        JobPrep.modules.wrongNotebook.record({
          exam: "CBT Mini-Quiz",
          subject: item.tag || "General",
          question: item.q,
          selectedAnswer: "Marked Wrong",
          correctAnswer: item.a,
          explanation: item.a,
          errorType: "Concept Gap",
        });
      }
      if (quiz.idx < quiz.items.length - 1) {
        quiz.idx += 1;
        this.renderStep();
      } else {
        this.finish();
      }
    },

    finish() {
      if (quiz.timerId) {
        window.clearInterval(quiz.timerId);
        quiz.timerId = null;
      }
      const m = MARKING[quiz.scheme] || MARKING.ssc;
      const right = quiz.statuses.filter((s) => s === "correct").length;
      const wrong = quiz.statuses.filter((s) => s === "wrong").length;
      const skipped = quiz.statuses.length - right - wrong;
      const score = Number((right * m.right + wrong * m.wrong).toFixed(2));
      const maxScore = quiz.statuses.length * m.right;
      const attempted = right + wrong;
      const acc = attempted ? Math.round((right / attempted) * 100) : 0;
      JobPrep.modules.practiceArena?.logAttempt({ mode: `CBT Quiz (${m.label})`, score, maxScore, accuracy: acc });

      document.getElementById("cbtPlayArea")?.classList.add("hidden");
      const res = document.getElementById("cbtResultArea");
      if (res) {
        res.classList.remove("hidden");
        res.innerHTML = `
          <h3 class="modal-title" style="margin-bottom:8px;">CBT Report (${esc(m.label)})</h3>
          <div class="grid-4" style="margin-bottom:14px;">
            <div class="glass-sub" style="padding:10px;"><div class="field-label">Score</div><strong>${score}/${maxScore}</strong></div>
            <div class="glass-sub" style="padding:10px;"><div class="field-label">Correct</div><strong style="color:var(--emerald-text);">${right}</strong></div>
            <div class="glass-sub" style="padding:10px;"><div class="field-label">Wrong</div><strong style="color:var(--rose-text);">${wrong}</strong></div>
            <div class="glass-sub" style="padding:10px;"><div class="field-label">Accuracy</div><strong>${acc}%</strong></div>
          </div>
          <p class="field-hint">Skipped / Marked: ${skipped}. Negative marking applied automatically.</p>`;
      }
      if (acc >= 75) JobPrep.components.launchConfetti();
    },

    init() {
      document.getElementById("launchCbtQuizBtn")?.addEventListener("click", () => this.launch());
      document.getElementById("cbtRevealBtn")?.addEventListener("click", () => {
        document.getElementById("cbtAnswerBox")?.classList.remove("hidden");
      });
      document.getElementById("cbtRightBtn")?.addEventListener("click", () => this.mark("correct"));
      document.getElementById("cbtWrongBtn")?.addEventListener("click", () => this.mark("wrong"));
      document.getElementById("cbtMarkBtn")?.addEventListener("click", () => this.mark("marked"));
      document.getElementById("cbtFinishBtn")?.addEventListener("click", () => this.finish());
      document.getElementById("cbtPalette")?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-cbt-jump]");
        if (!b) return;
        quiz.idx = Number(b.dataset.cbtJump);
        this.renderStep();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.cbtQuiz = cbtQuiz;
})();
