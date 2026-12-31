/**
 * js/modules/dashboard-customizer.js — Customizable Dashboard Widgets
 * Supports: show/hide, add/remove, drag-and-drop & arrow reorder (touch-friendly),
 * resize (1x / 2x span), save layout, and restore default layout.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DEFAULT_WIDGETS = [
    { id: "hero", label: "Welcome Hero & Goal Ring", visible: true, span: 2 },
    { id: "kpis", label: "Core Study KPIs", visible: true, span: 2 },
    { id: "exams", label: "Upcoming Examinations", visible: true, span: 2 },
    { id: "bento", label: "Today's Schedule, Focus & Quick Actions", visible: true, span: 2 },
    { id: "weekly", label: "Weekly Study & Subject Performance", visible: true, span: 2 },
    { id: "revisions", label: "Upcoming Revisions & Mock Mini-Chart", visible: true, span: 2 },
    { id: "weak", label: "Weak-Topic Indicators", visible: true, span: 2 },
    { id: "readiness", label: "Exam Readiness, Insights & Recommendations", visible: true, span: 2 },
  ];

  let editing = false;
  let draggedId = null;

  function loadLayout() {
    const saved = storage.getJSON(STORAGE_KEYS.dashboardLayout, null);
    if (!Array.isArray(saved) || saved.length === 0) {
      return DEFAULT_WIDGETS.map((w) => ({ ...w }));
    }
    const byId = new Map(DEFAULT_WIDGETS.map((w) => [w.id, w]));
    const out = [];
    saved.forEach((item) => {
      if (!item || !byId.has(item.id) || out.some((x) => x.id === item.id)) return;
      const base = byId.get(item.id);
      out.push({
        id: base.id,
        label: base.label,
        visible: item.visible !== false,
        span: Number(item.span) === 2 ? 2 : 1,
      });
    });
    DEFAULT_WIDGETS.forEach((base) => {
      if (!out.some((x) => x.id === base.id)) out.push({ ...base });
    });
    return out;
  }

  function saveLayout(layout) {
    storage.setJSON(STORAGE_KEYS.dashboardLayout, layout);
  }

  const dashboardCustomizer = {
    getLayout() {
      return loadLayout();
    },

    applyLayout() {
      const grid = document.getElementById("dashboardCustomGrid");
      if (!grid) return;
      const layout = loadLayout();
      const pool = document.getElementById("dashWidgetPool");

      layout.forEach((cfg, idx) => {
        const slot = grid.querySelector(`[data-dash-widget="${cfg.id}"]`);
        if (!slot) return;
        slot.dataset.span = String(cfg.span);
        slot.classList.toggle("is-hidden-widget", !cfg.visible);
        slot.setAttribute("draggable", editing ? "true" : "false");
        grid.appendChild(slot);

        let ctrl = slot.querySelector(".dash-widget-controls");
        if (!ctrl) {
          ctrl = document.createElement("div");
          ctrl.className = "dash-widget-controls";
          slot.prepend(ctrl);
        }
        ctrl.innerHTML = `
          <button type="button" class="dash-ctrl-btn" data-dw-act="up" data-dw-id="${esc(cfg.id)}" title="Move earlier" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="dash-ctrl-btn" data-dw-act="down" data-dw-id="${esc(cfg.id)}" title="Move later" ${idx === layout.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="dash-ctrl-btn" data-dw-act="span" data-dw-id="${esc(cfg.id)}" title="Toggle 1x/2x width">${cfg.span === 2 ? "1×" : "2×"}</button>
          <button type="button" class="dash-ctrl-btn" data-dw-act="hide" data-dw-id="${esc(cfg.id)}" title="Hide widget">✕</button>`;
      });

      if (pool) {
        pool.innerHTML = layout
          .map(
            (w) => `
            <label class="dash-widget-toggle">
              <span>${esc(w.label)}</span>
              <input type="checkbox" data-dw-toggle="${esc(w.id)}" ${w.visible ? "checked" : ""} />
            </label>`
          )
          .join("");
      }
    },

    move(id, delta) {
      const layout = loadLayout();
      const idx = layout.findIndex((w) => w.id === id);
      const next = idx + delta;
      if (idx < 0 || next < 0 || next >= layout.length) return;
      const [item] = layout.splice(idx, 1);
      layout.splice(next, 0, item);
      saveLayout(layout);
      this.applyLayout();
    },

    setEditMode(on) {
      editing = Boolean(on);
      document.body.classList.toggle("dash-edit-mode", editing);
      document.getElementById("dashCustomizeBar")?.classList.toggle("hidden", !editing);
      const btn = document.getElementById("dashCustomizeBtn");
      if (btn) btn.textContent = editing ? "✓ Done Customizing" : "⚙ Customize Dashboard";
      this.applyLayout();
    },

    resetDefault() {
      saveLayout(DEFAULT_WIDGETS.map((w) => ({ ...w })));
      this.applyLayout();
      JobPrep.components.showToast("Dashboard layout restored to default.", "info");
    },

    init() {
      const grid = document.getElementById("dashboardCustomGrid");
      if (!grid) return;
      this.applyLayout();

      document.getElementById("dashCustomizeBtn")?.addEventListener("click", () => {
        this.setEditMode(!editing);
      });
      document.getElementById("dashResetLayoutBtn")?.addEventListener("click", () => this.resetDefault());
      document.getElementById("dashDoneLayoutBtn")?.addEventListener("click", () => {
        this.setEditMode(false);
        JobPrep.components.showToast("Custom dashboard layout saved.", "success");
      });

      document.getElementById("dashWidgetPool")?.addEventListener("change", (e) => {
        const input = e.target.closest("[data-dw-toggle]");
        if (!input) return;
        const layout = loadLayout();
        const item = layout.find((w) => w.id === input.dataset.dwToggle);
        if (!item) return;
        item.visible = input.checked;
        saveLayout(layout);
        this.applyLayout();
      });

      grid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-dw-act]");
        if (!btn) return;
        const id = btn.dataset.dwId;
        const act = btn.dataset.dwAct;
        if (act === "up") return this.move(id, -1);
        if (act === "down") return this.move(id, 1);
        const layout = loadLayout();
        const item = layout.find((w) => w.id === id);
        if (!item) return;
        if (act === "span") item.span = item.span === 2 ? 1 : 2;
        if (act === "hide") item.visible = false;
        saveLayout(layout);
        this.applyLayout();
      });

      grid.addEventListener("dragstart", (e) => {
        if (!editing) return;
        const slot = e.target.closest("[data-dash-widget]");
        if (!slot) return;
        draggedId = slot.dataset.dashWidget;
        slot.classList.add("is-dragging");
        e.dataTransfer?.setData("text/plain", draggedId);
      });
      grid.addEventListener("dragend", () => {
        grid.querySelectorAll(".is-dragging").forEach((el) => el.classList.remove("is-dragging"));
        draggedId = null;
      });
      grid.addEventListener("dragover", (e) => {
        if (editing && draggedId) e.preventDefault();
      });
      grid.addEventListener("drop", (e) => {
        if (!editing || !draggedId) return;
        e.preventDefault();
        const targetSlot = e.target.closest("[data-dash-widget]");
        if (!targetSlot || targetSlot.dataset.dashWidget === draggedId) return;
        const layout = loadLayout();
        const fromIdx = layout.findIndex((w) => w.id === draggedId);
        const toIdx = layout.findIndex((w) => w.id === targetSlot.dataset.dashWidget);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = layout.splice(fromIdx, 1);
        layout.splice(toIdx, 0, moved);
        saveLayout(layout);
        this.applyLayout();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.dashboardCustomizer = dashboardCustomizer;
})();
