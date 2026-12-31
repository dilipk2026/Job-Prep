/**
 * integrations/google-sheets.js — Code.gs v5 Google Apps Script Client
 * Preserves existing deployment URL from original app.js SHEET_CONFIG.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.integrations = JobPrep.integrations || {};

  const SHEET_CONFIG = {
    scriptUrl: "https://script.google.com/macros/s/AKfycbyRBVz5p2yoQFb45L4tQ8TfpJGtRZQZ7myW0I7y-nD7E7AjBMtlhqdryUdzEOtS-kub/exec",
  };

  function getScriptUrl() {
    return String(SHEET_CONFIG.scriptUrl || "").trim();
  }

  function getToken() {
    const key = (JobPrep.STORAGE_KEYS && JobPrep.STORAGE_KEYS.syncToken) || "examTracker_syncToken_v12";
    return JobPrep.storage ? String(JobPrep.storage.get(key, "") || "").trim() : "";
  }

  function setToken(token) {
    const key = (JobPrep.STORAGE_KEYS && JobPrep.STORAGE_KEYS.syncToken) || "examTracker_syncToken_v12";
    if (JobPrep.storage) JobPrep.storage.set(key, String(token || "").trim());
  }

  async function fetchJsonWithJsonpFallback(baseUrl, paramsObj = {}) {
    const merged = { ...paramsObj };
    const tok = getToken();
    if (tok && !merged.token) merged.token = tok;
    const qs = new URLSearchParams(merged).toString();
    const url = qs ? `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${qs}` : baseUrl;

    try {
      const res = await fetch(url, { method: "GET", mode: "cors", cache: "no-store" });
      if (res.ok) return await res.json();
    } catch {
      // Fall through to JSONP for restricted CORS environments
    }

    return new Promise((resolve, reject) => {
      const cbName = `__jpCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const script = document.createElement("script");
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error("JSONP request timed out"));
      }, 12000);

      function cleanup() {
        window.clearTimeout(timer);
        delete window[cbName];
        script.remove();
      }

      window[cbName] = (data) => {
        cleanup();
        resolve(data);
      };

      script.onerror = () => {
        cleanup();
        reject(new Error("JSONP request failed"));
      };

      const sep = url.includes("?") ? "&" : "?";
      script.src = `${url}${sep}callback=${cbName}`;
      document.head.appendChild(script);
    });
  }

  async function postPayload(bodyObj) {
    const url = getScriptUrl();
    if (!url) throw new Error("Google Sheets URL not configured.");
    const tok = getToken();
    const payload = tok ? { ...bodyObj, token: tok } : bodyObj;
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return true;
  }

  JobPrep.integrations.googleSheets = {
    config: SHEET_CONFIG,
    getScriptUrl,
    getToken,
    setToken,
    fetchJson: (paramsObj) => {
      const url = getScriptUrl();
      if (!url) return Promise.reject(new Error("Not configured"));
      return fetchJsonWithJsonpFallback(url, paramsObj);
    },
    post: postPayload,
    ping: () => JobPrep.integrations.googleSheets.fetchJson({ action: "ping" }),
  };
})();
