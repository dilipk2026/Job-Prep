/**
 * js/modules/pdf-library.js — IndexedDB PDF, Image & Study Document Library
 * Validates file type & size (max 25MB), stores blobs in IndexedDB (never LocalStorage),
 * and provides a native themed viewer (iframe/object PDF, image, escaped text)
 * with zoom, fullscreen, download, bookmarking, search & subject filters.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { utils, storage, STORAGE_KEYS } = JobPrep;
  const esc = utils.escapeHtml;

  const MAX_BYTES = 25 * 1024 * 1024; // 25 MB safety limit
  const ALLOWED_EXT = /\.(pdf|png|jpe?g|webp|gif|txt|md)$/i;

  let cachedMeta = [];
  let activeBlobUrl = null;
  let zoomPct = 100;

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b >= 1048576) return `${(b / 1048576).toFixed(1)} MB`;
    if (b >= 1024) return `${Math.round(b / 1024)} KB`;
    return `${b} B`;
  }

  function revokeActiveUrl() {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
  }

  const pdfLibrary = {
    async refreshMeta() {
      try {
        cachedMeta = await utils.idb.getAllMeta();
        storage.setJSON(STORAGE_KEYS.docMetaCache, cachedMeta);
      } catch {
        cachedMeta = storage.getJSON(STORAGE_KEYS.docMetaCache, []) || [];
      }
      this.render();
    },

    render() {
      const box = document.getElementById("pdfLibGrid");
      const badge = document.getElementById("pdfLibCountBadge");
      const q = (document.getElementById("pdfSearchInput")?.value || "").trim().toLowerCase();
      const subj = document.getElementById("pdfSubjectFilter")?.value || "all";

      const list = cachedMeta.filter((d) => {
        if (!d) return false;
        if (subj !== "all" && d.subject !== subj) return false;
        if (q && !`${d.name} ${d.description || ""} ${d.tags || ""} ${d.exam || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      if (badge) {
        const totalSize = cachedMeta.reduce((s, d) => s + (Number(d.size) || 0), 0);
        badge.textContent = `${cachedMeta.length} file(s) • ${formatBytes(totalSize)}`;
      }
      if (!box) return;
      if (!list.length) {
        box.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No study documents stored yet. Upload PDFs, images, or notes (max 25 MB each, saved securely in browser IndexedDB).</div>`;
        return;
      }

      box.innerHTML = list
        .sort((a, b) => (b.bookmarked ? 1 : 0) - (a.bookmarked ? 1 : 0) || String(b.uploadedAt).localeCompare(String(a.uploadedAt)))
        .map(
          (d) => `
          <div class="resource-card">
            <div style="display:flex;justify-content:space-between;gap:6px;align-items:flex-start;">
              <span class="badge badge-cyan">${esc((d.name.split(".").pop() || "DOC").toUpperCase())}</span>
              <button type="button" class="icon-btn" data-doc-bm="${esc(d.id)}" title="Bookmark">${d.bookmarked ? "★" : "☆"}</button>
            </div>
            <strong style="font-size:0.88rem;overflow-wrap:anywhere;">${esc(d.name)}</strong>
            ${d.description ? `<div class="field-hint">${esc(d.description)}</div>` : ""}
            <div class="task-meta">
              <span class="badge badge-purple">${esc(d.subject)}</span>
              <span class="badge badge-slate">${formatBytes(d.size)}</span>
              ${d.tags ? `<span class="badge badge-slate">#${esc(d.tags)}</span>` : ""}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
              <button type="button" class="btn btn-primary btn-sm" data-doc-view="${esc(d.id)}">View</button>
              <button type="button" class="btn btn-secondary btn-sm" data-doc-dl="${esc(d.id)}">Download</button>
              <button type="button" class="icon-btn danger" data-doc-del="${esc(d.id)}" title="Delete">✕</button>
            </div>
          </div>`
        )
        .join("");
    },

    async openViewer(id) {
      const wrap = document.getElementById("pdfViewerStage");
      const titleEl = document.getElementById("pdfViewerTitle");
      if (!wrap) return;
      wrap.innerHTML = `<div class="skeleton-shimmer" style="height:260px;"></div>`;
      JobPrep.components.openModal("pdfViewerModal");

      try {
        const rec = await utils.idb.get(id);
        if (!rec || !rec.blob) {
          wrap.innerHTML = `<div class="empty-state">Document binary not found in IndexedDB.</div>`;
          return;
        }
        revokeActiveUrl();
        zoomPct = 100;
        if (titleEl) titleEl.textContent = rec.name;
        const mime = rec.mimeType || "";

        if (mime === "application/pdf" || /\.pdf$/i.test(rec.name)) {
          activeBlobUrl = URL.createObjectURL(rec.blob);
          wrap.innerHTML = `<iframe id="pdfZoomFrame" src="${esc(activeBlobUrl)}" title="${esc(rec.name)}" style="width:100%;height:70dvh;border:1px solid var(--border-subtle);border-radius:12px;background:#fff;"></iframe>`;
        } else if (mime.startsWith("image/")) {
          activeBlobUrl = URL.createObjectURL(rec.blob);
          wrap.innerHTML = `<div style="overflow:auto;text-align:center;max-height:70dvh;"><img id="pdfZoomFrame" src="${esc(activeBlobUrl)}" alt="${esc(rec.name)}" style="max-width:100%;height:auto;border-radius:12px;" /></div>`;
        } else {
          const text = await rec.blob.text();
          wrap.innerHTML = `<pre id="pdfZoomFrame" class="code-box" style="max-height:70dvh;white-space:pre-wrap;font-size:0.86rem;">${esc(text.slice(0, 120000))}</pre>`;
        }
      } catch {
        wrap.innerHTML = `<div class="empty-state">Could not open document. Try downloading it directly.</div>`;
      }
    },

    applyZoom() {
      const el = document.getElementById("pdfZoomFrame");
      const lbl = document.getElementById("pdfZoomLabel");
      if (lbl) lbl.textContent = `${zoomPct}%`;
      if (!el) return;
      if (el.tagName === "IMG") el.style.width = `${zoomPct}%`;
      else if (el.tagName === "PRE") el.style.fontSize = `${(0.86 * zoomPct) / 100}rem`;
      else el.style.transform = zoomPct === 100 ? "none" : `scale(${zoomPct / 100})`;
    },

    async upload(file) {
      if (!file) return;
      if (!ALLOWED_EXT.test(file.name)) {
        JobPrep.components.showToast("Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, GIF, TXT, MD.", "error");
        return;
      }
      if (file.size > MAX_BYTES) {
        JobPrep.components.showToast("File exceeds 25 MB browser storage limit.", "error");
        return;
      }
      const record = {
        id: utils.uid("doc"),
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        subject: document.getElementById("pdfUploadSubject")?.value || "General Awareness",
        exam: document.getElementById("pdfUploadExam")?.value || "All Exams",
        tags: (document.getElementById("pdfUploadTags")?.value || "").trim(),
        description: (document.getElementById("pdfUploadDesc")?.value || "").trim(),
        bookmarked: false,
        uploadedAt: new Date().toISOString(),
        blob: file,
      };
      try {
        await utils.idb.put(record);
        await this.refreshMeta();
        JobPrep.components.showToast(`Uploaded "${file.name}" to IndexedDB library!`, "success");
      } catch {
        JobPrep.components.showToast("Browser storage quota exceeded or IndexedDB unavailable.", "error");
      }
    },

    init() {
      this.refreshMeta();

      document.getElementById("pdfUploadInput")?.addEventListener("change", (e) => {
        this.upload(e.target.files?.[0]);
        e.target.value = "";
      });
      document.getElementById("pdfSearchInput")?.addEventListener("input", utils.debounce(() => this.render(), 120));
      document.getElementById("pdfSubjectFilter")?.addEventListener("change", () => this.render());

      document.getElementById("pdfExportMetaBtn")?.addEventListener("click", () => {
        utils.downloadFile("job-prep-document-metadata.json", JSON.stringify({ exportedAt: new Date().toISOString(), documents: cachedMeta }, null, 2), "application/json");
      });

      document.getElementById("pdfZoomInBtn")?.addEventListener("click", () => { zoomPct = Math.min(200, zoomPct + 15); this.applyZoom(); });
      document.getElementById("pdfZoomOutBtn")?.addEventListener("click", () => { zoomPct = Math.max(60, zoomPct - 15); this.applyZoom(); });
      document.getElementById("pdfZoomFitBtn")?.addEventListener("click", () => { zoomPct = 100; this.applyZoom(); });
      document.getElementById("pdfFullscreenBtn")?.addEventListener("click", () => {
        document.getElementById("pdfViewerStage")?.requestFullscreen?.().catch(() => {});
      });

      document.getElementById("pdfLibGrid")?.addEventListener("click", async (e) => {
        const viewBtn = e.target.closest("[data-doc-view]");
        if (viewBtn) return this.openViewer(viewBtn.dataset.docView);

        const bmBtn = e.target.closest("[data-doc-bm]");
        if (bmBtn) {
          const rec = await utils.idb.get(bmBtn.dataset.docBm);
          if (rec) { rec.bookmarked = !rec.bookmarked; await utils.idb.put(rec); await this.refreshMeta(); }
          return;
        }
        const dlBtn = e.target.closest("[data-doc-dl]");
        if (dlBtn) {
          const rec = await utils.idb.get(dlBtn.dataset.docDl);
          if (rec && rec.blob) {
            const url = URL.createObjectURL(rec.blob);
            const a = document.createElement("a");
            a.href = url; a.download = rec.name;
            document.body.appendChild(a); a.click(); a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
          return;
        }
        const delBtn = e.target.closest("[data-doc-del]");
        if (delBtn) {
          const ok = await JobPrep.components.confirmModal({ title: "Delete Document?", message: "Remove this uploaded file from your browser IndexedDB library?", confirmLabel: "Delete" });
          if (!ok) return;
          await utils.idb.remove(delBtn.dataset.docDel);
          await this.refreshMeta();
          JobPrep.components.showToast("Document removed.", "info");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.pdfLibrary = pdfLibrary;
})();
