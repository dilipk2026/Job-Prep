/**
 * js/utils/date-utils.js — Reliable DST-Safe Date & Interval Utilities
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.utils = JobPrep.utils || {};

  const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  const MONTHS_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  function parseISO(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt;
  }

  const dateUtils = {
    DAYS,

    parseISO,

    isValidISO(iso) {
      return parseISO(iso) !== null;
    },

    getDayName(dateObj = new Date()) {
      const idx = dateObj.getDay(); // 0=Sun..6=Sat
      return DAYS[idx === 0 ? 6 : idx - 1];
    },

    formatDateISO(dateObj = new Date()) {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    },

    formatUTCISO(dateObj) {
      const y = dateObj.getUTCFullYear();
      const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    },

    formatPrettyDate(dateObj = new Date()) {
      return `${dateObj.getDate()} ${MONTHS_SHORT[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
    },

    formatShortTime(dateObj = new Date()) {
      return dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    },

    formatClock(totalSeconds) {
      const clamped = Math.max(0, Math.floor(totalSeconds));
      const h = Math.floor(clamped / 3600);
      const m = Math.floor((clamped % 3600) / 60);
      const s = clamped % 60;
      if (h > 0) {
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },

    formatDurationLabel(minutes) {
      const min = Math.max(0, Math.round(Number(minutes) || 0));
      if (min >= 60) {
        const h = Math.floor(min / 60);
        const rem = min % 60;
        return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
      }
      return `${min}m`;
    },

    getDateForWeekday(targetDayName, refDate = new Date()) {
      const targetIdx = DAYS.indexOf(targetDayName);
      if (targetIdx === -1) return new Date(refDate);
      const currentIdx = refDate.getDay() === 0 ? 6 : refDate.getDay() - 1;
      const out = new Date(refDate);
      out.setHours(12, 0, 0, 0);
      out.setDate(out.getDate() + (targetIdx - currentIdx));
      return out;
    },

    getISOWeekNumber(dateObj = new Date()) {
      const temp = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
      const dayNum = temp.getUTCDay() || 7;
      temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
      return Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
    },

    offsetDateISO(daysFromNow) {
      const todayISO = dateUtils.formatDateISO(new Date());
      return dateUtils.addDaysToISO(todayISO, daysFromNow);
    },

    addDaysToISO(iso, days) {
      const dt = parseISO(iso) || parseISO(dateUtils.formatDateISO(new Date()));
      dt.setUTCDate(dt.getUTCDate() + Math.round(Number(days) || 0));
      return dateUtils.formatUTCISO(dt);
    },

    daysUntil(iso) {
      const target = parseISO(iso);
      const today = parseISO(dateUtils.formatDateISO(new Date()));
      if (!target || !today) return 0;
      return Math.round((target.getTime() - today.getTime()) / 86400000);
    },

    isWithinLastNDays(dateISO, n = 7) {
      const diff = -dateUtils.daysUntil(dateISO);
      return diff >= 0 && diff < n;
    },
  };

  JobPrep.utils.date = dateUtils;
})();
