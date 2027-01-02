/**
 * js/app.js — Job Prep Master Bootstrapper, Event Bus, Theme, Settings & PWA
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;

  const THEME_COLORS = {
    aurora: "#080b18",
    midnight: "#080b18",
    amoled: "#000000",
    ocean: "#04121b",
    sunset: "#140d18",
    light: "#f8fafc",
  };

  JobPrep.applyPersonalization = function applyPersonalization(partial = null, persist = true) {
    const defaults = { accent: "violet", layout: "floating", motion: "full", gamification: true };
    const saved = storage.getJSON(STORAGE_KEYS.personalization, defaults) || defaults;
    const cfg = partial ? { ...defaults, ...saved, ...partial } : { ...defaults, ...saved };
    const root = document.documentElement;
    root.setAttribute("data-accent", ["violet", "cyan", "blue", "emerald"].includes(cfg.accent) ? cfg.accent : "violet");
    root.setAttribute("data-layout", ["floating", "expanded", "compact"].includes(cfg.layout) ? cfg.layout : "floating");
    root.setAttribute("data-motion", ["full", "balanced", "reduced", "disabled"].includes(cfg.motion) ? cfg.motion : "full");
    root.setAttribute("data-gamification", cfg.gamification === false ? "off" : "on");
    if (persist) storage.setJSON(STORAGE_KEYS.personalization, cfg);

    document.querySelectorAll("[data-accent-choice]").forEach((b) => b.classList.toggle("is-active", b.dataset.accentChoice === cfg.accent));
    const layoutSel = document.getElementById("setLayoutSelect");
    const motionSel = document.getElementById("setMotionSelect");
    const gamToggle = document.getElementById("setGamificationToggle");
    if (layoutSel) layoutSel.value = cfg.layout;
    if (motionSel) motionSel.value = cfg.motion;
    if (gamToggle) gamToggle.checked = cfg.gamification !== false;
  };

  let themeSwitchTimer = null;
  JobPrep.applyTheme = function applyTheme(themeName = "midnight", persist = true) {
    const valid = THEME_COLORS[themeName] ? themeName : "midnight";
    const root = document.documentElement;
    if (persist) {
      root.classList.add("is-theme-switching");
      if (themeSwitchTimer) window.clearTimeout(themeSwitchTimer);
      themeSwitchTimer = window.setTimeout(() => root.classList.remove("is-theme-switching"), 240);
    }
    root.setAttribute("data-theme", valid);
    root.style.colorScheme = valid === "light" ? "light" : "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLORS[valid]);
    if (persist) storage.set(STORAGE_KEYS.theme, valid);

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      const active = btn.dataset.themeChoice === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };

  JobPrep.refreshAll = function refreshAll() {
    JobPrep.modules.timetable?.render();
    JobPrep.modules.tasks?.render();
    JobPrep.modules.focusTimer?.render();
    JobPrep.modules.mockTests?.render();
    JobPrep.modules.currentAffairs?.render();
    JobPrep.modules.revision?.render();
    JobPrep.modules.flashcards?.render();
    JobPrep.modules.weakAreas?.render();
    JobPrep.modules.analytics?.render();
    JobPrep.modules.resources?.render();
    JobPrep.modules.courseVideos?.render();
    JobPrep.modules.myExams?.render();
    JobPrep.modules.examCalendar?.render();
    JobPrep.modules.roadmap180?.render();
    JobPrep.modules.gkHub?.render();
    JobPrep.modules.pwaOffline?.render();
    JobPrep.modules.govtJobs?.render();
    JobPrep.modules.scholarships?.render();
    JobPrep.modules.dashboard?.render();
    JobPrep.modules.consistencyEngine?.render();
    JobPrep.modules.performanceAnalysis?.render();
    JobPrep.modules.conceptMastery?.render();
    JobPrep.modules.revisionIntelligence?.render();
    JobPrep.modules.readinessEngine?.render();
    JobPrep.modules.recommendationEngine?.render();
    JobPrep.modules.studyPlanner?.render();
    JobPrep.modules.examCommandCenter?.render();
    JobPrep.modules.smartInsights?.render();
    JobPrep.modules.achievements?.render();
    JobPrep.modules.studentSuccess?.render();
    JobPrep.modules.community?.render();
    JobPrep.modules.interviewStudio?.render();
    JobPrep.modules.speedMath?.renderStats();
    JobPrep.modules.errorLog?.render();
    JobPrep.modules.studyVault?.render();
    JobPrep.modules.formulaBank?.render();
    JobPrep.modules.studyExtras?.render();
    JobPrep.modules.notificationCenter?.render();
    JobPrep.modules.practiceArena?.render();
    JobPrep.modules.practiceGenerator?.render();
    JobPrep.modules.smartGoals?.render();
    JobPrep.modules.notesWorkspace?.renderList();
    JobPrep.modules.pdfLibrary?.render();
    JobPrep.modules.analyticsReports?.render();
    JobPrep.modules.reportCard?.render();
    JobPrep.modules.helpdesk?.render();
    JobPrep.navigation?.updateBadges();
    JobPrep.notifications?.updateUI();
  };

  function initSettings() {
    const profile = storage.getJSON(STORAGE_KEYS.profile, { name: "Achiever", examGoal: "SSC CGL • Banking • Railways" });
    const nameIn = document.getElementById("setProfileName");
    const goalIn = document.getElementById("setProfileGoal");
    if (nameIn) nameIn.value = profile.name || "Achiever";
    if (goalIn) goalIn.value = profile.examGoal || "";

    document.getElementById("setProfileForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        name: (nameIn?.value || "Achiever").trim() || "Achiever",
        examGoal: (goalIn?.value || "").trim(),
      };
      storage.setJSON(STORAGE_KEYS.profile, updated);
      JobPrep.sync?.syncAppState({ silent: true });
      JobPrep.emit("data:changed");
      JobPrep.components.showToast("Profile updated!", "success");
    });

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        JobPrep.applyTheme(btn.dataset.themeChoice, true);
        JobPrep.components.showToast(`Theme switched to ${btn.dataset.themeChoice}.`, "info");
      });
    });

    document.getElementById("topbarThemeBtn")?.addEventListener("click", () => {
      const order = ["midnight", "light", "ocean", "sunset", "aurora", "amoled"];
      const current = document.documentElement.getAttribute("data-theme") || "midnight";
      const next = order[(order.indexOf(current) + 1) % order.length];
      JobPrep.applyTheme(next, true);
      JobPrep.components.showToast(`Theme: ${next}`, "info");
    });

    // v25 Personalization Controls (Accent, Layout, Motion, Gamification, Recovery Snapshot)
    document.querySelectorAll("[data-accent-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        JobPrep.applyPersonalization({ accent: btn.dataset.accentChoice }, true);
        JobPrep.components.showToast(`Accent set to ${btn.dataset.accentChoice}.`, "info");
      });
    });
    document.getElementById("setLayoutSelect")?.addEventListener("change", (e) => {
      JobPrep.applyPersonalization({ layout: e.target.value }, true);
      JobPrep.components.showToast(`Sidebar layout: ${e.target.value}`, "info");
    });
    document.getElementById("setMotionSelect")?.addEventListener("change", (e) => {
      JobPrep.applyPersonalization({ motion: e.target.value }, true);
      JobPrep.components.showToast(`Animation level: ${e.target.value}`, "info");
    });
    document.getElementById("setGamificationToggle")?.addEventListener("change", (e) => {
      JobPrep.applyPersonalization({ gamification: e.target.checked }, true);
      JobPrep.components.showToast(`Gamification ${e.target.checked ? "enabled" : "hidden"}.`, "info");
    });

    const restoreSnapBtn = document.getElementById("restoreRecoveryBtn");
    if (restoreSnapBtn) {
      restoreSnapBtn.disabled = !storage.hasRecoverySnapshot();
      restoreSnapBtn.addEventListener("click", async () => {
        const ok = await JobPrep.components.confirmModal({
          title: "Restore Pre-Upgrade Snapshot?",
          message: "This restores your saved examTracker_* data from before the Schema v8 upgrade.",
          confirmLabel: "Restore Snapshot",
        });
        if (!ok) return;
        const res = storage.restoreRecoverySnapshot();
        if (res.ok) {
          JobPrep.emit("data:changed");
          JobPrep.components.showToast(`Restored ${res.count} record(s) from recovery snapshot.`, "success");
        } else {
          JobPrep.components.showToast("No recovery snapshot available.", "warn");
        }
      });
    }

    // Quick Action (+) Popover & Profile Menu Popover
    const closePopovers = () => {
      document.getElementById("quickCreatePopover")?.classList.add("hidden");
      document.getElementById("profileMenuPopover")?.classList.add("hidden");
    };
    document.getElementById("quickCreateBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("profileMenuPopover")?.classList.add("hidden");
      document.getElementById("quickCreatePopover")?.classList.toggle("hidden");
    });
    document.getElementById("profileMenuBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("quickCreatePopover")?.classList.add("hidden");
      document.getElementById("profileMenuPopover")?.classList.toggle("hidden");
    });
    document.getElementById("quickCreatePopover")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-qa-action]");
      if (!btn) return;
      closePopovers();
      const act = btn.dataset.qaAction;
      if (act === "task") { JobPrep.navigation.switchView("tasks"); JobPrep.modules.tasks?.openModalForTask(null); }
      else if (act === "mock") JobPrep.navigation.switchView("mocks");
      else if (act === "card") { JobPrep.navigation.switchView("flashcards"); JobPrep.modules.flashcards?.openModalForCard(null); }
      else if (act === "ca") JobPrep.navigation.switchView("current-affairs");
      else if (act === "focus") { JobPrep.modules.focusTimer?.startWithMinutes(25, "Quick 25m Focus"); JobPrep.navigation.switchView("focus"); }
      else if (act === "paper") JobPrep.modules.studyExtras?.openExamSim();
    });
    document.getElementById("profileMenuPopover")?.addEventListener("click", (e) => {
      const actBtn = e.target.closest("[data-pm-action]");
      if (!actBtn) return;
      closePopovers();
      const act = actBtn.dataset.pmAction;
      if (act === "sync") JobPrep.sync?.syncAllData();
      else if (act === "export") JobPrep.sync?.exportJSON();
      else if (act === "print") window.print();
      else JobPrep.navigation.switchView(act);
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".menu-popover-wrap")) closePopovers();
    });

    // Auto-Dark / Scheduled Theme (Daylight 07:00–19:00, Midnight 19:00–07:00)
    const autoThemeToggle = document.getElementById("setAutoThemeToggle");
    const applyScheduledTheme = () => {
      if (storage.get(STORAGE_KEYS.autoTheme) !== "1") return;
      const hr = new Date().getHours();
      JobPrep.applyTheme(hr >= 7 && hr < 19 ? "light" : "midnight", false);
    };
    if (autoThemeToggle) {
      autoThemeToggle.checked = storage.get(STORAGE_KEYS.autoTheme) === "1";
      autoThemeToggle.addEventListener("change", () => {
        storage.set(STORAGE_KEYS.autoTheme, autoThemeToggle.checked ? "1" : "0");
        if (autoThemeToggle.checked) applyScheduledTheme();
        JobPrep.components.showToast(`Auto day/night theme ${autoThemeToggle.checked ? "enabled" : "off"}.`, "info");
      });
    }
    applyScheduledTheme();
    window.setInterval(applyScheduledTheme, 60000);

    // First-Run Onboarding Setup
    const openOnboarding = () => JobPrep.components.openModal("onboardingModal");
    document.getElementById("rerunOnboardingBtn")?.addEventListener("click", openOnboarding);
    document.getElementById("onboardingForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("obNameInput").value.trim() || "Achiever";
      const exam = document.getElementById("obExamSelect").value;
      const examDate = document.getElementById("obDateInput").value;
      storage.setJSON(STORAGE_KEYS.profile, { name, examGoal: exam });
      if (examDate) {
        const exams = JobPrep.modules.dashboard?.getExams() || [];
        exams.unshift({ id: JobPrep.utils.uid("exam"), name: exam, date: examDate });
        storage.setJSON(STORAGE_KEYS.exams, exams.slice(0, 6));
      }
      storage.set(STORAGE_KEYS.onboarded, "1");
      JobPrep.components.closeModal("onboardingModal");
      JobPrep.emit("data:changed");
      JobPrep.components.showToast(`Welcome aboard, ${name}! Workspace ready.`, "success");
    });
    if (!storage.get(STORAGE_KEYS.onboarded) && !storage.get(STORAGE_KEYS.profile)) {
      window.setTimeout(openOnboarding, 650);
    }
  }

  function initShortcuts() {
    document.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(tag);

      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => m.classList.add("hidden"));
        JobPrep.modules.focusTimer?.closeZen();
        JobPrep.modules.studyExtras?.closeExamSim();
        JobPrep.modules.notificationCenter?.close();
        document.getElementById("quickCreatePopover")?.classList.add("hidden");
        document.getElementById("profileMenuPopover")?.classList.add("hidden");
        JobPrep.notifications?.dismissAlert();
        JobPrep.navigation?.closeDrawer(true);
        return;
      }

      if (typing) return;

      if (e.code === "Space" && JobPrep.navigation.activeView === "focus") {
        e.preventDefault();
        JobPrep.modules.focusTimer?.toggle();
      }

      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const zen = document.getElementById("zenOverlay");
        if (zen && zen.classList.contains("hidden")) JobPrep.modules.focusTimer?.openZen();
        else JobPrep.modules.focusTimer?.closeZen();
      }
    });
  }

  function initPWA() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        const showUpdateToast = () => {
          const box = document.getElementById("toastContainer");
          if (!box || document.getElementById("pwaUpdateToast")) return;
          const t = document.createElement("div");
          t.className = "toast is-success";
          t.id = "pwaUpdateToast";
          t.innerHTML = `<span class="toast-dot"></span><span>New Job Prep update ready!</span><button type="button" class="btn btn-primary btn-sm" id="pwaReloadBtn" style="margin-left:auto;">Reload</button>`;
          box.appendChild(t);
          document.getElementById("pwaReloadBtn")?.addEventListener("click", () => window.location.reload());
        };
        if (reg.waiting) showUpdateToast();
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdateToast();
          });
        });
      }).catch(() => {});
    }
    let deferredPrompt = null;
    const installBtn = document.getElementById("pwaInstallBtn");
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn?.classList.remove("hidden");
    });
    installBtn?.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.classList.add("hidden");
    });
  }

  let lastErrorToastAt = 0;
  function initErrorMonitoring() {
    const notifyUser = () => {
      const now = Date.now();
      if (now - lastErrorToastAt < 10000) return;
      lastErrorToastAt = now;
      JobPrep.components?.showToast?.("Something went wrong unexpectedly. Your saved data is safe.", "error");
    };
    window.addEventListener("error", () => notifyUser());
    window.addEventListener("unhandledrejection", () => notifyUser());
  }

  let initialized = false;
  JobPrep.init = function init() {
    if (initialized) return; // Guard against duplicate listener initialization
    initialized = true;

    initErrorMonitoring();
    storage.migrateIfNeeded();
    JobPrep.applyTheme(storage.get(STORAGE_KEYS.theme, "light"), false);
    JobPrep.applyPersonalization(null, false);
    JobPrep.components.initGlassSpotlight();
    JobPrep.components.initModalDismiss();

    // Central reactive refresh on any mutation across modules
    JobPrep.on("data:changed", () => JobPrep.refreshAll());

    JobPrep.modules.timetable?.init();
    JobPrep.modules.tasks?.init();
    JobPrep.modules.focusTimer?.init();
    JobPrep.modules.mockTests?.init();
    JobPrep.modules.currentAffairs?.init();
    JobPrep.modules.revision?.init();
    JobPrep.modules.flashcards?.init();
    JobPrep.modules.weakAreas?.init();
    JobPrep.modules.analytics?.init();
    JobPrep.modules.resources?.init();
    JobPrep.modules.courseVideos?.init();
    JobPrep.modules.myExams?.init();
    JobPrep.modules.examCalendar?.init();
    JobPrep.modules.roadmap180?.init();
    JobPrep.modules.gkHub?.init();
    JobPrep.modules.pwaOffline?.init();
    JobPrep.modules.govtJobs?.init();
    JobPrep.modules.scholarships?.init();
    JobPrep.modules.dashboard?.init();
    JobPrep.modules.consistencyEngine?.init();
    JobPrep.modules.performanceAnalysis?.init();
    JobPrep.modules.conceptMastery?.init();
    JobPrep.modules.revisionIntelligence?.init();
    JobPrep.modules.readinessEngine?.init();
    JobPrep.modules.recommendationEngine?.init();
    JobPrep.modules.studyPlanner?.init();
    JobPrep.modules.examCommandCenter?.init();
    JobPrep.modules.smartInsights?.init();
    JobPrep.modules.achievements?.init();
    JobPrep.modules.studentSuccess?.init();
    JobPrep.modules.community?.init();
    JobPrep.modules.interviewStudio?.init();
    JobPrep.modules.speedMath?.init();
    JobPrep.modules.errorLog?.init();
    JobPrep.modules.cbtQuiz?.init();
    JobPrep.modules.commandPalette?.init();
    JobPrep.modules.studyVault?.init();
    JobPrep.modules.formulaBank?.init();
    JobPrep.modules.studyExtras?.init();
    JobPrep.modules.studyMentor?.init();
    JobPrep.modules.voiceTutor?.init();
    JobPrep.modules.notificationCenter?.init();
    JobPrep.modules.practiceArena?.init();
    JobPrep.modules.practiceGenerator?.init();
    JobPrep.modules.dashboardCustomizer?.init();
    JobPrep.modules.mockEngine?.init();
    JobPrep.modules.pyqBank?.init();
    JobPrep.modules.wrongNotebook?.init();
    JobPrep.modules.smartGoals?.init();
    JobPrep.modules.notesWorkspace?.init();
    JobPrep.modules.pdfLibrary?.init();
    JobPrep.modules.analyticsReports?.init();
    JobPrep.modules.reportCard?.init();
    JobPrep.modules.helpdesk?.init();
    document.getElementById("printWeeklyBtn")?.addEventListener("click", () => window.print());

    JobPrep.notifications?.init();
    JobPrep.sync?.init();
    JobPrep.navigation?.init();
    JobPrep.i18n?.init();
    initSettings();
    initShortcuts();
    initPWA();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", JobPrep.init);
  } else {
    JobPrep.init();
  }
})();
