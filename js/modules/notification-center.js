/**
 * js/modules/notification-center.js — Floating Glass Exam Notification Center
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PREFS_KEY = "examTracker_notifPrefs_v20";
  let activeCat = "all";

  function loadPrefs() {
    const raw = storage.getJSON(PREFS_KEY, null);
    return raw && typeof raw === "object"
      ? { quietEnabled: Boolean(raw.quietEnabled), quietStart: raw.quietStart || "22:00", quietEnd: raw.quietEnd || "07:00", lang: raw.lang || "English" }
      : { quietEnabled: true, quietStart: "22:00", quietEnd: "07:00", lang: "English" };
  }

  function isQuietHoursNow(prefs) {
    if (!prefs || !prefs.quietEnabled) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const parseHM = (s, fb) => {
      const m = String(s || fb).match(/^(\d{1,2}):(\d{2})$/);
      return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
    };
    const start = parseHM(prefs.quietStart, "22:00");
    const end = parseHM(prefs.quietEnd, "07:00");
    return start > end ? (cur >= start || cur < end) : (cur >= start && cur < end);
  }

  const notificationCenter = {
    getPrefs: loadPrefs,
    isQuietNow: () => isQuietHoursNow(loadPrefs()),

    getDismissed() {
      const list = storage.getJSON(STORAGE_KEYS.notifDismissedList, []);
      return Array.isArray(list) ? list : [];
    },

    collectAlerts() {
      const dismissed = new Set(this.getDismissed());
      const alerts = [];

      const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
      if (due > 0) {
        const lang = loadPrefs().lang;
        const t = lang === "Hindi"
          ? `${due} रिविज़न कार्ड बाकी हैं`
          : (lang === "Hinglish" ? `Aaj ${due} SRS revision cards pending hain!` : `${due} SRS Card(s) Due`);
        alerts.push({ id: `srs_${due}`, cat: "revision", level: "high", title: t, meta: "1–3–7–21 Revision Hub", view: "revision" });
      }

      const overdue = JobPrep.modules.tasks ? JobPrep.modules.tasks.getOverdueCount() : 0;
      if (overdue > 0) {
        alerts.push({ id: `tasks_${overdue}`, cat: "tasks", level: "warn", title: `${overdue} Overdue Task(s)`, meta: "Review in Tasks", view: "tasks" });
      }

      // Real Course in-progress reminder
      const watching = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).filter((v) => v && v.status === "Watching").length;
      if (watching > 0) {
        alerts.push({ id: `course_watch_${watching}`, cat: "courses", level: "info", title: `${watching} Course(s) In Progress`, meta: "Continue in Free Courses", view: "videos" });
      }

      // Real weekly mock reminder (only when 0 mocks logged in last 7 days)
      const weekAgo = utils.date.offsetDateISO(-7);
      const recentMocks = (storage.getJSON(STORAGE_KEYS.mocks, []) || []).filter((m) => m && m.date >= weekAgo).length;
      if (recentMocks === 0) {
        alerts.push({ id: `mock_weekly_${utils.date.formatDateISO(new Date())}`, cat: "exams", level: "info", title: "Weekly Mock Test Reminder", meta: "No mocks logged in last 7 days", view: "mocks" });
      }

      (JobPrep.modules.dashboard?.getExams() || []).forEach((ex) => {
        const d = utils.date.daysUntil(ex.date);
        if (d >= 0 && d <= 30) {
          alerts.push({
            id: `exam_${ex.id}_${d}`,
            cat: "exams",
            level: d <= 7 ? "high" : "warn",
            title: `${ex.name}: ${d === 0 ? "TODAY" : `${d}d left`}`,
            meta: `Target date ${ex.date}`,
            view: "intelligence",
          });
        }
      });

      // Application Deadline & Admit Card reminders from Exam Intelligence
      const recMap = storage.getJSON(STORAGE_KEYS.examRecords, {}) || {};
      Object.entries(recMap).forEach(([examName, rec]) => {
        if (!rec || typeof rec !== "object") return;
        if (rec.appDeadline) {
          const dd = utils.date.daysUntil(rec.appDeadline);
          if (dd >= 0 && dd <= 14) {
            alerts.push({ id: `deadline_${examName}_${dd}`, cat: "exams", level: dd <= 3 ? "high" : "warn", title: `${examName} Deadline: ${dd === 0 ? "TODAY" : `${dd}d left`}`, meta: `Application closes ${rec.appDeadline}`, view: "intelligence" });
          }
        }
        if (rec.admitDate) {
          const ad = utils.date.daysUntil(rec.admitDate);
          if (ad >= 0 && ad <= 14) {
            alerts.push({ id: `admit_${examName}_${ad}`, cat: "exams", level: "info", title: `${examName} Admit Card: ${ad === 0 ? "TODAY" : `in ${ad}d`}`, meta: `Expected ${rec.admitDate}`, view: "intelligence" });
          }
        }
      });

      const alarm = JobPrep.notifications?.getAlarm?.();
      if (alarm && alarm.enabled) {
        alerts.push({ id: `alarm_${alarm.time}`, cat: "tasks", level: "info", title: `Daily Alarm Active`, meta: `Scheduled at ${alarm.time}`, view: "settings" });
      }

      const unreadCA = (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).filter((c) => c && !c.read).length;
      if (unreadCA > 0) {
        alerts.push({ id: `ca_${unreadCA}`, cat: "courses", level: "info", title: `${unreadCA} Unread Current Affairs`, meta: "Daily Digest", view: "current-affairs" });
      }

      // Real Recruitment Notice closing-date alerts (from Govt Jobs tracker)
      (storage.getJSON("examTracker_jobTracker_v21", []) || []).forEach((j) => {
        if (!j || !j.lastDate || j.status === "Applied" || j.status === "Not Interested") return;
        const dd = utils.date.daysUntil(j.lastDate);
        if (dd >= 0 && dd <= 7) {
          alerts.push({
            id: `job_${j.id}_${dd}`,
            cat: "exams",
            level: dd <= 2 ? "high" : "warn",
            title: `${j.title}: ${dd === 0 ? "CLOSES TODAY" : `Closes in ${dd}d`}`,
            meta: `${j.category || "Govt Job"} • Official tracker`,
            view: "resources",
          });
        }
      });

      // Real Personal Success Goal deadline alerts
      (storage.getJSON("examTracker_successGoals_v22", []) || []).forEach((g) => {
        if (!g || !g.deadline || Number(g.cur) >= Number(g.target)) return;
        const gd = utils.date.daysUntil(g.deadline);
        if (gd >= 0 && gd <= 3) {
          alerts.push({
            id: `goal_${g.id}_${gd}`,
            cat: "tasks",
            level: gd === 0 ? "high" : "warn",
            title: `Goal Due: ${g.title}`,
            meta: `${g.cur || 0}/${g.target || 1} • ${gd === 0 ? "Due today" : `${gd}d left`}`,
            view: "success",
          });
        }
      });

      return alerts.filter((a) => !dismissed.has(a.id));
    },

    render() {
      const listEl = document.getElementById("notifPopoverList");
      const dot = document.getElementById("topbarNotifDot");
      const countEl = document.getElementById("notifCountBadge");
      const allAlerts = this.collectAlerts();
      const prefs = loadPrefs();
      const quiet = isQuietHoursNow(prefs);

      if (dot) dot.classList.toggle("hidden", allAlerts.length === 0 || quiet);
      if (countEl) countEl.textContent = String(allAlerts.length);

      if (!listEl) return;
      const shown = activeCat === "all" ? allAlerts : allAlerts.filter((a) => a.cat === activeCat);
      const barHtml = `
        <div style="display:flex;gap:5px;flex-wrap:wrap;padding:6px 4px 10px;border-bottom:1px solid var(--border-subtle);margin-bottom:8px;">
          ${["all", "revision", "tasks", "exams", "courses"].map((c) => `<button type="button" class="chip ${activeCat === c ? "is-active" : ""}" style="padding:3px 9px;font-size:0.7rem;" data-notif-cat="${c}">${c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}</button>`).join("")}
          <select id="notifLangSelect" class="select" style="width:auto;min-height:24px;padding:2px 6px;font-size:0.7rem;margin-left:auto;" aria-label="Notification language">
            ${["English", "Hindi", "Hinglish"].map((l) => `<option value="${l}" ${prefs.lang === l ? "selected" : ""}>${l}</option>`).join("")}
          </select>
        </div>
        ${quiet ? `<div class="field-hint" style="padding:0 4px 8px;">🌙 Quiet hours active (${esc(prefs.quietStart)}–${esc(prefs.quietEnd)}) — non-critical badges muted.</div>` : ""}`;

      if (shown.length === 0) {
        listEl.innerHTML = `${barHtml}<div class="empty-state" style="padding:18px;">You're all caught up — no pending alerts!</div>`;
        return;
      }

      listEl.innerHTML = barHtml + shown
        .map(
          (a) => `
          <div class="notif-item is-${a.level}">
            <button type="button" style="text-align:left;flex:1;min-width:0;" data-notif-go="${esc(a.view)}">
              <div style="font-weight:650;color:var(--text-primary);">${esc(a.title)}</div>
              <div class="field-hint">${esc(a.meta)}</div>
            </button>
            <button type="button" class="icon-btn" style="width:26px;height:26px;" data-notif-dismiss="${esc(a.id)}" title="Dismiss">✕</button>
          </div>`
        )
        .join("");
    },

    toggle() {
      const pop = document.getElementById("notifPopover");
      if (!pop) return;
      this.render();
      pop.classList.toggle("hidden");
    },

    close() {
      document.getElementById("notifPopover")?.classList.add("hidden");
    },

    init() {
      this.render();

      document.getElementById("topbarNotifBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggle();
      });

      document.getElementById("notifClearAllBtn")?.addEventListener("click", () => {
        const ids = this.collectAlerts().map((a) => a.id);
        storage.setJSON(STORAGE_KEYS.notifDismissedList, [...new Set([...this.getDismissed(), ...ids])].slice(-80));
        this.render();
      });

      document.getElementById("notifPopoverList")?.addEventListener("change", (e) => {
        if (e.target.id === "notifLangSelect") {
          const cur = loadPrefs();
          storage.setJSON(PREFS_KEY, { ...cur, lang: e.target.value || "English" });
          this.render();
        }
      });

      document.getElementById("notifPopoverList")?.addEventListener("click", (e) => {
        const catBtn = e.target.closest("[data-notif-cat]");
        if (catBtn) {
          activeCat = catBtn.dataset.notifCat;
          this.render();
          return;
        }
        const dis = e.target.closest("[data-notif-dismiss]");
        if (dis) {
          const list = this.getDismissed();
          list.push(dis.dataset.notifDismiss);
          storage.setJSON(STORAGE_KEYS.notifDismissedList, list.slice(-80));
          this.render();
          return;
        }
        const go = e.target.closest("[data-notif-go]");
        if (go) {
          this.close();
          JobPrep.navigation.switchView(go.dataset.notifGo);
        }
      });

      document.addEventListener("click", (e) => {
        if (!e.target.closest(".notif-wrap")) this.close();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.notificationCenter = notificationCenter;
})();
