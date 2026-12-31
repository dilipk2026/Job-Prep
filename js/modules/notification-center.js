/**
 * js/modules/notification-center.js — Floating Glass Exam Notification Center
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const notificationCenter = {
    getDismissed() {
      const list = storage.getJSON(STORAGE_KEYS.notifDismissedList, []);
      return Array.isArray(list) ? list : [];
    },

    collectAlerts() {
      const dismissed = new Set(this.getDismissed());
      const alerts = [];

      const due = JobPrep.modules.revision ? JobPrep.modules.revision.getDueCount() : 0;
      if (due > 0) {
        alerts.push({ id: `srs_${due}`, level: "high", title: `${due} SRS Card(s) Due`, meta: "1–3–7–21 Revision Hub", view: "revision" });
      }

      const overdue = JobPrep.modules.tasks ? JobPrep.modules.tasks.getOverdueCount() : 0;
      if (overdue > 0) {
        alerts.push({ id: `tasks_${overdue}`, level: "warn", title: `${overdue} Overdue Task(s)`, meta: "Review in Tasks", view: "tasks" });
      }

      (JobPrep.modules.dashboard?.getExams() || []).forEach((ex) => {
        const d = utils.date.daysUntil(ex.date);
        if (d >= 0 && d <= 30) {
          alerts.push({
            id: `exam_${ex.id}_${d}`,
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
            alerts.push({ id: `deadline_${examName}_${dd}`, level: dd <= 3 ? "high" : "warn", title: `${examName} Deadline: ${dd === 0 ? "TODAY" : `${dd}d left`}`, meta: `Application closes ${rec.appDeadline}`, view: "intelligence" });
          }
        }
        if (rec.admitDate) {
          const ad = utils.date.daysUntil(rec.admitDate);
          if (ad >= 0 && ad <= 14) {
            alerts.push({ id: `admit_${examName}_${ad}`, level: "info", title: `${examName} Admit Card: ${ad === 0 ? "TODAY" : `in ${ad}d`}`, meta: `Expected ${rec.admitDate}`, view: "intelligence" });
          }
        }
      });

      const alarm = JobPrep.notifications?.getAlarm?.();
      if (alarm && alarm.enabled) {
        alerts.push({ id: `alarm_${alarm.time}`, level: "info", title: `Daily Alarm Active`, meta: `Scheduled at ${alarm.time}`, view: "settings" });
      }

      const unreadCA = (storage.getJSON(STORAGE_KEYS.currentAffairs, []) || []).filter((c) => c && !c.read).length;
      if (unreadCA > 0) {
        alerts.push({ id: `ca_${unreadCA}`, level: "info", title: `${unreadCA} Unread Current Affairs`, meta: "Daily Digest", view: "current-affairs" });
      }

      return alerts.filter((a) => !dismissed.has(a.id));
    },

    render() {
      const listEl = document.getElementById("notifPopoverList");
      const dot = document.getElementById("topbarNotifDot");
      const countEl = document.getElementById("notifCountBadge");
      const alerts = this.collectAlerts();

      if (dot) dot.classList.toggle("hidden", alerts.length === 0);
      if (countEl) countEl.textContent = String(alerts.length);

      if (!listEl) return;
      if (alerts.length === 0) {
        listEl.innerHTML = `<div class="empty-state" style="padding:18px;">You're all caught up — no pending alerts!</div>`;
        return;
      }

      listEl.innerHTML = alerts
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

      document.getElementById("notifPopoverList")?.addEventListener("click", (e) => {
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
