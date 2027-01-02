/**
 * js/modules/pwa-offline.js — Offline Readiness Dashboard & Installability Status
 * Honestly separates locally available offline features from online-only external resources.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent || "") && !window.MSStream;

  const pwaOffline = {
    async render() {
      const box = document.getElementById("offlineHubContent");
      if (!box) return;

      const online = navigator.onLine;
      const installed = isStandalone();
      let swStatus = "Unsupported";
      if ("serviceWorker" in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          swStatus = reg && reg.active ? "Active (Offline Ready)" : "Registering...";
        } catch {
          swStatus = "Unavailable";
        }
      }

      let localBytes = 0;
      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith("examTracker_")) {
            localBytes += (k.length + (window.localStorage.getItem(k) || "").length) * 2;
          }
        }
      } catch { /* ignore */ }
      const localKB = (localBytes / 1024).toFixed(1);

      let quotaText = `${localKB} KB (localStorage)`;
      if (navigator.storage?.estimate) {
        try {
          const est = await navigator.storage.estimate();
          if (est && typeof est.usage === "number") {
            const mb = (est.usage / (1024 * 1024)).toFixed(2);
            const qMb = est.quota ? ` / ${(est.quota / (1024 * 1024)).toFixed(0)} MB` : "";
            quotaText = `${mb} MB${qMb} (${localKB} KB study keys)`;
          }
        } catch { /* ignore */ }
      }

      const pyqCount = (storage.getJSON(STORAGE_KEYS.pyqBank, []) || []).length;
      const srsCount = (storage.getJSON(STORAGE_KEYS.srs, []) || []).length;
      const noteCount = (storage.getJSON(STORAGE_KEYS.digitalNotes, []) || []).length;
      const videoCount = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).length;
      const queueCount = (storage.getJSON(STORAGE_KEYS.syncQueue, []) || []).length;

      box.innerHTML = `
        <div class="grid-4" style="margin-bottom:14px;">
          <div class="glass-sub" style="padding:10px;">
            <div class="field-label">Network</div>
            <strong style="color:${online ? "var(--emerald-text)" : "var(--amber-text)"};">${online ? "Online" : "Offline Mode"}</strong>
          </div>
          <div class="glass-sub" style="padding:10px;">
            <div class="field-label">Service Worker</div>
            <strong>${esc(swStatus)}</strong>
          </div>
          <div class="glass-sub" style="padding:10px;">
            <div class="field-label">App Install</div>
            <strong>${installed ? "Installed" : (isIOS() ? "Use Safari Share" : "Installable")}</strong>
          </div>
          <div class="glass-sub" style="padding:10px;">
            <div class="field-label">Local Storage</div>
            <strong>${esc(quotaText)}</strong>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="glass-sub" style="padding:12px;">
            <strong style="display:block;margin-bottom:6px;color:var(--emerald-text);">✓ Available Offline</strong>
            <div style="font-size:0.82rem;line-height:1.6;">
              • Cached app shell, styles &amp; study tools<br/>
              • Saved PYQs (${pyqCount}) &amp; Wrong-Answer Notebook<br/>
              • Flashcards &amp; 1–3–7–21 SRS (${srsCount})<br/>
              • Digital Notes (${noteCount}) &amp; IndexedDB PDFs<br/>
              • Timetable, Tasks, Study Planner &amp; 180-Day Roadmap<br/>
              • Focus Studio Pomodoro timer &amp; local progress
            </div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <strong style="display:block;margin-bottom:6px;color:var(--amber-text);">⚡ Requires Internet</strong>
            <div style="font-size:0.82rem;line-height:1.6;">
              • External YouTube / Khan Academy video playback (${videoCount} saved link(s))<br/>
              • Live RSS Current Affairs fetch &amp; refresh<br/>
              • Google Sheets sync (${queueCount} queued offline)<br/>
              • Optional remote HTTPS AI proxy (if enabled)
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="btn btn-secondary btn-sm" id="pwaExportOfflinePackBtn">Download Offline Study Pack (JSON)</button>
          <button type="button" class="btn btn-ghost btn-sm" id="pwaClearOldCachesBtn">Clean Outdated Caches</button>
          <button type="button" class="btn btn-ghost btn-sm" id="pwaCheckUpdatesBtn">Check App Update</button>
        </div>
        ${installed
          ? `<p class="field-hint" style="margin:0;">Job Prep is running in standalone app mode.</p>`
          : `<p class="field-hint" style="margin:0;">${isIOS()
              ? "<strong>iPhone / iPad Install:</strong> Tap <strong>Share</strong> in Safari → <strong>Add to Home Screen</strong>."
              : "<strong>Install Tip:</strong> Use the <strong>Install App (PWA)</strong> button above when shown, or open your browser menu → <strong>Install app / Add to Home screen</strong>."}</p>`}
        <p class="field-hint" style="margin:6px 0 0;">Privacy note: offline study data stays on this device and may be visible to other users sharing the same browser profile.</p>`;
    },

    init() {
      this.render();
      window.addEventListener("online", () => this.render());
      window.addEventListener("offline", () => this.render());
      JobPrep.on("data:changed", () => this.render());

      document.getElementById("offlineHubContent")?.addEventListener("click", async (e) => {
        if (e.target.id === "pwaExportOfflinePackBtn") {
          const pack = {
            exportedAt: new Date().toISOString(),
            type: "job-prep-offline-study-pack",
            pyqBank: storage.getJSON(STORAGE_KEYS.pyqBank, []),
            srs: storage.getJSON(STORAGE_KEYS.srs, []),
            digitalNotes: storage.getJSON(STORAGE_KEYS.digitalNotes, []),
            courseVideos: storage.getJSON(STORAGE_KEYS.courseVideos, []),
            examSyllabus: storage.getJSON(STORAGE_KEYS.examSyllabus, {}),
            roadmap180: storage.getJSON(STORAGE_KEYS.roadmap180, {}),
          };
          utils.downloadFile(
            `job-prep-offline-pack-${utils.date.formatDateISO(new Date())}.json`,
            JSON.stringify(pack, null, 2),
            "application/json"
          );
          JobPrep.components.showToast("Offline study pack downloaded!", "success");
          return;
        }
        if (e.target.id === "pwaClearOldCachesBtn") {
          if (!("caches" in window)) return;
          try {
            const keys = await window.caches.keys();
            const active = keys.filter((k) => k.startsWith("job-prep-")).sort().pop();
            let removed = 0;
            for (const k of keys) {
              if (k !== active) { await window.caches.delete(k); removed += 1; }
            }
            JobPrep.components.showToast(removed ? `Removed ${removed} outdated cache(s). Personal data untouched.` : "No outdated caches found.", "info");
            this.render();
          } catch {
            JobPrep.components.showToast("Could not clean caches.", "warn");
          }
          return;
        }
        if (e.target.id === "pwaCheckUpdatesBtn") {
          try {
            const reg = await navigator.serviceWorker?.getRegistration();
            if (reg) {
              await reg.update();
              JobPrep.components.showToast("Checked for app updates.", "success");
            } else {
              JobPrep.components.showToast("Service worker not active yet.", "info");
            }
          } catch {
            JobPrep.components.showToast("Could not reach server to check updates (offline).", "warn");
          }
        }
      });

      // Support PWA shortcut hashes (#videos, #mocks, #practice, #planner) on launch
      const h = String(window.location.hash || "").replace(/^#/, "").trim();
      if (h && JobPrep.navigation?.switchView) {
        JobPrep.navigation.switchView(h);
      }
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.pwaOffline = pwaOffline;
})();
