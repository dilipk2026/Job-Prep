/**
 * js/modules/exam-calendar.js — Unified Examination Agenda Calendar,
 * Same-Day / Clustered Conflict Detector & RFC 5545 `.ics` Exporter.
 *
 * Strictly reuses existing stores (`dashboard.getExams()`, `examTracker_jobTracker_v21`,
 * `examTracker_successGoals_v22`). ZERO duplicate databases, ZERO fabricated dates.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  let activeFilter = "all";

  function collectEvents() {
    const events = [];

    // 1. Tracked Exam Dates (from Dashboard / My Exams)
    (JobPrep.modules.dashboard?.getExams?.() || []).forEach((ex) => {
      if (!ex || !ex.date) return;
      events.push({
        id: `exam_${ex.id}`,
        date: ex.date,
        title: ex.name,
        type: "Exam Date",
        badge: "badge-purple",
        meta: "Tracked target exam",
        dateType: "User-Entered",
        view: "dashboard",
      });
    });

    // 2. Recruitment Application Deadlines (from Govt Jobs Tracker)
    (storage.getJSON("examTracker_jobTracker_v21", []) || []).forEach((j) => {
      if (!j || !j.lastDate || j.status === "Not Interested") return;
      events.push({
        id: `job_${j.id}`,
        date: j.lastDate,
        title: `${j.title} (Last Date)`,
        type: "Application Deadline",
        badge: j.status === "Applied" ? "badge-emerald" : "badge-amber",
        meta: `${j.category || "Govt"} • ${j.status || "Interested"}`,
        dateType: j.dateType || "Confirmed",
        view: "resources",
      });
    });

    // 3. Personal Goal Deadlines (from Student Success)
    (storage.getJSON("examTracker_successGoals_v22", []) || []).forEach((g) => {
      if (!g || !g.deadline || Number(g.cur) >= Number(g.target)) return;
      events.push({
        id: `goal_${g.id}`,
        date: g.deadline,
        title: `Goal: ${g.title}`,
        type: "Study Goal",
        badge: "badge-cyan",
        meta: `${g.cur || 0}/${g.target || 1}`,
        dateType: "Personal Target",
        view: "success",
      });
    });

    return events.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }

  function detectConflicts(events) {
    const active = events.filter((e) => e.type !== "Study Goal" && utils.date.daysUntil(e.date) >= 0);
    const byDate = {};
    active.forEach((e) => {
      byDate[e.date] = byDate[e.date] || [];
      byDate[e.date].push(e);
    });
    const alerts = [];
    Object.entries(byDate).forEach(([date, list]) => {
      if (list.length >= 2) {
        alerts.push({ date, level: "Same-Day Conflict", items: list.map((x) => x.title) });
      }
    });
    return alerts;
  }

  function icsEscape(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  }

  function buildIcs(events) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Job-Prep//Exam Calendar//EN",
      "CALSCALE:GREGORIAN",
    ];
    events.forEach((ev) => {
      const d = String(ev.date || "").replace(/-/g, "");
      if (!/^\d{8}$/.test(d)) return;
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${ev.id}@job-prep.local`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART;VALUE=DATE:${d}`);
      lines.push(`SUMMARY:${icsEscape(ev.title)}`);
      lines.push(`DESCRIPTION:${icsEscape(`${ev.type} • ${ev.meta} • ${ev.dateType}`)}`);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  const examCalendar = {
    render() {
      const listEl = document.getElementById("ecAgendaList");
      const conflictEl = document.getElementById("ecConflictBox");
      if (!listEl) return;

      const all = collectEvents();
      const conflicts = detectConflicts(all);

      if (conflictEl) {
        if (!conflicts.length) {
          conflictEl.classList.add("hidden");
          conflictEl.innerHTML = "";
        } else {
          conflictEl.classList.remove("hidden");
          conflictEl.innerHTML = `<strong>Schedule Conflict Warning:</strong> ${conflicts.map((c) => `${esc(c.date)}: ${c.items.map(esc).join(" vs ")}`).join(" • ")}`;
        }
      }

      const shown = all.filter((ev) => activeFilter === "all" || ev.type === activeFilter);
      if (!shown.length) {
        listEl.innerHTML = `<div class="empty-state">No exam dates, recruitment deadlines, or goal dates tracked yet. Add real dates in Dashboard, Resources (Govt Jobs), or Success Journey — zero fake dates are pre-loaded.</div>`;
        return;
      }

      listEl.innerHTML = shown.map((ev) => {
        const d = utils.date.daysUntil(ev.date);
        const cd = d < 0 ? "Expired" : (d === 0 ? "TODAY" : `${d}d left`);
        const cdCls = d < 0 ? "badge-slate" : (d <= 3 ? "badge-rose" : (d <= 14 ? "badge-amber" : "badge-emerald"));
        return `
          <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
            <div class="dash-mini-copy">
              <div class="dash-mini-title">${esc(ev.title)}</div>
              <div class="dash-mini-meta">${esc(ev.date)} • ${esc(ev.meta)} • ${esc(ev.dateType)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge ${ev.badge}">${esc(ev.type)}</span>
              <span class="badge ${cdCls}">${esc(cd)}</span>
              <button type="button" class="btn btn-ghost btn-sm" data-ec-nav="${esc(ev.view)}">Open →</button>
            </div>
          </div>`;
      }).join("");
    },

    init() {
      if (!document.getElementById("myExamsCalendarCard")) return;
      this.render();

      document.getElementById("ecFilterSelect")?.addEventListener("change", (e) => {
        activeFilter = e.target.value || "all";
        this.render();
      });

      document.getElementById("ecExportIcsBtn")?.addEventListener("click", () => {
        const events = collectEvents().filter((ev) => activeFilter === "all" || ev.type === activeFilter);
        if (!events.length) {
          JobPrep.components?.showToast?.("No tracked dates available to export.", "warn");
          return;
        }
        utils.downloadFile("job-prep-exam-calendar.ics", buildIcs(events), "text/calendar;charset=utf-8");
        JobPrep.components?.showToast?.(`Exported ${events.length} event(s) to .ics calendar file!`, "success");
      });

      document.getElementById("ecAgendaList")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-ec-nav]");
        if (btn) JobPrep.navigation?.switchView(btn.dataset.ecNav);
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.examCalendar = examCalendar;
})();
