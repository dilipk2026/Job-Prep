(() => {
  "use strict";

  /* -------------------------------------------------------------------------- */
  /*  Focus Lab Module (v6)                                                     */
  /*   1. Zen Focus Full-Screen Glass Overlay (Shortcut: F)                     */
  /*   2. Pure Web Audio Ambient Soundscapes (Rain, Library Brown Noise, Drone) */
  /*   3. Gamified XP, Level & Rank System (auto-calculated from progress)      */
  /*   4. Daily Discipline Quotes Rotator                                       */
  /*   5. Micro-Confetti Celebration Burst on task completion / milestones      */
  /*   6. Cursor-Tracking Glass Spotlight Effect                                */
  /* -------------------------------------------------------------------------- */

  const QUOTES = [
    "Consistency beats intensity — win your 2-hour block today.",
    "One focused hour beats four distracted ones.",
    "Every mock mistake you fix today is +2 marks in the real exam.",
    "Don't wait for motivation. Start the timer for 5 minutes — momentum follows.",
    "SSC, Banking & Railways reward accuracy under pressure. Practice calm speed.",
    "Small daily gains compound into a selection letter.",
    "Close extra tabs. Pick one block. Finish it completely.",
    "Your future self will thank you for today's disciplined revision.",
  ];

  const RANKS = [
    { min: 0, name: "Aspirant" },
    { min: 150, name: "Contender" },
    { min: 400, name: "Scholar" },
    { min: 800, name: "Strategist" },
    { min: 1400, name: "Topper" },
    { min: 2200, name: "AIR Ranker" },
  ];

  const ZEN_CIRCUMFERENCE = 2 * Math.PI * 106;

  /* ---------------------- Web Audio Ambient Soundscapes --------------------- */
  const ambient = {
    ctx: null,
    masterGain: null,
    activeNode: null,
    activeMode: "off",
    volume: 0.4,

    ensureCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AC();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.volume * 0.35;
          this.masterGain.connect(this.ctx.destination);
        } catch {
          return null;
        }
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    stop() {
      if (this.activeNode) {
        try {
          if (typeof this.activeNode.stop === "function") this.activeNode.stop();
          if (Array.isArray(this.activeNode.oscs)) {
            this.activeNode.oscs.forEach((o) => { try { o.stop(); } catch {} });
          }
          if (this.activeNode.gain) this.activeNode.gain.disconnect();
        } catch {}
        this.activeNode = null;
      }
      this.activeMode = "off";
    },

    setVolume(pct) {
      this.volume = Math.max(0, Math.min(1, Number(pct) / 100));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.08);
      }
    },

    play(mode) {
      this.stop();
      if (mode === "off") return;
      const ctx = this.ensureCtx();
      if (!ctx || !this.masterGain) return;

      const gain = ctx.createGain();
      gain.gain.value = 1;
      gain.connect(this.masterGain);

      if (mode === "rain" || mode === "brown") {
        const len = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          if (mode === "brown") {
            data[i] = (lastOut + 0.02 * white) / 1.02;
            lastOut = data[i];
            data[i] *= 3.0;
          } else {
            data[i] = white * 0.55;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = mode === "rain" ? "bandpass" : "lowpass";
        filter.frequency.value = mode === "rain" ? 1100 : 320;
        filter.Q.value = mode === "rain" ? 0.55 : 0.7;

        src.connect(filter);
        filter.connect(gain);
        src.start();
        this.activeNode = { stop: () => src.stop(), gain };
      } else if (mode === "lofi") {
        // Soft warm major-7th harmonic drone
        const freqs = [130.81, 164.81, 196.0, 246.94];
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 460;
        filter.connect(gain);

        const oscs = freqs.map((f) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = f;
          g.gain.value = 0.09;
          osc.connect(g);
          g.connect(filter);
          osc.start();
          return osc;
        });
        this.activeNode = { oscs, gain };
      }

      this.activeMode = mode;
    },
  };

  /* --------------------------- Confetti Particle FX ------------------------- */
  function launchConfetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const colors = ["#6366f1", "#38bdf8", "#10b981", "#f59e0b", "#f43f5e"];

    const pieces = Array.from({ length: 42 }, () => ({
      x: w * (0.25 + Math.random() * 0.5),
      y: h * 0.28,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 9 - 3,
      size: Math.random() * 6 + 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    }));

    function frame() {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      pieces.forEach((p) => {
        if (p.life <= 0) return;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vr;
        p.life -= 0.016;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      if (alive) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    }
    requestAnimationFrame(frame);
  }

  function initFocusLab() {
    const el = {
      zenModeBtn: document.getElementById("zenModeBtn"),
      zenOverlay: document.getElementById("zenOverlay"),
      exitZenBtn: document.getElementById("exitZenBtn"),
      zenTaskTitle: document.getElementById("zenTaskTitle"),
      zenRingProgress: document.getElementById("zenRingProgress"),
      zenTimerDisplay: document.getElementById("zenTimerDisplay"),
      zenTimerState: document.getElementById("zenTimerState"),
      zenStartPauseBtn: document.getElementById("zenStartPauseBtn"),
      zenResetBtn: document.getElementById("zenResetBtn"),
      zenQuoteText: document.getElementById("zenQuoteText"),

      xpRankBadge: document.getElementById("xpRankBadge"),
      xpPointsText: document.getElementById("xpPointsText"),
      xpFillBar: document.getElementById("xpFillBar"),
      dailyQuoteText: document.getElementById("dailyQuoteText"),
      nextQuoteBtn: document.getElementById("nextQuoteBtn"),
      ambientVolRange: document.getElementById("ambientVolRange"),

      timerDisplay: document.getElementById("timerDisplay"),
      timerActiveSlot: document.getElementById("timerActiveSlot"),
      timerStateBadge: document.getElementById("timerStateBadge"),
      timerRingProgress: document.getElementById("timerRingProgress"),
      timerStartBtn: document.getElementById("timerStartBtn"),
      timerPauseBtn: document.getElementById("timerPauseBtn"),
      timerResetBtn: document.getElementById("timerResetBtn"),
    };

    if (!el.zenOverlay) return;

    /* -------------------- Quotes Rotator -------------------- */
    let quoteIdx = Math.floor(Date.now() / 86400000) % QUOTES.length;
    function showQuote() {
      const q = `"${QUOTES[quoteIdx]}"`;
      el.dailyQuoteText.textContent = q;
      el.zenQuoteText.textContent = q;
    }
    showQuote();
    el.nextQuoteBtn.addEventListener("click", () => {
      quoteIdx = (quoteIdx + 1) % QUOTES.length;
      showQuote();
    });

    /* -------------------- XP & Rank System -------------------- */
    function computeXP() {
      const bridge = window.ExamTrackerBridge;
      if (!bridge) return 0;
      const { storage } = bridge;

      let doneTasks = 0;
      storage.keysWithPrefix("examTracker_tasks_v1_").forEach((k) => {
        const list = storage.getJSON(k, []);
        if (Array.isArray(list)) doneTasks += list.filter((t) => t && t.completed).length;
      });

      let focusMins = 0;
      storage.keysWithPrefix("examTracker_focus_v2_").forEach((k) => {
        focusMins += Math.max(0, Number(storage.get(k, "0")) || 0);
      });

      const mocks = storage.getJSON("examTracker_mocks_v3", []);
      const ca = storage.getJSON("examTracker_currentAffairs_v4", []);
      return doneTasks * 20 + focusMins * 2 + (Array.isArray(mocks) ? mocks.length : 0) * 60 + (Array.isArray(ca) ? ca.length : 0) * 10;
    }

    function renderXP() {
      const xp = computeXP();
      let rank = RANKS[0];
      let nextMin = RANKS[1].min;
      for (let i = 0; i < RANKS.length; i++) {
        if (xp >= RANKS[i].min) {
          rank = RANKS[i];
          nextMin = RANKS[i + 1] ? RANKS[i + 1].min : xp + 500;
        }
      }
      const level = Math.floor(xp / 150) + 1;
      const span = Math.max(1, nextMin - rank.min);
      const pct = Math.min(100, Math.round(((xp - rank.min) / span) * 100));

      el.xpRankBadge.textContent = `Lvl ${level} • ${rank.name}`;
      el.xpPointsText.textContent = `${xp} XP`;
      el.xpFillBar.style.width = `${pct}%`;
    }
    renderXP();
    window.setInterval(renderXP, 2500);

    // Fire celebratory confetti when checking off a task!
    document.addEventListener("change", (e) => {
      if (e.target && e.target.classList && e.target.classList.contains("todo-checkbox") && e.target.checked) {
        launchConfetti();
        window.setTimeout(renderXP, 150);
      }
    });

    /* -------------------- Ambient Sound Mixer -------------------- */
    function setAmbientUI(mode) {
      document.querySelectorAll(".ambient-chip[data-ambient]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.ambient === mode);
      });
    }

    document.querySelectorAll(".ambient-chip[data-ambient]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.ambient || "off";
        ambient.play(mode);
        setAmbientUI(mode);
      });
    });

    if (el.ambientVolRange) {
      el.ambientVolRange.addEventListener("input", (e) => ambient.setVolume(e.target.value));
    }

    /* -------------------- Zen Focus Full-Screen Mode -------------------- */
    el.zenRingProgress.style.strokeDasharray = `${ZEN_CIRCUMFERENCE}`;
    el.zenRingProgress.style.strokeDashoffset = "0";

    function syncZenDisplay() {
      if (el.zenOverlay.classList.contains("hidden")) return;
      el.zenTaskTitle.textContent = el.timerActiveSlot.textContent || "Study Block";
      el.zenTimerDisplay.textContent = el.timerDisplay.textContent || "00:00";
      const badgeTxt = el.timerStateBadge.textContent || "Ready";
      el.zenTimerState.textContent = badgeTxt;
      el.zenStartPauseBtn.textContent = badgeTxt === "Running" ? "Pause" : (badgeTxt === "Paused" ? "Resume" : "Start");

      const mainDash = parseFloat(el.timerRingProgress.style.strokeDashoffset) || 0;
      const mainTotal = parseFloat(el.timerRingProgress.style.strokeDasharray) || 1;
      const frac = Math.max(0, Math.min(1, mainDash / mainTotal));
      el.zenRingProgress.style.strokeDashoffset = `${ZEN_CIRCUMFERENCE * frac}`;
    }

    function openZen() {
      el.zenOverlay.classList.remove("hidden");
      syncZenDisplay();
    }

    function closeZen() {
      el.zenOverlay.classList.add("hidden");
    }

    el.zenModeBtn.addEventListener("click", openZen);
    el.exitZenBtn.addEventListener("click", closeZen);
    el.zenOverlay.addEventListener("click", (e) => {
      if (e.target === el.zenOverlay) closeZen();
    });

    el.zenStartPauseBtn.addEventListener("click", () => {
      if (el.timerStateBadge.textContent === "Running") el.timerPauseBtn.click();
      else el.timerStartBtn.click();
      syncZenDisplay();
    });

    el.zenResetBtn.addEventListener("click", () => {
      el.timerResetBtn.click();
      syncZenDisplay();
    });

    window.setInterval(syncZenDisplay, 250);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.zenOverlay.classList.contains("hidden")) {
        closeZen();
        return;
      }
      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || "";
        if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;
        if (el.zenOverlay.classList.contains("hidden")) openZen();
        else closeZen();
      }
    });

    /* -------------------- Interactive Glass Spotlight -------------------- */
    document.addEventListener("pointermove", (e) => {
      const target = e.target && e.target.closest ? e.target.closest(".card, .stat-card") : null;
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty("--gx", `${e.clientX - r.left}px`);
      target.style.setProperty("--gy", `${e.clientY - r.top}px`);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFocusLab);
  } else {
    initFocusLab();
  }
})();
