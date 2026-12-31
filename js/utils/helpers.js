/**
 * js/utils/helpers.js — Shared Pure Utilities & Export Helpers
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.utils = JobPrep.utils || {};

  const utils = JobPrep.utils;

  utils.escapeHtml = function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  utils.safeUrl = function safeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.href);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
      return "";
    } catch {
      return "";
    }
  };

  utils.debounce = function debounce(fn, waitMs = 250) {
    let timer = null;
    return function debounced(...args) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn.apply(this, args), waitMs);
    };
  };

  utils.uid = function uid(prefix = "id") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  };

  utils.downloadFile = function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  utils.csvEscape = function csvEscape(val) {
    const s = String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };

  utils.parseCsvLine = function parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  utils.stripDangerousKeys = function stripDangerousKeys(obj) {
    if (Array.isArray(obj)) return obj.map(stripDangerousKeys);
    if (!obj || typeof obj !== "object") return obj;
    const clean = {};
    Object.keys(obj).forEach((k) => {
      if (k === "__proto__" || k === "constructor" || k === "prototype") return;
      clean[k] = stripDangerousKeys(obj[k]);
    });
    return clean;
  };
})();
