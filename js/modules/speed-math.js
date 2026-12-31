/**
 * js/modules/speed-math.js — Rapid Speed Math & Mental Calculation Trainer
 * Drills: Tables (up to 30), Squares/Cubes, % <-> Fraction, Mixed Arithmetic.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;

  const FRAC_PAIRS = [
    ["1/2", 50], ["1/3", 33.33], ["1/4", 25], ["1/5", 20], ["1/6", 16.67],
    ["1/7", 14.28], ["1/8", 12.5], ["1/9", 11.11], ["1/11", 9.09], ["1/12", 8.33],
    ["2/3", 66.67], ["3/4", 75], ["3/8", 37.5], ["5/8", 62.5], ["7/8", 87.5],
  ];

  let session = {
    active: false,
    mode: "mixed",
    endAt: 0,
    timerId: null,
    correct: 0,
    attempted: 0,
    currentAnswer: null,
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makeQuestion(mode) {
    if (mode === "reasoning") {
      if (Math.random() < 0.6) {
        const start = randInt(2, 18);
        const step = randInt(2, 9);
        const seq = [start, start + step, start + step * 2, start + step * 3];
        return { q: `Series: ${seq.join(", ")}, ?`, a: start + step * 4, tol: 0, text: false };
      }
      const idx = randInt(1, 20);
      const letter = String.fromCharCode(64 + idx);
      return { q: `Alphabet position of "${letter}" (A=1)?`, a: idx, tol: 0, text: false };
    }
    if (mode === "vocab") {
      const vocab = storage.getJSON(STORAGE_KEYS.vocab, []) || [];
      if (vocab.length > 0) {
        const v = vocab[randInt(0, vocab.length - 1)];
        return { q: `Meaning of "${v.word}"?`, a: String(v.meaning || "").trim(), tol: 0, text: true };
      }
      return { q: `Add words in Knowledge Vault → Vocab Builder to drill your own list! (Type "ok")`, a: "ok", tol: 0, text: true };
    }
    const pick = mode === "mixed" ? ["table", "square", "arith", "frac"][randInt(0, 3)] : mode;
    if (pick === "table") {
      const a = randInt(12, 29);
      const b = randInt(3, 9);
      return { q: `${a} × ${b} = ?`, a: a * b, tol: 0, text: false };
    }
    if (pick === "square") {
      if (Math.random() < 0.72) {
        const n = randInt(11, 35);
        return { q: `${n}² = ?`, a: n * n, tol: 0, text: false };
      }
      const n = randInt(6, 15);
      return { q: `${n}³ = ?`, a: n * n * n, tol: 0, text: false };
    }
    if (pick === "frac") {
      const [label, pct] = FRAC_PAIRS[randInt(0, FRAC_PAIRS.length - 1)];
      return { q: `${label} in % (approx)?`, a: pct, tol: 0.6, text: false };
    }
    const a = randInt(120, 899);
    const b = randInt(45, 399);
    if (Math.random() < 0.5) return { q: `${a} + ${b} = ?`, a: a + b, tol: 0, text: false };
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return { q: `${hi} − ${lo} = ?`, a: hi - lo, tol: 0, text: false };
  }

  const speedMath = {
    getStats() {
      return storage.getJSON(STORAGE_KEYS.speedMath, { bestScore: 0, sessions: 0, totalCorrect: 0, totalAttempted: 0 });
    },

    renderStats() {
      const st = this.getStats();
      const modeBests = storage.getJSON(STORAGE_KEYS.speedBest, {}) || {};
      const curMode = document.getElementById("smModeSelect")?.value || "mixed";
      const modeBest = modeBests[curMode] || 0;
      const el = document.getElementById("smBestBadge");
      const acc = st.totalAttempted ? Math.round((st.totalCorrect / st.totalAttempted) * 100) : 0;
      if (el) el.textContent = `Best: ${st.bestScore} • ${curMode}: ${modeBest} • ${acc}% acc`;
    },

    nextQ() {
      const q = makeQuestion(session.mode);
      session.currentAnswer = q;
      const qEl = document.getElementById("smQuestionText");
      const inEl = document.getElementById("smAnswerInput");
      if (qEl) qEl.textContent = q.q;
      if (inEl) { inEl.value = ""; inEl.focus(); }
    },

    start() {
      if (session.timerId) window.clearInterval(session.timerId);
      const secs = Math.max(30, Math.min(300, Number(document.getElementById("smDurationSelect")?.value || 60)));
      session.mode = document.getElementById("smModeSelect")?.value || "mixed";
      session.active = true;
      session.correct = 0;
      session.attempted = 0;
      session.endAt = Date.now() + secs * 1000;

      document.getElementById("smPlayArea")?.classList.remove("hidden");
      document.getElementById("smScoreLive").textContent = "0 / 0";
      document.getElementById("smFeedback").textContent = "";
      this.nextQ();

      const tick = () => {
        const rem = Math.max(0, Math.ceil((session.endAt - Date.now()) / 1000));
        const tEl = document.getElementById("smTimerLive");
        if (tEl) tEl.textContent = `${rem}s`;
        if (rem <= 0) this.finish();
      };
      tick();
      session.timerId = window.setInterval(tick, 250);
    },

    submit() {
      if (!session.active || !session.currentAnswer) return;
      const raw = (document.getElementById("smAnswerInput")?.value || "").trim();
      if (raw === "") return;
      session.attempted += 1;
      const ok = session.currentAnswer.text
        ? raw.toLowerCase() === String(session.currentAnswer.a).toLowerCase() || String(session.currentAnswer.a).toLowerCase().includes(raw.toLowerCase())
        : Math.abs(Number(raw) - session.currentAnswer.a) <= (session.currentAnswer.tol || 0);
      const fb = document.getElementById("smFeedback");
      if (ok) {
        session.correct += 1;
        if (fb) { fb.textContent = "✓ Correct!"; fb.style.color = "var(--emerald-text)"; }
      } else {
        if (fb) { fb.textContent = `✗ Answer: ${session.currentAnswer.a}`; fb.style.color = "var(--rose-text)"; }
      }
      document.getElementById("smScoreLive").textContent = `${session.correct} / ${session.attempted}`;
      this.nextQ();
    },

    finish() {
      session.active = false;
      if (session.timerId) {
        window.clearInterval(session.timerId);
        session.timerId = null;
      }
      const st = this.getStats();
      st.sessions += 1;
      st.totalCorrect += session.correct;
      st.totalAttempted += session.attempted;
      if (session.correct > st.bestScore) {
        st.bestScore = session.correct;
        JobPrep.components.launchConfetti();
      }
      const modeBests = storage.getJSON(STORAGE_KEYS.speedBest, {}) || {};
      if (session.correct > (modeBests[session.mode] || 0)) {
        modeBests[session.mode] = session.correct;
        storage.setJSON(STORAGE_KEYS.speedBest, modeBests);
      }
      storage.setJSON(STORAGE_KEYS.speedMath, st);
      this.renderStats();
      const acc = session.attempted ? Math.round((session.correct / session.attempted) * 100) : 0;
      document.getElementById("smQuestionText").textContent = `Done! ${session.correct} correct / ${session.attempted} (${acc}%)`;
      JobPrep.components.showToast(`Speed Math complete: ${session.correct} right (${acc}%)`, "success");
    },

    init() {
      this.renderStats();
      document.getElementById("smStartBtn")?.addEventListener("click", () => this.start());
      document.getElementById("smStopBtn")?.addEventListener("click", () => this.finish());
      document.getElementById("smModeSelect")?.addEventListener("change", () => this.renderStats());
      document.getElementById("smAnswerForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        this.submit();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.speedMath = speedMath;
})();
