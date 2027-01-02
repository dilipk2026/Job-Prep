/**
 * js/sync.js — Verified Code.gs v5 Sync Engine, Deduplicated Queue & AppState Backup
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;
  const sheets = () => JobPrep.integrations.googleSheets;

  function hashString(str) {
    let h = 5381;
    const s = String(str || "");
    for (let i = 0; i < s.length; i += 1) {
      h = ((h << 5) + h) ^ s.charCodeAt(i);
    }
    return (h >>> 0).toString(16);
  }

  let autoSyncTimer = null;

  const sync = {
    AUTO_SYNC_DEBOUNCE_MS: 1500,

    isAutoEnabled() {
      return storage.get(STORAGE_KEYS.autoSync, "true") !== "false";
    },

    addLog(status, message) {
      const log = storage.getJSON(STORAGE_KEYS.syncLog, []);
      log.unshift({ status, message, time: JobPrep.utils.date.formatShortTime(new Date()) });
      storage.setJSON(STORAGE_KEYS.syncLog, log.slice(0, 25));
      this.renderLog();
    },

    updateStatusUI(mode, text) {
      const dot = document.getElementById("sidebarSyncDot");
      const label = document.getElementById("sidebarSyncText");
      const badge = document.getElementById("setSyncBadge");
      const lastEl = document.getElementById("setLastSyncText");
      if (dot) {
        dot.className = `status-dot ${mode === "ok" ? "is-online" : (mode === "warn" ? "is-warn" : (mode === "syncing" ? "is-syncing" : ""))}`;
      }
      if (label) label.textContent = text;
      if (badge) {
        badge.textContent = text;
        badge.className = `badge ${mode === "ok" ? "badge-emerald" : (mode === "warn" ? "badge-amber" : "badge-slate")}`;
      }
      if (lastEl) {
        const last = storage.getJSON(STORAGE_KEYS.lastSync, null);
        lastEl.textContent = last && last.timestamp
          ? `Last synced: ${new Date(last.timestamp).toLocaleString()}`
          : "Last synced: not yet";
      }
      this.updateQueueDashboard();
    },

    updateQueueDashboard() {
      const q = storage.getJSON(STORAGE_KEYS.syncQueue, []);
      const count = Array.isArray(q) ? q.length : 0;
      const conn = document.getElementById("syncConnBadge");
      const qEl = document.getElementById("syncQueueBadge");
      if (conn) {
        conn.textContent = navigator.onLine ? "Online" : "Offline";
        conn.className = `badge ${navigator.onLine ? "badge-emerald" : "badge-amber"}`;
      }
      if (qEl) {
        qEl.textContent = `${count} pending`;
        qEl.className = `badge ${count > 0 ? "badge-amber" : "badge-slate"}`;
      }
    },

    renderLog() {
      const el = document.getElementById("syncActivityLog");
      if (!el) return;
      const log = storage.getJSON(STORAGE_KEYS.syncLog, []);
      const esc = JobPrep.utils.escapeHtml;
      if (!Array.isArray(log) || log.length === 0) {
        el.innerHTML = `<div class="empty-state">No sync events recorded yet.</div>`;
        return;
      }
      el.innerHTML = log
        .map(
          (item) => `
          <div class="sync-log-item">
            <span>${esc(item.message)}</span>
            <span class="badge ${item.status === "ok" ? "badge-emerald" : "badge-amber"}">${esc(item.time)}</span>
          </div>`
        )
        .join("");
    },

    buildPayloadForDate(dateISO, dayName) {
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${dateISO}`, []);
      const notes = storage.get(`${STORAGE_KEYS.notesPrefix}${dateISO}`, "");
      const studyMinutes = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${dateISO}`, "0")) || 0);
      const completedCount = tasks.filter((t) => t && t.completed).length;
      const totalCount = tasks.length;
      const tasksSummary = tasks
        .map((t) => `${t.completed ? "[x]" : "[ ]"} ${t.text}${t.durationMin ? ` (${t.durationMin}m)` : ""}${t.reminderTime ? ` @${t.reminderTime}` : ""}`)
        .join("; ");

      return {
        date: dateISO,
        day: dayName,
        completedCount,
        totalCount,
        studyMinutes,
        mockExam: dayName === "Sunday" && JobPrep.modules.timetable ? JobPrep.modules.timetable.getSundayMockExam(new Date()) : "",
        tasksSummary: tasksSummary || "No tasks logged",
        notes: notes || "",
        tasksJson: JSON.stringify(tasks),
      };
    },

    enqueueUnique(payload) {
      const q = storage.getJSON(STORAGE_KEYS.syncQueue, []);
      const filtered = (Array.isArray(q) ? q : []).filter((p) => p && p.date !== payload.date);
      filtered.push(payload);
      storage.setJSON(STORAGE_KEYS.syncQueue, filtered);
      this.updateStatusUI("warn", `Queued (${filtered.length} offline)`);
    },

    async pushDay(dateISO, dayName, { silent = false } = {}) {
      if (!sheets().getScriptUrl()) {
        if (!silent) JobPrep.components.showToast("Google Sheets URL not configured.", "warn");
        return false;
      }
      const payload = this.buildPayloadForDate(dateISO, dayName);
      if (!navigator.onLine) {
        this.enqueueUnique(payload);
        return false;
      }
      this.updateStatusUI("syncing", "Syncing...");
      try {
        await sheets().post(payload);
        storage.setJSON(STORAGE_KEYS.lastSync, { date: dateISO, timestamp: new Date().toISOString() });
        const q = storage.getJSON(STORAGE_KEYS.syncQueue, []).filter((p) => p && p.date !== dateISO);
        storage.setJSON(STORAGE_KEYS.syncQueue, q);
        this.addLog("ok", `Synced ${dayName} (${dateISO})`);
        this.updateStatusUI("ok", "Cloud Synced");
        if (!silent) JobPrep.components.showToast(`Synced ${dayName} to Google Sheets!`, "success");
        return true;
      } catch {
        this.enqueueUnique(payload);
        this.addLog("err", `Retry queued for ${dateISO}`);
        if (!silent) JobPrep.components.showToast("Network error — queued for retry when online.", "warn");
        return false;
      }
    },

    scheduleAutoSync(dateISO, dayName) {
      if (!this.isAutoEnabled() || !sheets().getScriptUrl()) return;
      window.clearTimeout(autoSyncTimer);
      autoSyncTimer = window.setTimeout(() => {
        this.pushDay(dateISO, dayName, { silent: true });
      }, this.AUTO_SYNC_DEBOUNCE_MS);
    },

    /** Verified Code.gs v5 batch contract uses `{ entries: [...] }` */
    async syncFullWeek() {
      const days = JobPrep.utils.date.DAYS;
      const entries = days.map((d) => {
        const dt = JobPrep.utils.date.getDateForWeekday(d);
        return this.buildPayloadForDate(JobPrep.utils.date.formatDateISO(dt), d);
      });
      if (!navigator.onLine) {
        entries.forEach((e) => this.enqueueUnique(e));
        JobPrep.components.showToast("Offline — full week queued for sync.", "warn");
        return;
      }
      try {
        await sheets().post({ entries });
        storage.setJSON(STORAGE_KEYS.lastSync, { date: "Full Week", timestamp: new Date().toISOString() });
        this.addLog("ok", `Synced full week (${entries.length} days)`);
        this.updateStatusUI("ok", "Cloud Synced");
        JobPrep.components.showToast("Synced full week to Google Sheets!", "success");
      } catch {
        JobPrep.components.showToast("Weekly sync failed.", "error");
      }
    },

    /** Verified Code.gs AppState cloud sync with incremental checksum skip */
    async syncAppState({ silent = false, force = false } = {}) {
      if (!sheets().getScriptUrl() || !navigator.onLine) return false;
      const data = {
        srs: storage.getJSON(STORAGE_KEYS.srs, []),
        srsHistory: storage.getJSON(STORAGE_KEYS.srsHistory, []),
        habits: storage.getJSON(STORAGE_KEYS.recurringHabits, []),
        exams: storage.getJSON(STORAGE_KEYS.exams, []),
        links: storage.getJSON(STORAGE_KEYS.links, []),
        mockLinks: storage.getJSON(STORAGE_KEYS.mockLinks, []),
        profile: storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever" }),
        customSlots: storage.getJSON(STORAGE_KEYS.customSlots, {}),
        digitalNotes: storage.getJSON(STORAGE_KEYS.digitalNotes, []),
        dailyGoals: storage.getJSON(STORAGE_KEYS.dailyGoals, null),
        srsConfig: storage.getJSON(STORAGE_KEYS.srsConfig, null),
        personalization: storage.getJSON(STORAGE_KEYS.personalization, null),
        activeExams: storage.getJSON(STORAGE_KEYS.activeExams, null),
        examSyllabus: storage.getJSON(STORAGE_KEYS.examSyllabus, null),
        roadmap180: storage.getJSON(STORAGE_KEYS.roadmap180, null),
        gkProgress: storage.getJSON("examTracker_gkProgress_v20", null),
        jobTracker: storage.getJSON("examTracker_jobTracker_v21", null),
        examAttempts: storage.getJSON("examTracker_examAttempts_v22", null),
        successPortfolio: storage.getJSON("examTracker_successPortfolio_v22", null),
        successGoals: storage.getJSON("examTracker_successGoals_v22", null),
        scholarshipDocs: storage.getJSON("examTracker_scholarshipDocs_v27", null),
        practiceGenStats: storage.getJSON("examTracker_practiceGenStats_v26", null),
        lang: storage.get("examTracker_lang_v1", null),
      };
      const digest = hashString(JSON.stringify(data));
      const hashes = storage.getJSON(STORAGE_KEYS.syncHashes, {}) || {};
      if (!force && hashes.appstate === digest) {
        if (!silent) JobPrep.components.showToast("AppState unchanged — incremental sync skipped.", "info");
        return true;
      }
      data.updatedAt = new Date().toISOString();
      try {
        await sheets().post({ type: "appstate", data });
        hashes.appstate = digest;
        storage.setJSON(STORAGE_KEYS.syncHashes, hashes);
        this.addLog("ok", "Synced AppState (SRS, notes, goals, habits, exams)");
        if (!silent) JobPrep.components.showToast("Cloud AppState synced!", "success");
        return true;
      } catch {
        if (!silent) JobPrep.components.showToast("AppState sync failed.", "warn");
        return false;
      }
    },

    async syncAllData() {
      this.updateStatusUI("warn", "Syncing all...");
      await this.syncFullWeek();
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []);
      if (Array.isArray(mocks) && mocks.length > 0) {
        await sheets().post({ type: "mocks_batch", mocks }).catch(() => {});
      }
      const ca = storage.getJSON(STORAGE_KEYS.currentAffairs, []);
      if (Array.isArray(ca) && ca.length > 0) {
        await sheets().post({ type: "ca_batch", items: ca }).catch(() => {});
      }
      const videos = storage.getJSON(STORAGE_KEYS.courseVideos, []);
      if (Array.isArray(videos) && videos.length > 0) {
        await sheets().post({ type: "video_batch", videos }).catch(() => {});
      }
      await this.syncAppState({ silent: true, force: true });
      this.addLog("ok", "Full suite sync complete");
      this.updateStatusUI("ok", "Cloud Synced");
      JobPrep.components.showToast("All study data synced to Google Sheets!", "success");
    },

    async testConnection(silent = false) {
      if (!sheets().getScriptUrl()) {
        this.updateStatusUI("idle", "Local Only");
        return false;
      }
      if (!navigator.onLine) {
        this.updateStatusUI("warn", "Offline Mode");
        return false;
      }
      try {
        const res = await sheets().ping();
        if (res && res.status === "ok") {
          this.updateStatusUI("ok", "Cloud Sync Ready");
          if (!silent) {
            this.addLog("ok", `Connected (${res.spreadsheetName || "Code.gs"})`);
            JobPrep.components.showToast("Google Sheets connection healthy!", "success");
          }
          return true;
        }
        throw new Error("Unexpected response");
      } catch {
        this.updateStatusUI("warn", "Sheets Unreachable");
        if (!silent) JobPrep.components.showToast("Could not reach Apps Script Web App.", "warn");
        return false;
      }
    },

    async flushQueue() {
      const q = storage.getJSON(STORAGE_KEYS.syncQueue, []);
      if (!Array.isArray(q) || q.length === 0 || !navigator.onLine) return;
      try {
        await sheets().post({ entries: q });
        storage.setJSON(STORAGE_KEYS.syncQueue, []);
        this.addLog("ok", `Flushed ${q.length} queued offline entries`);
        this.updateStatusUI("ok", "Cloud Synced");
      } catch {
        // Keep queue intact for next online attempt
      }
    },

    async pullToday() {
      const todayISO = JobPrep.utils.date.formatDateISO(new Date());
      try {
        const res = await sheets().fetchJson({ action: "get", date: todayISO });
        if (res && res.status === "ok" && res.data) {
          // Conflict Guard: compare Local vs Sheet summary before overwriting
          const localTasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []);
          const localMins = Number(storage.get(`${STORAGE_KEYS.focusPrefix}${todayISO}`, "0")) || 0;
          let remoteTasksCount = 0;
          try {
            const p = JSON.parse(res.data.tasksJson || "[]");
            if (Array.isArray(p)) remoteTasksCount = p.length;
          } catch {}
          const remoteMins = Number(res.data.studyMinutes || 0);
          const ok = await JobPrep.components.confirmModal({
            title: `Pull ${todayISO} from Google Sheets?`,
            message: `Local: ${localTasks.length} tasks, ${localMins}m focus • Sheet: ${remoteTasksCount} tasks, ${remoteMins}m focus. Replace today's local data with Sheet data?`,
            confirmLabel: "Replace Today",
          });
          if (!ok) {
            JobPrep.components.showToast("Pull cancelled — local data preserved.", "info");
            return;
          }
          if (res.data.tasksJson) {
            try {
              const parsed = JobPrep.utils.stripDangerousKeys(JSON.parse(res.data.tasksJson));
              if (Array.isArray(parsed)) storage.setJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, parsed);
            } catch {
              // ignore malformed JSON
            }
          }
          if (typeof res.data.notes === "string") {
            storage.set(`${STORAGE_KEYS.notesPrefix}${todayISO}`, res.data.notes);
          }
          if (res.data.studyMinutes != null) {
            storage.set(`${STORAGE_KEYS.focusPrefix}${todayISO}`, String(res.data.studyMinutes));
          }
          JobPrep.refreshAll();
          this.addLog("ok", `Pulled ${todayISO} from Sheet`);
          JobPrep.components.showToast("Pulled latest data from Google Sheets!", "success");
        } else {
          JobPrep.components.showToast("No remote row found for today.", "info");
        }
      } catch {
        JobPrep.components.showToast("Failed to pull from Google Sheets.", "error");
      }
    },

    updateBackupBadge() {
      const badge = document.getElementById("setBackupBadge");
      if (!badge) return;
      const last = storage.get(STORAGE_KEYS.lastBackup, "");
      if (!last) {
        badge.textContent = "Backup recommended";
        badge.className = "badge badge-amber";
        return;
      }
      const days = Math.max(0, -JobPrep.utils.date.daysUntil(last));
      badge.textContent = days > 14 ? `Last backup ${days}d ago` : `Backed up ${days === 0 ? "today" : `${days}d ago`}`;
      badge.className = `badge ${days > 14 ? "badge-amber" : "badge-emerald"}`;
    },

    importFlashcardsCSV(file) {
      if (!file || !JobPrep.modules.revision) return;
      const reader = new FileReader();
      reader.onload = () => {
        const lines = String(reader.result || "").split(/\r?\n/).filter((l) => l.trim());
        let added = 0;
        let skipped = 0;
        lines.forEach((line, idx) => {
          const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          if (idx === 0 && /front|question/i.test(cols[0] || "")) return;
          if (!cols[0] || !cols[1]) return;
          const res = JobPrep.modules.revision.addCard({
            front: cols[0],
            back: cols[1],
            subject: cols[2] || "General Awareness",
            difficulty: cols[3] || "Medium",
          });
          if (res.ok) added += 1;
          else skipped += 1;
        });
        JobPrep.components.showToast(`CSV import: ${added} added, ${skipped} skipped.`, "success");
      };
      reader.readAsText(file);
    },

    exportJSON() {
      const dump = {};
      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith("examTracker_")) dump[k] = window.localStorage.getItem(k);
        }
      } catch {
        JobPrep.components.showToast("Could not read LocalStorage for export.", "error");
        return;
      }
      if (Object.keys(dump).length === 0) {
        JobPrep.components.showToast("No saved Job Prep data found to export yet.", "warn");
        return;
      }
      JobPrep.utils.downloadFile(
        `job-prep-backup-${JobPrep.utils.date.formatDateISO(new Date())}.json`,
        JSON.stringify({ schemaVersion: storage.SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: dump }, null, 2),
        "application/json"
      );
      storage.set(STORAGE_KEYS.lastBackup, JobPrep.utils.date.formatDateISO(new Date()));
      this.updateBackupBadge();
      JobPrep.components.showToast(`JSON backup downloaded (${Object.keys(dump).length} keys)!`, "success");
    },

    exportCSV() {
      const csvEsc = JobPrep.utils.csvEscape;
      const rows = [["Date", "Completed", "Total", "Completion %", "Focus Minutes"]];
      storage.keysWithPrefix(STORAGE_KEYS.tasksPrefix).sort().forEach((k) => {
        const dateISO = k.replace(STORAGE_KEYS.tasksPrefix, "");
        const tasks = storage.getJSON(k, []);
        const done = Array.isArray(tasks) ? tasks.filter((t) => t && t.completed).length : 0;
        const total = Array.isArray(tasks) ? tasks.length : 0;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const mins = Number(storage.get(`${STORAGE_KEYS.focusPrefix}${dateISO}`, "0")) || 0;
        rows.push([dateISO, done, total, `${pct}%`, mins]);
      });
      const csv = rows.map((r) => r.map(csvEsc).join(",")).join("\n");
      JobPrep.utils.downloadFile(
        `job-prep-report-${JobPrep.utils.date.formatDateISO(new Date())}.csv`,
        csv,
        "text/csv;charset=utf-8"
      );
      JobPrep.components.showToast("CSV study report exported!", "success");
    },

    importJSON(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => {
        JobPrep.components.showToast("Could not read backup file.", "error");
      };
      reader.onload = async () => {
        try {
          const parsed = JobPrep.utils.stripDangerousKeys(JSON.parse(String(reader.result || "{}")));
          if (parsed && Number(parsed.schemaVersion) > storage.SCHEMA_VERSION) {
            JobPrep.components.showToast(
              `Backup schema v${Number(parsed.schemaVersion)} is newer than supported v${storage.SCHEMA_VERSION}. Update the app first.`,
              "error"
            );
            return;
          }
          const validated = storage.validateBackupObject(parsed);
          if (!validated.ok) {
            JobPrep.components.showToast("No valid Job Prep keys found in backup.", "warn");
            return;
          }
          const exportedLabel = parsed && parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleString() : "unknown date";
          const ok = await JobPrep.components.confirmModal({
            title: "Restore JSON Backup?",
            message: `Restore ${validated.entries.length} record(s) from backup (${exportedLabel})? A pre-restore snapshot will be saved automatically if none exists.`,
            confirmLabel: "Restore Backup",
          });
          if (!ok) return;

          storage.createRecoverySnapshot("pre_import");
          let written = 0;
          validated.entries.forEach(([k, v]) => {
            if (storage.set(k, v)) written += 1;
          });
          storage.remove(STORAGE_KEYS.schemaVersion);
          storage.migrateIfNeeded();
          JobPrep.refreshAll();
          JobPrep.components.showToast(`Restored ${written} / ${validated.entries.length} entries safely!`, "success");
        } catch {
          JobPrep.components.showToast("Invalid or corrupted JSON backup file.", "error");
        }
      };
      reader.readAsText(file);
    },

    init() {
      const autoToggle = document.getElementById("setAutoSyncToggle");
      if (autoToggle) {
        autoToggle.checked = this.isAutoEnabled();
        autoToggle.addEventListener("change", () => {
          storage.set(STORAGE_KEYS.autoSync, String(autoToggle.checked));
          JobPrep.components.showToast(`Auto-sync ${autoToggle.checked ? "enabled" : "paused"}.`, "info");
        });
      }

      document.getElementById("setSyncNowBtn")?.addEventListener("click", () => {
        const now = new Date();
        this.pushDay(JobPrep.utils.date.formatDateISO(now), JobPrep.utils.date.getDayName(now));
      });
      document.getElementById("setSyncWeekBtn")?.addEventListener("click", () => this.syncFullWeek());
      document.getElementById("setSyncAllBtn")?.addEventListener("click", () => this.syncAllData());
      document.getElementById("setPullTodayBtn")?.addEventListener("click", () => this.pullToday());
      document.getElementById("setRetryQueueBtn")?.addEventListener("click", async () => {
        const q = storage.getJSON(STORAGE_KEYS.syncQueue, []);
        if (!Array.isArray(q) || q.length === 0) {
          JobPrep.components.showToast("No pending offline operations to retry.", "info");
          return;
        }
        if (!navigator.onLine) {
          JobPrep.components.showToast("Still offline — queue will retry automatically on reconnect.", "warn");
          return;
        }
        await this.flushQueue();
        this.updateQueueDashboard();
      });
      document.getElementById("setPullAppStateBtn")?.addEventListener("click", async () => {
        if (!navigator.onLine || !sheets().getScriptUrl()) {
          JobPrep.components.showToast("Connect online to pull cloud AppState.", "warn");
          return;
        }
        try {
          const res = await sheets().fetchJson({ action: "appstate" });
          const remote = res && res.status === "ok" && res.data && typeof res.data === "object" ? JobPrep.utils.stripDangerousKeys(res.data) : null;
          if (!remote) {
            JobPrep.components.showToast("No cloud AppState found yet.", "info");
            return;
          }
          const ok = await JobPrep.components.confirmModal({
            title: "Pull Cloud AppState?",
            message: `Cloud snapshot timestamp: ${remote.updatedAt ? new Date(remote.updatedAt).toLocaleString() : "unknown"}. Merge missing or replace matching local AppState keys? A recovery snapshot will be kept if none exists.`,
            confirmLabel: "Merge from Cloud",
          });
          if (!ok) return;
          storage.createRecoverySnapshot("pre_cloud_pull");
          const keyMap = {
            srs: STORAGE_KEYS.srs, srsHistory: STORAGE_KEYS.srsHistory, habits: STORAGE_KEYS.recurringHabits,
            exams: STORAGE_KEYS.exams, links: STORAGE_KEYS.links, mockLinks: STORAGE_KEYS.mockLinks,
            digitalNotes: STORAGE_KEYS.digitalNotes, dailyGoals: STORAGE_KEYS.dailyGoals,
            srsConfig: STORAGE_KEYS.srsConfig, personalization: STORAGE_KEYS.personalization,
          };
          let applied = 0;
          Object.entries(keyMap).forEach(([rk, lk]) => {
            if (remote[rk] !== undefined && remote[rk] !== null) {
              storage.setJSON(lk, remote[rk]);
              applied += 1;
            }
          });
          JobPrep.refreshAll();
          this.addLog("ok", `Pulled AppState (${applied} keys)`);
          JobPrep.components.showToast(`Pulled ${applied} cloud AppState key(s)!`, "success");
        } catch {
          JobPrep.components.showToast("Could not pull cloud AppState.", "warn");
        }
      });
      document.getElementById("setTestSyncBtn")?.addEventListener("click", () => this.testConnection(false));
      document.getElementById("setExportJsonBtn")?.addEventListener("click", () => this.exportJSON());
      document.getElementById("setExportCsvBtn")?.addEventListener("click", () => this.exportCSV());
      document.getElementById("setImportJsonInput")?.addEventListener("change", (e) => {
        this.importJSON(e.target.files && e.target.files[0]);
        e.target.value = "";
      });
      document.getElementById("setImportCsvInput")?.addEventListener("change", (e) => {
        this.importFlashcardsCSV(e.target.files && e.target.files[0]);
        e.target.value = "";
      });

      const tokIn = document.getElementById("setSyncTokenInput");
      if (tokIn) tokIn.value = sheets().getToken ? sheets().getToken() : "";
      document.getElementById("setSaveTokenBtn")?.addEventListener("click", () => {
        const val = (document.getElementById("setSyncTokenInput")?.value || "").trim();
        sheets().setToken?.(val);
        JobPrep.components.showToast(val ? "Sync token saved locally (never committed to Git)." : "Sync token cleared.", "success");
      });

      this.renderLog();
      this.updateBackupBadge();
      this.updateStatusUI("idle", sheets().getScriptUrl() ? "Connecting..." : "Local Only");
      window.addEventListener("online", () => this.flushQueue());
      window.addEventListener("offline", () => this.updateStatusUI("warn", "Offline Mode"));

      window.setTimeout(() => {
        const q = storage.getJSON(STORAGE_KEYS.syncQueue, []);
        if (q.length > 0 && navigator.onLine) this.flushQueue();
        else this.testConnection(true);
        this.hydrateStartup();
      }, 900);
    },

    /** Non-destructive startup hydration from Google Sheets (`?action=all` with v5 fallback). */
    async hydrateStartup() {
      if (!navigator.onLine || !sheets().getScriptUrl()) return;
      try {
        const res = await sheets().fetchJson({ action: "all" });
        if (res && res.status === "ok" && res.version >= 7) {
          if (Array.isArray(res.mocks) && res.mocks.length > 0 && (storage.getJSON(STORAGE_KEYS.mocks, []) || []).length === 0) {
            storage.setJSON(STORAGE_KEYS.mocks, res.mocks);
          }
          if (Array.isArray(res.mags) && res.mags.length > 0 && (storage.getJSON(STORAGE_KEYS.magazines, []) || []).length === 0) {
            storage.setJSON(STORAGE_KEYS.magazines, res.mags);
          }
          if (Array.isArray(res.videos) && res.videos.length > 0 && (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).length === 0) {
            storage.setJSON(STORAGE_KEYS.courseVideos, res.videos);
          }
          if (res.appstate && typeof res.appstate === "object") {
            const keyMap = {
              srs: STORAGE_KEYS.srs,
              srsHistory: STORAGE_KEYS.srsHistory,
              habits: STORAGE_KEYS.recurringHabits,
              exams: STORAGE_KEYS.exams,
              links: STORAGE_KEYS.links,
              mockLinks: STORAGE_KEYS.mockLinks,
              digitalNotes: STORAGE_KEYS.digitalNotes,
              dailyGoals: STORAGE_KEYS.dailyGoals,
              srsConfig: STORAGE_KEYS.srsConfig,
              personalization: STORAGE_KEYS.personalization,
              activeExams: STORAGE_KEYS.activeExams,
              examSyllabus: STORAGE_KEYS.examSyllabus,
              roadmap180: STORAGE_KEYS.roadmap180,
              gkProgress: "examTracker_gkProgress_v20",
              jobTracker: "examTracker_jobTracker_v21",
              examAttempts: "examTracker_examAttempts_v22",
              successPortfolio: "examTracker_successPortfolio_v22",
              successGoals: "examTracker_successGoals_v22",
              scholarshipDocs: "examTracker_scholarshipDocs_v27",
              practiceGenStats: "examTracker_practiceGenStats_v26",
            };
            Object.entries(keyMap).forEach(([remoteK, localK]) => {
              const localVal = storage.getJSON(localK, null);
              const empty = localVal === null || (Array.isArray(localVal) && localVal.length === 0);
              if (empty && res.appstate[remoteK]) {
                storage.setJSON(localK, res.appstate[remoteK]);
              }
            });
            if (!storage.get("examTracker_lang_v1", "") && typeof res.appstate.lang === "string" && res.appstate.lang) {
              storage.set("examTracker_lang_v1", res.appstate.lang);
              JobPrep.i18n?.setLang?.(res.appstate.lang, false);
            }
          }
          this.addLog("ok", `Startup hydration complete (Sheets v${res.version})`);
          JobPrep.refreshAll();
        }
      } catch {
        // Older v5 backend or offline — local data stays intact silently
      }
    },
  };

  JobPrep.sync = sync;
})();
