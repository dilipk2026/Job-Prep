/**
 * js/modules/focus-timer.js — Timestamp-Accurate Pomodoro Timer (Background-Tab Safe)
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const dateU = utils.date;
  const esc = utils.escapeHtml;

  const DEFAULT_TITLE = "Job Prep — Exam Preparation Workspace";
  const RING_CIRC = 2 * Math.PI * 112;
  const MODES = {
    focus: { label: "Focus Session", minutes: 25 },
    deep: { label: "Deep Work", minutes: 45 },
    short: { label: "Short Break", minutes: 5 },
    long: { label: "Long Break", minutes: 15 },
  };

  let state = {
    mode: "focus",
    taskLabel: "Focus Session",
    totalSec: 25 * 60,
    remainingSec: 25 * 60,
    endAt: null, // Epoch ms when running — accurate across throttled background tabs
    running: false,
    intervalId: null,
  };

  const ambient = {
    ctx: null,
    node: null,
    mode: "off",
    volume: 0.4,
    ensure() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    stop() {
      if (this.node) {
        try {
          if (this.node.src) this.node.src.stop();
          if (this.node.oscs) this.node.oscs.forEach((o) => { try { o.stop(); } catch {} });
          if (this.node.gain) this.node.gain.disconnect();
        } catch {}
        this.node = null;
      }
      this.mode = "off";
    },
    play(mode) {
      this.stop();
      if (mode === "off") return;
      const ctx = this.ensure();
      if (!ctx) return;
      const gain = ctx.createGain();
      gain.gain.value = this.volume * 0.35;
      gain.connect(ctx.destination);

      if (mode === "rain" || mode === "brown") {
        const len = ctx.sampleRate * 3;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i += 1) {
          const w = Math.random() * 2 - 1;
          if (mode === "brown") {
            data[i] = ((last + 0.02 * w) / 1.02) * 3.0;
            last = data[i] / 3.0;
          } else {
            data[i] = w * 0.55;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = mode === "rain" ? "bandpass" : "lowpass";
        filter.frequency.value = mode === "rain" ? 1100 : 320;
        src.connect(filter);
        filter.connect(gain);
        src.start();
        this.node = { src, gain };
      } else if (mode === "lofi") {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 460;
        filter.connect(gain);
        const oscs = [130.81, 164.81, 196.0, 246.94].map((f) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "sine";
          o.frequency.value = f;
          g.gain.value = 0.09;
          o.connect(g);
          g.connect(filter);
          o.start();
          return o;
        });
        this.node = { oscs, gain };
      }
      this.mode = mode;
    },
  };

  function persistState() {
    storage.setJSON(STORAGE_KEYS.focusState, {
      mode: state.mode,
      taskLabel: state.taskLabel,
      totalSec: state.totalSec,
      remainingSec: state.remainingSec,
      endAt: state.endAt,
      running: state.running,
    });
  }

  function hydrateState() {
    const saved = storage.getJSON(STORAGE_KEYS.focusState, null);
    if (!saved || typeof saved !== "object") return;
    state.mode = saved.mode || "focus";
    state.taskLabel = saved.taskLabel || "Focus Session";
    state.totalSec = Math.max(60, Number(saved.totalSec) || 1500);
    if (saved.running && saved.endAt) {
      const rem = Math.ceil((Number(saved.endAt) - Date.now()) / 1000);
      if (rem > 0) {
        state.remainingSec = rem;
        state.endAt = Number(saved.endAt);
        state.running = false; // start() will flip back to true and launch tick
        focusTimer.start();
        return;
      }
      state.remainingSec = state.totalSec;
      state.endAt = null;
      state.running = false;
    } else {
      state.remainingSec = Math.max(0, Number(saved.remainingSec) || state.totalSec);
    }
  }

  const focusTimer = {
    getTodayFocusMinutes() {
      const key = `${STORAGE_KEYS.focusPrefix}${dateU.formatDateISO(new Date())}`;
      return Math.max(0, Number(storage.get(key, "0")) || 0);
    },

    syncFromClock() {
      if (!state.running || !state.endAt) return;
      const rem = Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
      state.remainingSec = rem;
      if (rem <= 0) {
        this.complete();
      } else {
        this.render();
      }
    },

    logCompletedSession(minutes, label) {
      const todayISO = dateU.formatDateISO(new Date());
      const key = `${STORAGE_KEYS.focusPrefix}${todayISO}`;
      storage.set(key, String(this.getTodayFocusMinutes() + minutes));

      const hist = storage.getJSON(STORAGE_KEYS.focusHistory, []);
      hist.unshift({
        id: utils.uid("foc"),
        date: todayISO,
        time: dateU.formatShortTime(new Date()),
        label,
        minutes,
        mode: state.mode,
      });
      storage.setJSON(STORAGE_KEYS.focusHistory, hist.slice(0, 40));
      JobPrep.sync?.scheduleAutoSync(todayISO, dateU.getDayName(new Date()));
      JobPrep.emit("data:changed");
      this.renderHistory();
    },

    render() {
      const clock = dateU.formatClock(state.remainingSec);
      const frac = state.totalSec > 0 ? 1 - state.remainingSec / state.totalSec : 0;
      const offset = RING_CIRC * (1 - Math.max(0, Math.min(1, frac)));
      const statusText = state.running ? "Running" : (state.remainingSec < state.totalSec ? "Paused" : "Ready");

      // Live browser tab countdown when active
      document.title = state.running ? `(${clock}) ${state.taskLabel} — Job Prep` : DEFAULT_TITLE;

      const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      set("focusClockDisplay", clock);
      set("focusStateLabel", statusText);
      set("focusTaskLabel", state.taskLabel);
      set("miniTimerDisplay", clock);
      set("miniTimerState", statusText);
      set("zenClockDisplay", clock);
      set("zenTaskLabel", state.taskLabel);
      set("zenStateLabel", statusText);

      const mainRing = document.getElementById("focusRingProgress");
      if (mainRing) {
        mainRing.style.strokeDasharray = `${RING_CIRC}`;
        mainRing.style.strokeDashoffset = `${offset}`;
        mainRing.classList.toggle("is-focus-running", state.running);
      }
      const zenRing = document.getElementById("zenRingProgress");
      if (zenRing) {
        zenRing.style.strokeDasharray = `${RING_CIRC}`;
        zenRing.style.strokeDashoffset = `${offset}`;
        zenRing.classList.toggle("is-focus-running", state.running);
      }

      const toggleLabel = state.running ? "Pause" : (state.remainingSec < state.totalSec ? "Resume" : "Start Focus");
      set("focusStartPauseBtn", toggleLabel);
      set("miniTimerStartBtn", state.running ? "Pause" : "Start");
      set("zenStartPauseBtn", state.running ? "Pause" : "Start");

      const todayMin = this.getTodayFocusMinutes();
      set("focusTodayMinutes", `${todayMin}m`);
      const hist = (storage.getJSON(STORAGE_KEYS.focusHistory, []) || []).filter((h) => h.date === dateU.formatDateISO(new Date()));
      set("focusTodaySessions", `${hist.length}`);

      const dMap = storage.getJSON(STORAGE_KEYS.distractions, {}) || {};
      const dCount = Number(dMap[dateU.formatDateISO(new Date())] || 0);
      set("focusDistractionsCount", `${dCount}`);
      const qPct = Math.max(0, Math.min(100, 100 - dCount * 10));
      set("focusQualityBadge", `Quality: ${qPct}%`);
    },

    renderHistory() {
      const el = document.getElementById("focusHistoryList");
      if (!el) return;
      const hist = storage.getJSON(STORAGE_KEYS.focusHistory, []) || [];
      if (hist.length === 0) {
        el.innerHTML = `<div class="empty-state">Complete a Pomodoro session to see it logged here.</div>`;
        return;
      }
      el.innerHTML = hist
        .slice(0, 15)
        .map(
          (h) => `
          <div class="history-item">
            <div>
              <strong>${esc(h.label)}</strong>
              <div class="text-muted" style="font-size:0.72rem;">${esc(h.date)} • ${esc(h.time)}</div>
            </div>
            <span class="badge badge-cyan">${Number(h.minutes)}m</span>
          </div>`
        )
        .join("");
    },

    toggle() {
      if (state.running) this.pause();
      else this.start();
    },

    start() {
      if (state.running) return;
      if (state.remainingSec <= 0) state.remainingSec = state.totalSec;
      state.running = true;
      state.endAt = Date.now() + state.remainingSec * 1000;
      persistState();
      if (state.intervalId) window.clearInterval(state.intervalId);
      state.intervalId = window.setInterval(() => this.syncFromClock(), 500);
      this.render();
    },

    pause() {
      if (state.running && state.endAt) {
        state.remainingSec = Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
      }
      state.running = false;
      state.endAt = null;
      if (state.intervalId) {
        window.clearInterval(state.intervalId);
        state.intervalId = null;
      }
      persistState();
      this.render();
    },

    reset() {
      this.pause();
      state.remainingSec = state.totalSec;
      persistState();
      this.render();
    },

    setMode(modeKey) {
      const cfg = MODES[modeKey] || MODES.focus;
      this.pause();
      state.mode = modeKey;
      state.taskLabel = cfg.label;
      state.totalSec = cfg.minutes * 60;
      state.remainingSec = cfg.minutes * 60;
      document.querySelectorAll("[data-focus-mode]").forEach((c) => c.classList.toggle("is-active", c.dataset.focusMode === modeKey));
      persistState();
      this.render();
    },

    startWithMinutes(minutes, label) {
      this.pause();
      state.mode = "focus";
      state.taskLabel = label || "Study Block";
      state.totalSec = Math.max(1, Math.min(240, Number(minutes) || 25)) * 60;
      state.remainingSec = state.totalSec;
      this.start();
    },

    adjustMinutes(delta) {
      const deltaSec = delta * 60;
      state.totalSec = Math.max(60, state.totalSec + deltaSec);
      state.remainingSec = Math.max(60, state.remainingSec + deltaSec);
      if (state.running) state.endAt = Date.now() + state.remainingSec * 1000;
      persistState();
      this.render();
    },

    complete() {
      this.pause();
      state.remainingSec = 0;
      const mins = Math.max(1, Math.round(state.totalSec / 60));
      if (state.mode === "focus" || state.mode === "deep") {
        this.logCompletedSession(mins, state.taskLabel);
        JobPrep.components.launchConfetti();
        JobPrep.components.openModal("reflectionModal");
      }
      JobPrep.notifications?.triggerAlert({
        title: "Focus Timer Complete!",
        message: `${state.taskLabel} (${mins}m) finished. Great discipline!`,
      });
      state.remainingSec = state.totalSec;
      persistState();
      this.render();
    },

    openZen() {
      document.getElementById("zenOverlay")?.classList.remove("hidden");
      this.render();
    },

    closeZen() {
      document.getElementById("zenOverlay")?.classList.add("hidden");
    },

    init() {
      hydrateState();
      this.render();
      this.renderHistory();

      // Re-sync immediately when returning from a throttled/inactive tab
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && state.running) this.syncFromClock();
      });

      document.getElementById("focusStartPauseBtn")?.addEventListener("click", () => this.toggle());
      document.getElementById("focusResetBtn")?.addEventListener("click", () => this.reset());
      document.getElementById("miniTimerStartBtn")?.addEventListener("click", () => this.toggle());
      document.getElementById("miniTimerResetBtn")?.addEventListener("click", () => this.reset());
      document.getElementById("focusMinus5Btn")?.addEventListener("click", () => this.adjustMinutes(-5));
      document.getElementById("focusPlus5Btn")?.addEventListener("click", () => this.adjustMinutes(5));
      document.getElementById("focusDistractionBtn")?.addEventListener("click", () => {
        const todayISO = dateU.formatDateISO(new Date());
        const dMap = storage.getJSON(STORAGE_KEYS.distractions, {}) || {};
        dMap[todayISO] = (Number(dMap[todayISO]) || 0) + 1;
        storage.setJSON(STORAGE_KEYS.distractions, dMap);
        this.render();
        JobPrep.components.showToast("Distraction logged — take a breath and refocus.", "warn");
      });
      document.getElementById("reflectionForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const done = document.getElementById("refDoneInput").value.trim();
        const doubt = document.getElementById("refDoubtInput").value.trim();
        if (done || doubt) {
          const todayISO = dateU.formatDateISO(new Date());
          const key = `${STORAGE_KEYS.notesPrefix}${todayISO}`;
          const prev = storage.get(key, "");
          const line = `[${dateU.formatShortTime(new Date())}] Finished: ${done || "—"}${doubt ? ` | Doubt: ${doubt}` : ""}`;
          storage.set(key, prev ? `${prev}\n${line}` : line);
          JobPrep.emit("data:changed");
        }
        e.target.reset();
        JobPrep.components.closeModal("reflectionModal");
        JobPrep.components.showToast("Session reflection saved to daily notes!", "success");
      });

      document.getElementById("focusCustomApplyBtn")?.addEventListener("click", () => {
        const mins = Number(document.getElementById("focusCustomMinutes")?.value || 0);
        if (mins < 1 || mins > 240) {
          JobPrep.components.showToast("Enter a duration between 1 and 240 minutes.", "warn");
          return;
        }
        this.pause();
        state.mode = "focus";
        state.taskLabel = `Custom ${mins}m Focus`;
        state.totalSec = Math.round(mins * 60);
        state.remainingSec = state.totalSec;
        persistState();
        this.render();
        JobPrep.components.showToast(`Timer set to ${mins} minutes.`, "info");
      });

      document.querySelectorAll("[data-focus-mode]").forEach((btn) => {
        btn.addEventListener("click", () => this.setMode(btn.dataset.focusMode));
      });

      document.querySelectorAll("[data-ambient]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ambient.play(btn.dataset.ambient);
          document.querySelectorAll("[data-ambient]").forEach((b) => b.classList.toggle("is-active", b === btn));
        });
      });

      document.getElementById("ambientVolRange")?.addEventListener("input", (e) => {
        ambient.volume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
      });

      document.getElementById("openZenBtn")?.addEventListener("click", () => this.openZen());
      document.getElementById("closeZenBtn")?.addEventListener("click", () => this.closeZen());
      document.getElementById("zenOverlay")?.addEventListener("click", (e) => {
        if (e.target.id === "zenOverlay") this.closeZen();
      });
      document.getElementById("zenStartPauseBtn")?.addEventListener("click", () => this.toggle());
      document.getElementById("zenResetBtn")?.addEventListener("click", () => this.reset());
      document.getElementById("zenBreak5Btn")?.addEventListener("click", () => {
        this.setMode("short");
        JobPrep.components?.showToast?.("Switched to 5m Short Break in Zen Room.", "info");
      });
      document.querySelectorAll("[data-zen-ambient]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kind = btn.dataset.zenAmbient;
          ambient.play(kind);
          document.querySelectorAll("[data-zen-ambient]").forEach((b) => b.classList.toggle("is-active", b === btn));
        });
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.focusTimer = focusTimer;
})();
