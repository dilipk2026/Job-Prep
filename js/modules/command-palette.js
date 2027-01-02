/**
 * js/modules/command-palette.js — Ctrl+K / Cmd+K Quick Action & Navigation Launcher
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const esc = JobPrep.utils.escapeHtml;

  const COMMANDS = [
    { label: "Go to Dashboard", tag: "Nav", run: () => JobPrep.navigation.switchView("dashboard") },
    { label: "Go to My Exams (SSC / Railway / Banking / UP)", tag: "Nav", run: () => JobPrep.navigation.switchView("exams") },
    { label: "Go to Success Journey & Portfolio", tag: "Nav", run: () => JobPrep.navigation.switchView("success") },
    { label: "Go to Exam Intelligence", tag: "Nav", run: () => JobPrep.navigation.switchView("intelligence") },
    { label: "Go to Analytics", tag: "Nav", run: () => JobPrep.navigation.switchView("analytics") },
    { label: "Go to Study Planner", tag: "Nav", run: () => JobPrep.navigation.switchView("planner") },
    { label: "Go to Timetable", tag: "Nav", run: () => JobPrep.navigation.switchView("timetable") },
    { label: "Go to Tasks", tag: "Nav", run: () => JobPrep.navigation.switchView("tasks") },
    { label: "Go to Focus Studio", tag: "Nav", run: () => JobPrep.navigation.switchView("focus") },
    { label: "Go to Practice Arena", tag: "Nav", run: () => JobPrep.navigation.switchView("practice") },
    { label: "Go to Speed Math", tag: "Nav", run: () => JobPrep.navigation.switchView("speed-math") },
    { label: "Go to Mock Tests", tag: "Nav", run: () => JobPrep.navigation.switchView("mocks") },
    { label: "Go to Current Affairs", tag: "Nav", run: () => JobPrep.navigation.switchView("current-affairs") },
    { label: "Go to Flashcards", tag: "Nav", run: () => JobPrep.navigation.switchView("flashcards") },
    { label: "Go to Revision Hub (1–3–7–21)", tag: "Nav", run: () => JobPrep.navigation.switchView("revision") },
    { label: "Go to Knowledge Vault", tag: "Nav", run: () => JobPrep.navigation.switchView("vault") },
    { label: "Go to AI Study Mentor", tag: "Nav", run: () => JobPrep.navigation.switchView("mentor") },
    { label: "Go to Community & Doubt Forums", tag: "Nav", run: () => JobPrep.navigation.switchView("community") },
    { label: "Go to Interview Prep Studio", tag: "Nav", run: () => JobPrep.navigation.switchView("interview") },
    { label: "Go to Free Courses & YouTube Library", tag: "Nav", run: () => JobPrep.navigation.switchView("videos") },
    { label: "Go to Resources & Magazines", tag: "Nav", run: () => JobPrep.navigation.switchView("resources") },
    { label: "Go to Settings", tag: "Nav", run: () => JobPrep.navigation.switchView("settings") },
    { label: "Open Owner CMS (admin.html)", tag: "Admin", run: () => { window.location.href = "./admin.html"; } },
    { label: "Start 25m Focus Timer", tag: "Action", run: () => { JobPrep.modules.focusTimer?.startWithMinutes(25, "Quick 25m Focus"); JobPrep.navigation.switchView("focus"); } },
    { label: "Create New Study Task", tag: "Action", run: () => { JobPrep.navigation.switchView("tasks"); JobPrep.modules.tasks?.openModalForTask(null); } },
    { label: "Launch CBT Timed Mini-Quiz", tag: "Action", run: () => JobPrep.modules.cbtQuiz?.launch() },
    { label: "Start Speed Math Drill", tag: "Action", run: () => { JobPrep.navigation.switchView("speed-math"); JobPrep.modules.speedMath?.start(); } },
    { label: "Ask AI Study Mentor", tag: "Action", run: () => JobPrep.navigation.switchView("mentor") },
    { label: "Print Weekly Revision Sheet", tag: "Action", run: () => window.print() },
    { label: "Sync All Data to Google Sheets", tag: "Action", run: () => JobPrep.sync?.syncAllData() },
    { label: "Export JSON Backup", tag: "Action", run: () => JobPrep.sync?.exportJSON() },
    { label: "Switch Theme", tag: "Action", run: () => document.getElementById("topbarThemeBtn")?.click() },
  ];

  const commandPalette = {
    open() {
      const modal = document.getElementById("commandPaletteModal");
      const input = document.getElementById("cmdPaletteInput");
      if (!modal) return;
      modal.classList.remove("hidden");
      if (input) { input.value = ""; input.focus(); }
      this.render("");
    },

    close() {
      document.getElementById("commandPaletteModal")?.classList.add("hidden");
    },

    render(query) {
      const list = document.getElementById("cmdPaletteList");
      if (!list) return;
      const q = String(query || "").trim().toLowerCase();
      const hits = COMMANDS.filter((c) => !q || `${c.label} ${c.tag}`.toLowerCase().includes(q));
      list.innerHTML = hits.length
        ? hits
            .map(
              (c, i) => `
              <button type="button" class="search-result-item" data-cmd-idx="${COMMANDS.indexOf(c)}" style="${i === 0 ? "background:rgba(139,92,246,0.14);" : ""}">
                <span>${esc(c.label)}</span>
                <span class="badge badge-slate">${esc(c.tag)}</span>
              </button>`
            )
            .join("")
        : `<div class="search-result-item"><span class="text-muted">No commands found.</span></div>`;
    },

    init() {
      document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          const modal = document.getElementById("commandPaletteModal");
          if (modal && modal.classList.contains("hidden")) this.open();
          else this.close();
        }
      });

      document.getElementById("topbarCmdBtn")?.addEventListener("click", () => this.open());
      document.getElementById("cmdPaletteInput")?.addEventListener("input", (e) => this.render(e.target.value));
      document.getElementById("cmdPaletteList")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cmd-idx]");
        if (!btn) return;
        const cmd = COMMANDS[Number(btn.dataset.cmdIdx)];
        this.close();
        if (cmd) cmd.run();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.commandPalette = commandPalette;
})();
