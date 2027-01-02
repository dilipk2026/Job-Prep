/**
 * integrations/supabase-client.js — Optional User-Configured Supabase Connector
 * Zero hardcoded URLs or API keys. Never stores `service_role` secrets.
 * Reads optional `{ url, anonKey }` from `localStorage` only when configured.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.integrations = JobPrep.integrations || {};

  const CFG_KEY = "examTracker_supabaseCfg_v1";

  function getConfig() {
    try {
      const raw = window.localStorage.getItem(CFG_KEY);
      if (!raw) return { url: "", anonKey: "" };
      const obj = JSON.parse(raw);
      const url = JobPrep.utils?.safeUrl ? JobPrep.utils.safeUrl(obj?.url || "") : "";
      const anonKey = String(obj?.anonKey || "").trim();
      return { url: url.startsWith("https://") ? url.replace(/\/+$/, "") : "", anonKey };
    } catch {
      return { url: "", anonKey: "" };
    }
  }

  function setConfig(url, anonKey) {
    const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
    if (cleanUrl && !cleanUrl.startsWith("https://")) {
      return { ok: false, reason: "Supabase URL must start with https://" };
    }
    const cleanKey = String(anonKey || "").trim();
    if (/service_role/i.test(cleanKey)) {
      return { ok: false, reason: "Never paste a service_role key in frontend settings (anon key only)." };
    }
    try {
      window.localStorage.setItem(CFG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
      return { ok: true };
    } catch {
      return { ok: false, reason: "storage_error" };
    }
  }

  async function healthCheck() {
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) return { ok: false, reason: "not_configured" };
    try {
      const res = await fetch(`${cfg.url}/rest/v1/`, {
        method: "GET",
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` },
      });
      return { ok: res.ok || res.status === 404, status: res.status };
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  JobPrep.integrations.supabase = {
    getConfig,
    setConfig,
    isConfigured: () => {
      const c = getConfig();
      return Boolean(c.url && c.anonKey);
    },
    healthCheck,
  };
})();
