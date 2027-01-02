/**
 * js/modules/notes-workspace.js — Advanced Digital Notes Workspace
 * Safe Markdown formatting toolbar + live sanitized preview (zero XSS),
 * pin/archive/duplicate, search/filter/sort, debounced autosave, beforeunload guard,
 * individual .md / bulk .json export, and direct note-to-SRS flashcard creation.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  let activeId = null;
  let dirty = false;
  let showArchived = false;
  let saveTimer = null;

  function loadNotes() {
    const arr = storage.getJSON(STORAGE_KEYS.digitalNotes, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveNotes(arr) {
    storage.setJSON(STORAGE_KEYS.digitalNotes, arr);
    dirty = false;
    JobPrep.emit("data:changed");
  }

  function renderSafeMarkdown(raw) {
    let html = esc(raw || "");
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre class="code-box" style="margin:8px 0;">${code.trim()}</pre>`);
    // Headings
    html = html.replace(/^### (.+)$/gm, "<h4>$1</h4>");
    html = html.replace(/^## (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^# (.+)$/gm, "<h2>$1</h2>");
    // Bold & italic
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    // Checklists
    html = html.replace(/^- \[x\] (.+)$/gm, "<div>☑ $1</div>");
    html = html.replace(/^- \[ \] (.+)$/gm, "<div>☐ $1</div>");
    // Lists
    html = html.replace(/^- (.+)$/gm, "<div>• $1</div>");
    html = html.replace(/^(\d+)\. (.+)$/gm, "<div>$1. $2</div>");
    // Safe https/http links
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => `<a href="${esc(utils.safeUrl(url))}" target="_blank" rel="noopener noreferrer" style="color:var(--link-color);text-decoration:underline;">${label}</a>`);
    return html.replace(/\n/g, "<br/>");
  }

  function insertWrap(textarea, before, after = "") {
    if (!textarea) return;
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const val = textarea.value;
    const sel = val.slice(start, end) || "text";
    textarea.value = val.slice(0, start) + before + sel + after + val.slice(end);
    textarea.focus();
    textarea.selectionStart = start + before.length;
    textarea.selectionEnd = start + before.length + sel.length;
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }

  const notesWorkspace = {
    getAll: loadNotes,

    renderList() {
      const box = document.getElementById("nwNotesList");
      if (!box) return;
      const q = (document.getElementById("nwSearchInput")?.value || "").trim().toLowerCase();
      const subj = document.getElementById("nwSubjectFilter")?.value || "all";
      const sortBy = document.getElementById("nwSortSelect")?.value || "updated";

      let list = loadNotes().filter((n) => {
        if (!n) return false;
        if (Boolean(n.archived) !== showArchived) return false;
        if (subj !== "all" && n.subject !== subj) return false;
        if (q && !`${n.title} ${n.body} ${n.topic || ""} ${n.tags || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      list.sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        if (sortBy === "title") return String(a.title || "").localeCompare(String(b.title || ""));
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
      });

      if (!list.length) {
        box.innerHTML = `<div class="empty-state">${showArchived ? "No archived notes." : "No notes yet. Click '+ New Note' to start writing rich Markdown notes with autosave."}</div>`;
        return;
      }

      box.innerHTML = list
        .map(
          (n) => `
          <div class="glass-sub" style="padding:10px 12px;cursor:pointer;${n.id === activeId ? "border-color:var(--accent-cyan);background:var(--bg-hover);" : ""}" data-nw-open="${esc(n.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:0.86rem;">${n.pinned ? "📌 " : ""}${esc(n.title || "Untitled Note")}</strong>
              <span class="badge badge-slate">${esc(n.subject || "General")}</span>
            </div>
            <div class="field-hint" style="margin-top:3px;">${esc((n.body || "").slice(0, 68) || "Empty note")}${n.tags ? ` • #${esc(n.tags)}` : ""}</div>
          </div>`
        )
        .join("");
    },

    loadIntoEditor(note) {
      activeId = note ? note.id : null;
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ""; };
      setV("nwTitleInput", note?.title);
      setV("nwSubjectSelect", note?.subject || "General Awareness");
      setV("nwTopicInput", note?.topic);
      setV("nwTagsInput", note?.tags);
      setV("nwBodyInput", note?.body);
      const pinBtn = document.getElementById("nwPinBtn");
      if (pinBtn) pinBtn.textContent = note?.pinned ? "Unpin" : "Pin";
      const archBtn = document.getElementById("nwArchiveBtn");
      if (archBtn) archBtn.textContent = note?.archived ? "Restore" : "Archive";
      const status = document.getElementById("nwSaveStatus");
      if (status) status.textContent = note?.updatedAt ? `Saved ${new Date(note.updatedAt).toLocaleTimeString()}` : "Ready";
      this.updatePreview();
      this.renderList();
    },

    updatePreview() {
      const prev = document.getElementById("nwPreviewBox");
      const body = document.getElementById("nwBodyInput")?.value || "";
      if (prev) prev.innerHTML = body.trim() ? renderSafeMarkdown(body) : `<span class="field-hint">Live preview appears here as you type...</span>`;
    },

    persistActive(silent = true) {
      if (!activeId) return;
      const arr = loadNotes();
      const idx = arr.findIndex((n) => n.id === activeId);
      if (idx < 0) return;
      arr[idx] = {
        ...arr[idx],
        title: (document.getElementById("nwTitleInput")?.value || "").trim() || "Untitled Note",
        subject: document.getElementById("nwSubjectSelect")?.value || "General Awareness",
        topic: (document.getElementById("nwTopicInput")?.value || "").trim(),
        tags: (document.getElementById("nwTagsInput")?.value || "").trim(),
        body: document.getElementById("nwBodyInput")?.value || "",
        updatedAt: new Date().toISOString(),
      };
      saveNotes(arr);
      const status = document.getElementById("nwSaveStatus");
      if (status) status.textContent = `Saved ${new Date().toLocaleTimeString()}`;
      if (!silent) JobPrep.components.showToast("Note saved!", "success");
    },

    scheduleAutosave() {
      dirty = true;
      const status = document.getElementById("nwSaveStatus");
      if (status) status.textContent = "Saving...";
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => this.persistActive(true), 600);
    },

    createNote() {
      const n = {
        id: utils.uid("note"),
        title: "New Study Note",
        subject: "General Awareness",
        topic: "",
        tags: "",
        body: "",
        pinned: false,
        archived: false,
        updatedAt: new Date().toISOString(),
      };
      showArchived = false;
      saveNotes([n, ...loadNotes()]);
      this.loadIntoEditor(n);
      document.getElementById("nwTitleInput")?.focus();
    },

    init() {
      const all = loadNotes();
      if (all.length > 0 && !activeId) this.loadIntoEditor(all[0]);
      else this.renderList();

      window.addEventListener("beforeunload", (e) => {
        if (dirty) { this.persistActive(true); e.preventDefault(); e.returnValue = ""; }
      });

      document.getElementById("nwNewBtn")?.addEventListener("click", () => this.createNote());
      document.getElementById("nwToggleArchivedBtn")?.addEventListener("click", (e) => {
        showArchived = !showArchived;
        e.currentTarget.textContent = showArchived ? "Show Active" : "Show Archived";
        this.renderList();
      });
      document.getElementById("nwSearchInput")?.addEventListener("input", utils.debounce(() => this.renderList(), 120));
      document.getElementById("nwSubjectFilter")?.addEventListener("change", () => this.renderList());
      document.getElementById("nwSortSelect")?.addEventListener("change", () => this.renderList());

      document.getElementById("nwNotesList")?.addEventListener("click", (e) => {
        const card = e.target.closest("[data-nw-open]");
        if (!card) return;
        if (dirty) this.persistActive(true);
        const found = loadNotes().find((n) => n.id === card.dataset.nwOpen);
        if (found) this.loadIntoEditor(found);
      });

      ["nwTitleInput", "nwSubjectSelect", "nwTopicInput", "nwTagsInput", "nwBodyInput"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", () => {
          if (!activeId) this.createNote();
          if (id === "nwBodyInput") this.updatePreview();
          this.scheduleAutosave();
        });
      });

      document.getElementById("nwToolbar")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-md]");
        if (!btn) return;
        const ta = document.getElementById("nwBodyInput");
        const act = btn.dataset.md;
        if (act === "h2") insertWrap(ta, "\n## ", "");
        else if (act === "bold") insertWrap(ta, "**", "**");
        else if (act === "italic") insertWrap(ta, "*", "*");
        else if (act === "ul") insertWrap(ta, "\n- ", "");
        else if (act === "ol") insertWrap(ta, "\n1. ", "");
        else if (act === "todo") insertWrap(ta, "\n- [ ] ", "");
        else if (act === "link") insertWrap(ta, "[", "](https://)");
        else if (act === "code") insertWrap(ta, "\n```\n", "\n```\n");
      });

      document.getElementById("nwPinBtn")?.addEventListener("click", () => {
        if (!activeId) return;
        const arr = loadNotes();
        const it = arr.find((n) => n.id === activeId);
        if (it) { it.pinned = !it.pinned; saveNotes(arr); this.loadIntoEditor(it); }
      });
      document.getElementById("nwArchiveBtn")?.addEventListener("click", () => {
        if (!activeId) return;
        const arr = loadNotes();
        const it = arr.find((n) => n.id === activeId);
        if (it) { it.archived = !it.archived; saveNotes(arr); this.loadIntoEditor(it); }
      });
      document.getElementById("nwDuplicateBtn")?.addEventListener("click", () => {
        if (!activeId) return;
        const arr = loadNotes();
        const it = arr.find((n) => n.id === activeId);
        if (!it) return;
        const copy = { ...it, id: utils.uid("note"), title: `${it.title} (Copy)`, updatedAt: new Date().toISOString() };
        saveNotes([copy, ...arr]);
        this.loadIntoEditor(copy);
        JobPrep.components.showToast("Note duplicated!", "success");
      });
      document.getElementById("nwDeleteBtn")?.addEventListener("click", async () => {
        if (!activeId) return;
        const ok = await JobPrep.components.confirmModal({ title: "Delete Note?", message: "This note will be permanently deleted from your workspace.", confirmLabel: "Delete" });
        if (!ok) return;
        const rest = loadNotes().filter((n) => n.id !== activeId);
        saveNotes(rest);
        this.loadIntoEditor(rest[0] || null);
      });
      document.getElementById("nwToSrsBtn")?.addEventListener("click", () => {
        if (!activeId || !JobPrep.modules.revision) return;
        const ta = document.getElementById("nwBodyInput");
        const sel = ta ? ta.value.slice(ta.selectionStart, ta.selectionEnd).trim() : "";
        const title = (document.getElementById("nwTitleInput")?.value || "Study Note").trim();
        const back = sel || (ta?.value || "").trim().slice(0, 320);
        if (!back) { JobPrep.components.showToast("Write or select note text first.", "warn"); return; }
        const res = JobPrep.modules.revision.addCard({ front: title, back, subject: document.getElementById("nwSubjectSelect")?.value || "General Awareness", difficulty: "Medium" });
        if (res.ok) JobPrep.components.showToast("Note sent to SRS flashcard queue!", "success");
      });
      document.getElementById("nwExportOneBtn")?.addEventListener("click", () => {
        if (!activeId) return;
        const title = (document.getElementById("nwTitleInput")?.value || "note").trim();
        const body = document.getElementById("nwBodyInput")?.value || "";
        utils.downloadFile(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`, `# ${title}\n\n${body}`, "text/markdown;charset=utf-8");
      });
      document.getElementById("nwExportAllBtn")?.addEventListener("click", () => {
        const arr = loadNotes();
        if (!arr.length) { JobPrep.components.showToast("No notes to export.", "warn"); return; }
        utils.downloadFile("job-prep-notes.json", JSON.stringify({ exportedAt: new Date().toISOString(), notes: arr }, null, 2), "application/json");
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.notesWorkspace = notesWorkspace;
})();
