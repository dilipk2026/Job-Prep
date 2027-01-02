/**
 * js/storage.js — Central Versioned Storage Layer, Validation, Migration & Event Bus
 * Preserves ALL existing `examTracker_*` LocalStorage keys without silent overwrites.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});

  const SCHEMA_VERSION = 8;

  const STORAGE_KEYS = {
    schemaVersion: "examTracker_schemaVersion_v7",
    recoverySnapshot: "examTracker_recovery_v7",

    // Preserved legacy keys (app.js)
    tasksPrefix: "examTracker_tasks_v1_",
    notesPrefix: "examTracker_notes_v2_",
    focusPrefix: "examTracker_focus_v2_",
    theme: "examTracker_theme_v1",
    alarm: "examTracker_alarm_v1",
    alarmLastKey: "examTracker_alarmLastKey_v1",
    taskReminderLastPrefix: "examTracker_remLast_",
    soundPrefs: "examTracker_sound_v2",
    timerPrefs: "examTracker_timerPrefs_v2",
    autoSync: "examTracker_autoSync_v2",
    sheetMeta: "examTracker_sheetMeta_v2",
    lastSync: "examTracker_lastSync_v1",
    syncQueue: "examTracker_syncQueue_v2",
    syncLog: "examTracker_syncLog_v2",
    mockOffset: "examTracker_mockOffset_v1",
    recurringHabits: "examTracker_habits_v3",

    // Preserved legacy keys (features.js)
    exams: "examTracker_exams_v3",
    links: "examTracker_quickLinks_v3",
    mockLinks: "examTracker_mockLinks_v4",
    mocks: "examTracker_mocks_v3",
    srs: "examTracker_srs_v3",

    // Preserved legacy keys (current-affairs.js)
    currentAffairs: "examTracker_currentAffairs_v4",
    magazines: "examTracker_magazines_v6",

    // Stage 2 & 3 additive keys
    profile: "examTracker_profile_v7",
    customSlots: "examTracker_customSlots_v7",
    baseSlotDone: "examTracker_sessionDone_v7",
    focusHistory: "examTracker_focusHistory_v7",
    focusState: "examTracker_focusState_v7",
    sidebarCollapsed: "examTracker_sidebarCollapsed_v7",
    caBookmarks: "examTracker_caBookmarks_v7",
    srsHistory: "examTracker_srsHistory_v7",
    alertOncePrefix: "examTracker_alertOnce_v7_",
    notifDismissed: "examTracker_notifAsked_v7",

    // Stage 4 additive intelligence keys (never alters legacy data)
    readinessLog: "examTracker_readinessLog_v8",
    recStates: "examTracker_recStates_v8",
    savedPlan: "examTracker_savedPlan_v8",
    topicRatings: "examTracker_topicRatings_v8",
    examChecklists: "examTracker_examChecklists_v8",

    // Stage 6 feature expansion keys
    speedMath: "examTracker_speedMath_v9",
    errorLog: "examTracker_errorLog_v9",
    syllabus: "examTracker_syllabus_v9",

    // Stage 7 expansion keys (additive, non-destructive)
    cheatSheets: "examTracker_cheatSheets_v10",
    vocab: "examTracker_vocab_v10",
    examTargets: "examTracker_examTargets_v10",
    examDayChecks: "examTracker_examDayChecks_v10",
    autoTheme: "examTracker_autoTheme_v10",
    onboarded: "examTracker_onboarded_v10",
    lastBackup: "examTracker_lastBackup_v10",

    // Stage 8 additive keys
    distractions: "examTracker_distractions_v11",
    mnemonics: "examTracker_mnemonics_v11",
    top3: "examTracker_top3_v11",

    // Aurora 3D Glass (v21) additive keys
    quizHistory: "examTracker_quizHistory_v12",
    notifDismissedList: "examTracker_notifDismissed_v12",
    syncToken: "examTracker_syncToken_v12",

    // v25 Master Redesign additive keys (non-destructive)
    personalization: "examTracker_personalization_v13",
    dashboardLayout: "examTracker_dashboardLayout_v13",
    pyqBank: "examTracker_pyqBank_v13",
    wrongNotebook: "examTracker_wrongNotebook_v13",
    mockSessions: "examTracker_mockSessions_v13",
    mockEngineResults: "examTracker_mockEngineResults_v13",
    examRecords: "examTracker_examRecords_v13",
    aiConfig: "examTracker_aiConfig_v13",
    speedBest: "examTracker_speedBest_v13",

    // Phase 5 additive keys (non-destructive)
    srsConfig: "examTracker_srsConfig_v14",
    dailyGoals: "examTracker_dailyGoals_v14",

    // Phase 7 additive keys (binaries stay in IndexedDB, never LocalStorage)
    digitalNotes: "examTracker_notesLib_v15",
    docMetaCache: "examTracker_docMeta_v15",

    // Phase 9 additive incremental sync hash cache
    syncHashes: "examTracker_syncHashes_v16",

    // Course Videos (no-login free portals + CourseVideos sheet sync)
    courseVideos: "examTracker_courseVideos_v17",

    // EdTech Redesign (My Exams syllabus progress + 180-Day Roadmap)
    examSyllabus: "examTracker_examSyllabus_v18",
    activeExams: "examTracker_activeExams_v18",
    roadmap180: "examTracker_roadmap180_v18",
    learningPaths: "examTracker_learningPaths_v19",
  };

  /* ---------------- Lightweight Event Bus (Single-Source Reactivity) ---------------- */
  const listeners = new Map();

  JobPrep.on = function on(eventName, handler) {
    if (typeof handler !== "function") return;
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(handler);
  };

  JobPrep.emit = function emit(eventName, payload) {
    const set = listeners.get(eventName);
    if (!set) return;
    set.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[JobPrep event:${eventName}]`, err);
      }
    });
  };

  /* ---------------- Safe Storage Wrapper ---------------- */
  const storage = {
    SCHEMA_VERSION,
    lastError: null,

    get(key, fallback = null) {
      try {
        const value = window.localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch (err) {
        this.lastError = err;
        return fallback;
      }
    },

    set(key, value) {
      try {
        window.localStorage.setItem(key, String(value));
        this.lastError = null;
        return true;
      } catch (err) {
        this.lastError = err;
        JobPrep.components?.showToast?.("Storage quota full or unavailable — export a JSON backup.", "error");
        return false;
      }
    },

    remove(key) {
      try {
        window.localStorage.removeItem(key);
        return true;
      } catch (err) {
        this.lastError = err;
        return false;
      }
    },

    getJSON(key, fallback = null) {
      const raw = this.get(key, null);
      if (raw === null) return fallback;
      try {
        const parsed = JSON.parse(raw);
        return parsed === undefined ? fallback : parsed;
      } catch {
        return fallback;
      }
    },

    setJSON(key, value) {
      try {
        return this.set(key, JSON.stringify(value));
      } catch (err) {
        this.lastError = err;
        return false;
      }
    },

    keysWithPrefix(prefix) {
      const keys = [];
      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(prefix)) keys.push(k);
        }
      } catch {
        return [];
      }
      return keys;
    },

    /** Create a read-only recovery snapshot before any schema upgrade. */
    createRecoverySnapshot(reason = "pre_migration") {
      try {
        if (this.get(STORAGE_KEYS.recoverySnapshot, null)) return false;
        const data = {};
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith("examTracker_") && k !== STORAGE_KEYS.recoverySnapshot) {
            data[k] = window.localStorage.getItem(k);
          }
        }
        if (Object.keys(data).length === 0) return false;
        return this.setJSON(STORAGE_KEYS.recoverySnapshot, {
          reason,
          createdAt: new Date().toISOString(),
          count: Object.keys(data).length,
          data,
        });
      } catch {
        return false;
      }
    },

    hasRecoverySnapshot() {
      const snap = this.getJSON(STORAGE_KEYS.recoverySnapshot, null);
      return Boolean(snap && snap.data && Object.keys(snap.data).length > 0);
    },

    restoreRecoverySnapshot() {
      const snap = this.getJSON(STORAGE_KEYS.recoverySnapshot, null);
      if (!snap || !snap.data || typeof snap.data !== "object") return { ok: false, count: 0 };
      let count = 0;
      Object.entries(snap.data).forEach(([k, v]) => {
        if (!k.startsWith("examTracker_") || typeof v !== "string") return;
        if (k === "__proto__" || k === "constructor" || k === "prototype") return;
        if (this.set(k, v)) count += 1;
      });
      return { ok: count > 0, count };
    },

    /** Non-destructive schema migration keeping all existing data intact. */
    migrateIfNeeded() {
      const currentVer = Number(this.get(STORAGE_KEYS.schemaVersion, "0")) || 0;
      if (currentVer >= SCHEMA_VERSION) return;

      // Save automatic pre-upgrade recovery snapshot before touching existing keys
      if (currentVer > 0) {
        this.createRecoverySnapshot(`upgrade_v${currentVer}_to_v${SCHEMA_VERSION}`);
      }

      // Normalize mocks array: ensure numeric score/maxScore/accuracy/percentile & unique IDs
      const mocks = this.getJSON(STORAGE_KEYS.mocks, null);
      if (Array.isArray(mocks)) {
        const seen = new Set();
        const cleaned = mocks
          .filter((m) => m && typeof m === "object")
          .map((m, i) => {
            const id = m.id && !seen.has(m.id) ? String(m.id) : `mock_mig_${Date.now()}_${i}`;
            seen.add(id);
            return {
              ...m,
              id,
              score: Number(m.score) || 0,
              maxScore: Math.max(1, Number(m.maxScore) || 200),
              accuracy: Math.max(0, Math.min(100, Number(m.accuracy) || 0)),
              percentile: Math.max(0, Math.min(100, Number(m.percentile) || 0)),
            };
          });
        this.setJSON(STORAGE_KEYS.mocks, cleaned);
      }

      // Normalize SRS cards: deduplicate by lowercase trimmed front & preserve stageIndex/dueDate
      const srs = this.getJSON(STORAGE_KEYS.srs, null);
      if (Array.isArray(srs)) {
        const seenFront = new Set();
        const cleaned = [];
        srs.forEach((c, i) => {
          if (!c || !c.front) return;
          const norm = String(c.front).trim().toLowerCase();
          if (seenFront.has(norm)) return;
          seenFront.add(norm);
          cleaned.push({
            id: c.id || `srs_mig_${Date.now()}_${i}`,
            front: String(c.front).trim(),
            back: String(c.back || "").trim(),
            subject: c.subject || "General Awareness",
            difficulty: c.difficulty || "Medium",
            stageIndex: Math.max(0, Math.min(3, Number(c.stageIndex) || 0)),
            dueDate: c.dueDate || JobPrep.utils?.date?.formatDateISO?.(new Date()) || "",
            mastered: Boolean(c.mastered),
          });
        });
        this.setJSON(STORAGE_KEYS.srs, cleaned);
      }

      // Ensure CA entries carry explicit boolean read/revised flags
      const ca = this.getJSON(STORAGE_KEYS.currentAffairs, null);
      if (Array.isArray(ca)) {
        const cleaned = ca
          .filter((x) => x && x.headline)
          .map((x, i) => ({
            ...x,
            id: x.id || `ca_mig_${Date.now()}_${i}`,
            read: Boolean(x.read),
            revised: Boolean(x.revised),
          }));
        this.setJSON(STORAGE_KEYS.currentAffairs, cleaned);
      }

      this.set(STORAGE_KEYS.schemaVersion, String(SCHEMA_VERSION));
    },

    validateBackupObject(obj) {
      const map = obj && obj.data && typeof obj.data === "object" ? obj.data : obj;
      if (!map || typeof map !== "object") return { ok: false, entries: [] };
      const entries = Object.entries(map).filter(([k, v]) => {
        if (!k.startsWith("examTracker_") || typeof v !== "string") return false;
        if (k === "__proto__" || k === "constructor" || k === "prototype") return false;
        return true;
      });
      return { ok: entries.length > 0, entries };
    },
  };

  JobPrep.STORAGE_KEYS = STORAGE_KEYS;
  JobPrep.storage = storage;
})();
