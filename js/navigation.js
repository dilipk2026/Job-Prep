/**
 * js/navigation.js — 12-Section Router, Collapsible Sidebar, Drawer & Global Search
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;

  const VIEW_ALIASES = {
    todo: "tasks",
    ca: "current-affairs",
  };

  const SECTION_META = [
    { id: "dashboard", label: "Dashboard" },
    { id: "timetable", label: "My Timetable" },
    { id: "tasks", label: "Study Tasks" },
    { id: "focus", label: "Focus Studio" },
    { id: "mocks", label: "Mock Tests" },
    { id: "current-affairs", label: "Current Affairs" },
    { id: "flashcards", label: "Flashcards" },
    { id: "revision", label: "Revision Hub" },
    { id: "weak-areas", label: "Weak Areas" },
    { id: "analytics", label: "Analytics" },
    { id: "resources", label: "Resources" },
    { id: "command-center", label: "Exam Command" },
    { id: "settings", label: "Settings" },
  ];

  const navigation = {
    activeView: "dashboard",

    resolveView(name) {
      const clean = VIEW_ALIASES[name] || name || "dashboard";
      return SECTION_META.some((s) => s.id === clean) ? clean : "dashboard";
    },

    switchView(viewName) {
      const target = this.resolveView(viewName);
      this.activeView = target;

      document.querySelectorAll(".view-section").forEach((sec) => {
        sec.classList.toggle("is-active", sec.dataset.section === target);
      });

      document.querySelectorAll(".nav-item[data-view], .mbnav-btn[data-view]").forEach((btn) => {
        const active = btn.dataset.view === target;
        btn.classList.toggle("is-active", active);
        if (btn.classList.contains("nav-item")) btn.setAttribute("aria-current", active ? "page" : "false");
      });

      document.body.classList.remove("mobile-drawer-open");
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Refresh view-specific dynamic elements
      if (target === "analytics" && JobPrep.modules.analytics) JobPrep.modules.analytics.render();
      if (target === "weak-areas" && JobPrep.modules.weakAreas) JobPrep.modules.weakAreas.render();
      if (target === "flashcards" && JobPrep.modules.flashcards) JobPrep.modules.flashcards.render();
      if (target === "revision" && JobPrep.modules.revision) JobPrep.modules.revision.render();
      if (target === "mocks" && JobPrep.modules.mockTests) JobPrep.modules.mockTests.render();
      if (target === "current-affairs" && JobPrep.modules.currentAffairs) JobPrep.modules.currentAffairs.render();
      if (target === "resources" && JobPrep.modules.resources) JobPrep.modules.resources.render();
      if (target === "dashboard") {
        JobPrep.modules.dashboard?.render();
        JobPrep.modules.readinessEngine?.render();
        JobPrep.modules.smartInsights?.render();
        JobPrep.modules.recommendationEngine?.render();
      }
      if (target === "command-center") JobPrep.modules.examCommandCenter?.render();
    },

    updateBadges() {
      const todayISO = JobPrep.utils.date.formatDateISO(new Date());
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []);
      const pending = Array.isArray(tasks) ? tasks.filter((t) => t && !t.completed).length : 0;
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []);
      const ca = storage.getJSON(STORAGE_KEYS.currentAffairs, []);
      const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;

      const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
      };
      set("navBadgeTasks", pending);
      set("navBadgeMocks", Array.isArray(mocks) ? mocks.length : 0);
      set("navBadgeCA", Array.isArray(ca) ? ca.length : 0);
      set("navBadgeDue", due);
    },

    initSearch() {
      const input = document.getElementById("globalSearchInput");
      const box = document.getElementById("searchResultsBox");
      if (!input || !box) return;
      const esc = JobPrep.utils.escapeHtml;

      const runSearch = () => {
        const q = input.value.trim().toLowerCase();
        if (!q) {
          box.classList.add("hidden");
          return;
        }
        const results = [];

        SECTION_META.forEach((s) => {
          if (s.label.toLowerCase().includes(q)) {
            results.push({ title: s.label, meta: "Section", view: s.id });
          }
        });

        const todayISO = JobPrep.utils.date.formatDateISO(new Date());
        (storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []) || []).forEach((t) => {
          if (t && String(t.text).toLowerCase().includes(q)) {
            results.push({ title: t.text, meta: "Task", view: "tasks" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.mocks, []) || []).forEach((m) => {
          if (m && `${m.exam} ${m.testName} ${m.weakSection}`.toLowerCase().includes(q)) {
            results.push({ title: `${m.exam} — ${m.testName}`, meta: "Mock", view: "mocks" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).forEach((c) => {
          if (c && `${c.headline} ${c.category} ${c.keyFact}`.toLowerCase().includes(q)) {
            results.push({ title: c.headline, meta: "Current Affairs", view: "current-affairs" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((s) => {
          if (s && `${s.front} ${s.subject}`.toLowerCase().includes(q)) {
            results.push({ title: s.front.slice(0, 64), meta: "Flashcard/SRS", view: "flashcards" });
          }
        });

        if (results.length === 0) {
          box.innerHTML = `<div class="search-result-item"><span class="text-muted">No matches for "${esc(q)}"</span></div>`;
        } else {
          box.innerHTML = results
            .slice(0, 10)
            .map(
              (r) => `
              <button type="button" class="search-result-item" data-search-view="${esc(r.view)}">
                <span>${esc(r.title)}</span>
                <span class="search-result-meta">${esc(r.meta)}</span>
              </button>`
            )
            .join("");
        }
        box.classList.remove("hidden");
      };

      input.addEventListener("input", JobPrep.utils.debounce(runSearch, 120));
      input.addEventListener("focus", runSearch);
      box.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-search-view]");
        if (!btn) return;
        this.switchView(btn.dataset.searchView);
        input.value = "";
        box.classList.add("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".global-search-wrap")) box.classList.add("hidden");
      });
    },

    init() {
      // Restore desktop collapse preference
      if (storage.get(STORAGE_KEYS.sidebarCollapsed) === "1") {
        document.body.classList.add("sidebar-collapsed");
      }

      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.addEventListener("click", () => this.switchView(btn.dataset.view));
      });

      document.getElementById("sidebarCollapseBtn")?.addEventListener("click", () => {
        const collapsed = document.body.classList.toggle("sidebar-collapsed");
        storage.set(STORAGE_KEYS.sidebarCollapsed, collapsed ? "1" : "0");
      });

      document.getElementById("mobileMenuBtn")?.addEventListener("click", () => {
        document.body.classList.toggle("mobile-drawer-open");
      });
      document.getElementById("mbnavMoreBtn")?.addEventListener("click", () => {
        document.body.classList.toggle("mobile-drawer-open");
      });

      document.getElementById("sidebarBackdrop")?.addEventListener("click", () => {
        document.body.classList.remove("mobile-drawer-open");
      });

      this.initSearch();
      this.updateBadges();
    },
  };

  JobPrep.navigation = navigation;
})();
