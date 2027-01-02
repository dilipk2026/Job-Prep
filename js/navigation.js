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
    "weak-areas": "intelligence",
    "command-center": "intelligence",
    "course-videos": "videos",
    "free-courses": "videos",
    video: "videos",
    "my-exams": "exams",
    "student-success": "success",
    journey: "success",
    stories: "success",
    forum: "community",
    doubts: "community",
    groups: "community",
    gd: "interview",
    "mock-interview": "interview",
    pyq: "practice",
  };

  const SECTION_META = [
    { id: "dashboard", label: "Dashboard" },
    { id: "exams", label: "My Exams" },
    { id: "success", label: "Success Journey" },
    { id: "intelligence", label: "Exam Intelligence" },
    { id: "analytics", label: "Analytics" },
    { id: "planner", label: "Study Planner" },
    { id: "timetable", label: "Timetable" },
    { id: "tasks", label: "Tasks" },
    { id: "focus", label: "Focus Studio" },
    { id: "practice", label: "Practice Arena" },
    { id: "speed-math", label: "Speed Math" },
    { id: "mocks", label: "Mock Tests" },
    { id: "current-affairs", label: "Current Affairs" },
    { id: "flashcards", label: "Flashcards" },
    { id: "revision", label: "Revision Hub" },
    { id: "vault", label: "Knowledge Vault" },
    { id: "mentor", label: "AI Study Mentor" },
    { id: "community", label: "Community" },
    { id: "interview", label: "Interview Prep" },
    { id: "videos", label: "Free Courses" },
    { id: "resources", label: "Resources" },
    { id: "settings", label: "Settings" },
  ];

  const navigation = {
    activeView: "dashboard",
    _initialized: false,
    _drawerMedia: null,

    isDrawerOpen() {
      return document.body.classList.contains("mobile-drawer-open");
    },

    syncDrawerAria() {
      const open = this.isDrawerOpen();
      const isDrawerViewport = this._drawerMedia ? this._drawerMedia.matches : window.innerWidth <= 1024;
      const menuBtn = document.getElementById("mobileMenuBtn");
      const moreBtn = document.getElementById("mbnavMoreBtn");
      const sidebar = document.getElementById("sidebar");
      const backdrop = document.getElementById("sidebarBackdrop");

      if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      }
      if (moreBtn) {
        moreBtn.setAttribute("aria-expanded", String(open));
      }
      if (sidebar) {
        if (isDrawerViewport) sidebar.setAttribute("aria-hidden", String(!open));
        else sidebar.removeAttribute("aria-hidden");
      }
      if (backdrop) {
        backdrop.setAttribute("aria-hidden", String(!open));
      }
    },

    setDrawerOpen(open, restoreFocus = false) {
      const next = Boolean(open);
      document.documentElement.classList.toggle("mobile-drawer-open", next);
      document.body.classList.toggle("mobile-drawer-open", next);
      this.syncDrawerAria();

      if (next) {
        const closeBtn = document.getElementById("sidebarCloseBtn");
        if (closeBtn && typeof closeBtn.focus === "function") {
          window.requestAnimationFrame(() => closeBtn.focus({ preventScroll: true }));
        }
      } else if (restoreFocus) {
        const menuBtn = document.getElementById("mobileMenuBtn");
        if (menuBtn && typeof menuBtn.focus === "function") {
          menuBtn.focus({ preventScroll: true });
        }
      }
    },

    openDrawer() {
      this.setDrawerOpen(true, false);
    },

    closeDrawer(restoreFocus = false) {
      if (!this.isDrawerOpen()) {
        this.syncDrawerAria();
        return;
      }
      this.setDrawerOpen(false, restoreFocus);
    },

    toggleDrawer() {
      this.setDrawerOpen(!this.isDrawerOpen(), this.isDrawerOpen());
    },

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

      this.closeDrawer(false);
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Refresh view-specific dynamic elements
      if (target === "analytics") {
        JobPrep.modules.analytics?.render();
        JobPrep.modules.reportCard?.render();
      }
      if (target === "intelligence") {
        JobPrep.modules.weakAreas?.render();
        JobPrep.modules.performanceAnalysis?.render();
        JobPrep.modules.conceptMastery?.render();
        JobPrep.modules.examCommandCenter?.render();
        JobPrep.modules.errorLog?.render();
      }
      if (target === "planner") {
        JobPrep.modules.studyPlanner?.render();
        JobPrep.modules.roadmap180?.render();
      }
      if (target === "exams") {
        JobPrep.modules.myExams?.render();
        JobPrep.modules.examCalendar?.render();
      }
      if (target === "success") JobPrep.modules.studentSuccess?.render();
      if (target === "community") JobPrep.modules.community?.render();
      if (target === "interview") JobPrep.modules.interviewStudio?.render();
      if (target === "speed-math") JobPrep.modules.speedMath?.renderStats();
      if (target === "practice") JobPrep.modules.practiceArena?.render();
      if (target === "vault") {
        JobPrep.modules.studyVault?.render();
        JobPrep.modules.studyExtras?.renderMnemonics();
      }
      if (target === "flashcards" && JobPrep.modules.flashcards) JobPrep.modules.flashcards.render();
      if (target === "revision" && JobPrep.modules.revision) JobPrep.modules.revision.render();
      if (target === "mocks" && JobPrep.modules.mockTests) JobPrep.modules.mockTests.render();
      if (target === "current-affairs" && JobPrep.modules.currentAffairs) JobPrep.modules.currentAffairs.render();
      if (target === "videos" && JobPrep.modules.courseVideos) JobPrep.modules.courseVideos.render();
      if (target === "resources" && JobPrep.modules.resources) JobPrep.modules.resources.render();
      if (target === "dashboard") {
        JobPrep.modules.dashboard?.render();
        JobPrep.modules.readinessEngine?.render();
        JobPrep.modules.smartInsights?.render();
        JobPrep.modules.recommendationEngine?.render();
      }
    },

    updateBadges() {
      const todayISO = JobPrep.utils.date.formatDateISO(new Date());
      const tasks = storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []);
      const pending = Array.isArray(tasks) ? tasks.filter((t) => t && !t.completed).length : 0;
      const mocks = storage.getJSON(STORAGE_KEYS.mocks, []);
      const ca = storage.getJSON(STORAGE_KEYS.currentAffairs, []);
      const videos = storage.getJSON(STORAGE_KEYS.courseVideos, []);
      const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;

      const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
      };
      set("navBadgeTasks", pending);
      set("navBadgeMocks", Array.isArray(mocks) ? mocks.length : 0);
      set("navBadgeCA", Array.isArray(ca) ? ca.length : 0);
      set("navBadgeVideos", Array.isArray(videos) ? videos.length : 0);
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
        const tokens = JobPrep.i18n?.expandQueryTokens ? JobPrep.i18n.expandQueryTokens(q) : [q];
        const matches = (txt) => {
          const hay = String(txt || "").toLowerCase();
          return tokens.some((tok) => hay.includes(tok));
        };
        const results = [];

        SECTION_META.forEach((s) => {
          if (matches(s.label)) {
            results.push({ title: s.label, meta: "Section", view: s.id });
          }
        });

        const todayISO = JobPrep.utils.date.formatDateISO(new Date());
        (storage.getJSON(`${STORAGE_KEYS.tasksPrefix}${todayISO}`, []) || []).forEach((t) => {
          if (t && matches(t.text)) {
            results.push({ title: t.text, meta: "Task", view: "tasks" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.mocks, []) || []).forEach((m) => {
          if (m && matches(`${m.exam} ${m.testName} ${m.weakSection}`)) {
            results.push({ title: `${m.exam} — ${m.testName}`, meta: "Mock", view: "mocks" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).forEach((c) => {
          if (c && matches(`${c.headline} ${c.category} ${c.keyFact}`)) {
            results.push({ title: c.headline, meta: "Current Affairs", view: "current-affairs" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((s) => {
          if (s && matches(`${s.front} ${s.subject}`)) {
            results.push({ title: s.front.slice(0, 64), meta: "Flashcard/SRS", view: "flashcards" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.pyqBank, []) || []).forEach((p) => {
          if (p && matches(`${p.question} ${p.topic} ${p.subject} ${p.exam}`)) {
            results.push({ title: String(p.question).slice(0, 64), meta: "PYQ Bank", view: "practice" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.wrongNotebook, []) || []).forEach((w) => {
          if (w && matches(`${w.question} ${w.subject} ${w.errorType}`)) {
            results.push({ title: String(w.question).slice(0, 64), meta: "Wrong Notebook", view: "practice" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.cheatSheets, []) || []).forEach((cs) => {
          if (cs && matches(`${cs.title} ${cs.body} ${cs.category}`)) {
            results.push({ title: cs.title, meta: "Vault Note", view: "vault" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.vocab, []) || []).forEach((v) => {
          if (v && matches(`${v.word} ${v.meaning} ${v.root || ""}`)) {
            results.push({ title: `${v.word} — ${String(v.meaning).slice(0, 40)}`, meta: "Vocabulary", view: "vault" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.digitalNotes, []) || []).forEach((n) => {
          if (n && !n.archived && matches(`${n.title} ${n.body} ${n.topic || ""} ${n.tags || ""}`)) {
            results.push({ title: n.title || "Untitled Note", meta: "Digital Note", view: "vault" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.docMetaCache, []) || []).forEach((d) => {
          if (d && matches(`${d.name} ${d.description || ""} ${d.tags || ""} ${d.subject || ""}`)) {
            results.push({ title: d.name, meta: "PDF / Document", view: "vault" });
          }
        });

        (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).forEach((v) => {
          if (v && matches(`${v.title} ${v.subject || ""} ${v.topic || ""} ${v.portal || ""} ${v.exam || ""}`)) {
            results.push({ title: v.title, meta: "Free Course", view: "videos" });
          }
        });

        (JobPrep.modules.myExams?.getExams?.() || []).forEach((ex) => {
          if (ex && matches(`${ex.name} ${ex.category} ${ex.body}`)) {
            results.push({ title: `${ex.name} (${ex.category})`, meta: "My Exams", view: "exams" });
          }
        });

        (storage.getJSON("examTracker_jobTracker_v21", []) || []).forEach((j) => {
          if (j && matches(`${j.title} ${j.category || ""} ${j.notes || ""}`)) {
            results.push({ title: j.title, meta: "Recruitment Notice", view: "resources" });
          }
        });

        (storage.getJSON("examTracker_examAttempts_v22", []) || []).forEach((a) => {
          if (a && matches(`${a.exam} ${a.year || ""} ${a.stage || ""} ${a.notes || ""}`)) {
            results.push({ title: `${a.exam} (${a.year || ""})`, meta: "Exam Attempt", view: "success" });
          }
        });

        (storage.getJSON("examTracker_successPortfolio_v22", []) || []).forEach((p) => {
          if (p && matches(`${p.title} ${p.category || ""} ${p.exam || ""}`)) {
            results.push({ title: p.title, meta: "Milestone", view: "success" });
          }
        });

        (storage.getJSON("examTracker_successGoals_v22", []) || []).forEach((g) => {
          if (g && matches(`${g.title} ${g.type || ""}`)) {
            results.push({ title: g.title, meta: "Personal Goal", view: "success" });
          }
        });

        (storage.getJSON("examTracker_successStories_v22", []) || []).forEach((s) => {
          if (s && matches(`${s.title} ${s.exam || ""} ${s.strategy || ""}`)) {
            results.push({ title: s.title, meta: "Story Draft", view: "success" });
          }
        });

        (JobPrep.i18n?.getGlossary?.() || []).forEach((gl) => {
          if (gl && matches(`${gl.en} ${gl.hi} ${gl.hinglish} ${gl.cat}`)) {
            results.push({ title: `${gl.en} / ${gl.hi}`, meta: "Glossary", view: "resources" });
          }
        });

        (storage.getJSON("examTracker_doubtDrafts_v23", []) || []).forEach((d) => {
          if (d && !d.hidden && matches(`${d.title} ${d.body || ""} ${d.exam || ""} ${d.subject || ""}`)) {
            results.push({ title: d.title, meta: "Doubt Draft", view: "community" });
          }
        });

        if (results.length === 0) {
          box.innerHTML = `<div class="search-result-item"><span class="text-muted">No matches for "${esc(q)}"</span></div>`;
        } else {
          box.innerHTML = results
            .slice(0, 14)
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
      if (this._initialized) return; // Prevent duplicate event listeners
      this._initialized = true;

      // Sync accessible tooltip labels for collapsed desktop sidebar
      document.querySelectorAll(".sidebar .nav-item[data-view]").forEach((btn) => {
        const lbl = btn.querySelector(".nav-label")?.textContent?.trim();
        if (lbl) {
          btn.setAttribute("data-tooltip", lbl);
          if (!btn.getAttribute("title")) btn.setAttribute("title", lbl);
        }
      });

      // Restore desktop collapse preference
      if (storage.get(STORAGE_KEYS.sidebarCollapsed) === "1") {
        document.body.classList.add("sidebar-collapsed");
      }

      this._drawerMedia = window.matchMedia ? window.matchMedia("(max-width: 1024px)") : null;
      const onViewportChange = () => {
        if (this._drawerMedia && !this._drawerMedia.matches && this.isDrawerOpen()) {
          this.closeDrawer(false);
        } else {
          this.syncDrawerAria();
        }
      };
      if (this._drawerMedia) {
        if (typeof this._drawerMedia.addEventListener === "function") {
          this._drawerMedia.addEventListener("change", onViewportChange);
        } else if (typeof this._drawerMedia.addListener === "function") {
          this._drawerMedia.addListener(onViewportChange);
        }
      }

      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.addEventListener("click", () => this.switchView(btn.dataset.view));
      });

      document.getElementById("sidebarCollapseBtn")?.addEventListener("click", () => {
        const collapsed = document.body.classList.toggle("sidebar-collapsed");
        storage.set(STORAGE_KEYS.sidebarCollapsed, collapsed ? "1" : "0");
      });

      document.getElementById("mobileMenuBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleDrawer();
      });
      document.getElementById("mbnavMoreBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleDrawer();
      });

      document.getElementById("sidebarBackdrop")?.addEventListener("click", () => {
        this.closeDrawer(true);
      });
      document.getElementById("sidebarCloseBtn")?.addEventListener("click", () => {
        this.closeDrawer(true);
      });

      this.syncDrawerAria();
      this.initSearch();
      this.updateBadges();

      // Deep-link support for PWA home-screen shortcuts & query hashes (e.g. #videos?subject=Mathematics)
      this._hashParams = {};
      const applyHash = () => {
        const raw = String(window.location.hash || "").replace(/^#/, "").trim();
        if (!raw) return;
        const [viewPart, qsPart] = raw.split("?");
        this._hashParams = qsPart ? Object.fromEntries(new URLSearchParams(qsPart).entries()) : {};
        if (viewPart) this.switchView(viewPart.toLowerCase());
      };
      applyHash();
      window.addEventListener("hashchange", applyHash);
    },

    getHashParams() {
      return { ...(this._hashParams || {}) };
    },
  };

  JobPrep.navigation = navigation;
})();
