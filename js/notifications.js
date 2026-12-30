/**
 * js/notifications.js — Smart Alarms, Task/Revision/Exam Reminders & Polite Permissions
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;

  const alarmAudio = {
    ctx: null,
    intervalId: null,
    playing: false,

    ensureContext() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AC();
        } catch {
          return null;
        }
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    playPattern(tone = "chime", volumePct = 65) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const vol = Math.max(0.05, Math.min(0.6, ((Number(volumePct) || 65) / 100) * 0.45));
      const now = ctx.currentTime;
      let wave = "triangle";
      let notes;
      if (tone === "beep") {
        wave = "square";
        notes = [
          { f: 920, s: 0, d: 0.14 },
          { f: 920, s: 0.24, d: 0.14 },
          { f: 920, s: 0.48, d: 0.2 },
        ];
      } else if (tone === "bell") {
        wave = "sine";
        notes = [
          { f: 783.99, s: 0, d: 0.45 },
          { f: 1567.98, s: 0, d: 0.3 },
          { f: 1046.5, s: 0.38, d: 0.55 },
        ];
      } else {
        notes = [
          { f: 880, s: 0, d: 0.18 },
          { f: 1174.66, s: 0.22, d: 0.18 },
          { f: 1318.51, s: 0.44, d: 0.26 },
        ];
      }

      notes.forEach((n) => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(n.f, now + n.s);
          gain.gain.setValueAtTime(0.0001, now + n.s);
          gain.gain.exponentialRampToValueAtTime(vol, now + n.s + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + n.s + n.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.s);
          osc.stop(now + n.s + n.d + 0.03);
        } catch {
          // Ignore audio glitches
        }
      });
    },

    start() {
      if (this.playing) return;
      this.playing = true;
      const tick = () => {
        if (!this.playing) return;
        const s = storage.getJSON(STORAGE_KEYS.soundPrefs, { tone: "chime", volume: 65 });
        this.playPattern(s.tone, s.volume);
      };
      tick();
      this.intervalId = window.setInterval(tick, 1300);
    },

    stop() {
      this.playing = false;
      if (this.intervalId !== null) {
        window.clearInterval(this.intervalId);
        this.intervalId = null;
      }
    },
  };

  let activeTaskAlert = null;
  let snoozeTimeout = null;
  let watcherId = null;

  const notifications = {
    audio: alarmAudio,

    getAlarm() {
      return storage.getJSON(STORAGE_KEYS.alarm, { time: "06:30", enabled: false });
    },

    getSound() {
      return storage.getJSON(STORAGE_KEYS.soundPrefs, { tone: "chime", volume: 65 });
    },

    /** Notify once per calendar day per key to avoid spam. */
    notifyOnceDaily(key, message, type = "info") {
      const todayISO = JobPrep.utils.date.formatDateISO(new Date());
      const fullKey = `${STORAGE_KEYS.alertOncePrefix}${key}_${todayISO}`;
      if (storage.get(fullKey) === "1") return;
      storage.set(fullKey, "1");
      JobPrep.components.showToast(message, type);
      this.fireBrowserNotification("Job Prep Reminder", message);
    },

    fireBrowserNotification(title, body) {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      try {
        new Notification(title, { body, icon: "./assets/icon-192.png" });
      } catch {
        // Ignore on unsupported contexts
      }
    },

    async requestPermission() {
      if (!("Notification" in window)) {
        JobPrep.components.showToast("Browser notifications are not supported here.", "warn");
        return;
      }
      if (Notification.permission === "granted") {
        JobPrep.components.showToast("Notifications are already enabled.", "info");
        return;
      }
      if (Notification.permission === "denied") {
        JobPrep.components.showToast("Notifications are blocked in your browser settings.", "warn");
        return;
      }
      storage.set(STORAGE_KEYS.notifDismissed, "1");
      const res = await Notification.requestPermission();
      this.updateUI();
      JobPrep.components.showToast(
        res === "granted" ? "Browser notifications enabled!" : "Notifications remain off.",
        res === "granted" ? "success" : "info"
      );
    },

    triggerAlert({ title, message, task = null }) {
      activeTaskAlert = task;
      alarmAudio.start();
      const tEl = document.getElementById("alarmModalTitle");
      const mEl = document.getElementById("alarmModalMessage");
      const metaEl = document.getElementById("alarmModalMeta");
      const startTaskBtn = document.getElementById("alarmStartTimerBtn");
      if (tEl) tEl.textContent = title;
      if (mEl) mEl.textContent = message;
      if (metaEl) metaEl.textContent = JobPrep.utils.date.formatShortTime(new Date());
      if (startTaskBtn) startTaskBtn.classList.toggle("hidden", !task);
      JobPrep.components.openModal("alarmModal");
      this.fireBrowserNotification(title, message);
    },

    dismissAlert() {
      alarmAudio.stop();
      if (snoozeTimeout) {
        window.clearTimeout(snoozeTimeout);
        snoozeTimeout = null;
      }
      JobPrep.components.closeModal("alarmModal");
      activeTaskAlert = null;
    },

    snoozeAlert() {
      alarmAudio.stop();
      JobPrep.components.closeModal("alarmModal");
      const taskCopy = activeTaskAlert;
      snoozeTimeout = window.setTimeout(() => {
        this.triggerAlert({
          title: "Snoozed Study Reminder",
          message: taskCopy ? taskCopy.text : "Time to get back to your study block!",
          task: taskCopy,
        });
      }, 5 * 60 * 1000);
      JobPrep.components.showToast("Snoozed for 5 minutes.", "info");
    },

    checkDailyMilestones() {
      // Revision queue due alert
      const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
      if (due > 0) {
        this.notifyOnceDaily("srs_due", `${due} spaced-repetition card(s) due for revision today.`, "info");
      }

      // Upcoming exam countdown milestone alert (<= 7d or <= 30d)
      const exams = JobPrep.modules.dashboard ? JobPrep.modules.dashboard.getExams() : [];
      exams.forEach((ex) => {
        const d = JobPrep.utils.date.daysUntil(ex.date);
        if (d > 0 && d <= 7) {
          this.notifyOnceDaily(`exam_${ex.id}`, `${ex.name} is only ${d} day(s) away! Stay focused.`, "warn");
        } else if (d === 30) {
          this.notifyOnceDaily(`exam30_${ex.id}`, `30 days left for ${ex.name}. Start full mocks!`, "info");
        }
      });

      // Overdue task alert
      const overdue = JobPrep.modules.tasks ? JobPrep.modules.tasks.getOverdueCount() : 0;
      if (overdue > 0) {
        this.notifyOnceDaily("overdue_tasks", `You have ${overdue} overdue study task(s). Review in Study Tasks.`, "warn");
      }
    },

    updateUI() {
      const alarm = this.getAlarm();
      const sound = this.getSound();
      const enabledEl = document.getElementById("setAlarmEnabled");
      const timeEl = document.getElementById("setAlarmTime");
      const toneEl = document.getElementById("setAlarmTone");
      const volEl = document.getElementById("setAlarmVolume");
      const notifBtn = document.getElementById("setRequestNotifBtn");
      const statusBadge = document.getElementById("setNotifStatus");
      const notifDot = document.getElementById("topbarNotifDot");

      if (enabledEl) enabledEl.checked = Boolean(alarm.enabled);
      if (timeEl) timeEl.value = alarm.time || "06:30";
      if (toneEl) toneEl.value = sound.tone || "chime";
      if (volEl) volEl.value = String(sound.volume ?? 65);

      const perm = "Notification" in window ? Notification.permission : "unsupported";
      if (statusBadge) {
        statusBadge.textContent = perm === "granted" ? "Browser Alerts On" : (perm === "denied" ? "Blocked" : "Off");
        statusBadge.className = `badge ${perm === "granted" ? "badge-emerald" : "badge-slate"}`;
      }
      if (notifBtn) {
        notifBtn.textContent = perm === "granted" ? "Enabled" : (perm === "denied" ? "Blocked in Browser" : "Enable Notifications");
        notifBtn.disabled = perm === "granted" || perm === "denied";
      }

      if (notifDot) {
        const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
        const overdue = JobPrep.modules.tasks ? JobPrep.modules.tasks.getOverdueCount() : 0;
        notifDot.classList.toggle("hidden", !alarm.enabled && due === 0 && overdue === 0);
      }
    },

    init() {
      this.updateUI();

      const bindSaveAlarm = () => {
        const enabledEl = document.getElementById("setAlarmEnabled");
        const timeEl = document.getElementById("setAlarmTime");
        storage.setJSON(STORAGE_KEYS.alarm, {
          enabled: Boolean(enabledEl && enabledEl.checked),
          time: (timeEl && timeEl.value) || "06:30",
        });
        this.updateUI();
        JobPrep.components.showToast(
          enabledEl && enabledEl.checked ? `Daily alarm set for ${timeEl.value}` : "Daily alarm turned off",
          "success"
        );
      };

      const bindSaveSound = () => {
        const tone = (document.getElementById("setAlarmTone") || {}).value || "chime";
        const volume = Number((document.getElementById("setAlarmVolume") || {}).value || 65);
        storage.setJSON(STORAGE_KEYS.soundPrefs, { tone, volume });
        alarmAudio.playPattern(tone, volume);
      };

      document.getElementById("setAlarmEnabled")?.addEventListener("change", bindSaveAlarm);
      document.getElementById("setAlarmTime")?.addEventListener("change", bindSaveAlarm);
      document.getElementById("setAlarmTone")?.addEventListener("change", bindSaveSound);
      document.getElementById("setAlarmVolume")?.addEventListener("change", bindSaveSound);
      document.getElementById("setTestAlarmBtn")?.addEventListener("click", () => {
        const s = this.getSound();
        alarmAudio.playPattern(s.tone, s.volume);
        JobPrep.components.showToast(`Played ${s.tone} preview tone.`, "info");
      });
      document.getElementById("setRequestNotifBtn")?.addEventListener("click", () => this.requestPermission());
      document.getElementById("dismissAlarmBtn")?.addEventListener("click", () => this.dismissAlert());
      document.getElementById("snoozeAlarmBtn")?.addEventListener("click", () => this.snoozeAlert());
      document.getElementById("alarmStartTimerBtn")?.addEventListener("click", () => {
        const task = activeTaskAlert;
        this.dismissAlert();
        if (task && JobPrep.modules.focusTimer) {
          JobPrep.modules.focusTimer.startWithMinutes(task.durationMin || 25, task.text);
          JobPrep.navigation.switchView("focus");
        }
      });

      const updateClock = () => {
        const now = new Date();
        const tEl = document.getElementById("topbarTime");
        const dEl = document.getElementById("topbarDate");
        if (tEl) tEl.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        if (dEl) dEl.textContent = now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });

        const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        const todayISO = JobPrep.utils.date.formatDateISO(now);

        // Daily alarm
        const alarm = this.getAlarm();
        if (alarm.enabled && alarm.time === hhmm) {
          const triggerKey = `${todayISO}_${alarm.time}`;
          if (storage.get(STORAGE_KEYS.alarmLastKey) !== triggerKey) {
            storage.set(STORAGE_KEYS.alarmLastKey, triggerKey);
            this.triggerAlert({
              title: "Daily Study Alarm",
              message: "Time to start your Job Prep study block!",
            });
          }
        }

        // Per-task reminders
        const todayTasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []);
        if (Array.isArray(todayTasks)) {
          todayTasks.forEach((task) => {
            if (!task || task.completed || !task.reminderTime || task.reminderTime !== hhmm) return;
            const remKey = `${STORAGE_KEYS.taskReminderLastPrefix}${todayISO}_${task.id}_${task.reminderTime}`;
            if (storage.get(remKey) !== "1") {
              storage.set(remKey, "1");
              this.triggerAlert({ title: "Task Reminder", message: task.text, task });
            }
          });
        }
      };

      updateClock();
      window.setTimeout(() => this.checkDailyMilestones(), 1600);
      if (watcherId) window.clearInterval(watcherId);
      watcherId = window.setInterval(updateClock, 1000);
    },
  };

  JobPrep.notifications = notifications;
})();
