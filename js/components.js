/**
 * js/components.js — Reusable Toasts, Modals, Confetti & Glass Spotlight
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});

  const components = {
    showToast(message, type = "info") {
      const container = document.getElementById("toastContainer");
      if (!container) return;
      const el = document.createElement("div");
      el.className = `toast is-${type}`;
      el.innerHTML = `<span class="toast-dot"></span><span>${JobPrep.utils.escapeHtml(message)}</span>`;
      container.appendChild(el);
      window.setTimeout(() => {
        el.style.opacity = "0";
        el.style.transform = "translateY(8px)";
        el.style.transition = "all 200ms ease";
        window.setTimeout(() => el.remove(), 220);
      }, 3200);
    },

    openModal(modalId) {
      const el = document.getElementById(modalId);
      if (el) el.classList.remove("hidden");
    },

    closeModal(modalId) {
      const el = document.getElementById(modalId);
      if (el) el.classList.add("hidden");
    },

    /** Custom Aurora 3D Glass confirmation dialog (replaces native window.confirm). */
    confirmModal(opts = {}, legacyMsg, legacyOk) {
      const cfg = typeof opts === "string"
        ? { title: opts, message: legacyMsg || "Are you sure?", confirmLabel: legacyOk || "Confirm", cancelLabel: "Cancel" }
        : (opts || {});
      const { title = "Confirm Action", message = "Are you sure?", confirmLabel = "Confirm", cancelLabel = "Cancel" } = cfg;
      return new Promise((resolve) => {
        const modal = document.getElementById("confirmModal");
        if (!modal) {
          resolve(window.confirm(message));
          return;
        }
        const tEl = document.getElementById("confirmModalTitle");
        const mEl = document.getElementById("confirmModalMessage");
        const okBtn = document.getElementById("confirmModalOkBtn");
        const cancelBtn = document.getElementById("confirmModalCancelBtn");
        if (tEl) tEl.textContent = title;
        if (mEl) mEl.textContent = message;
        if (okBtn) okBtn.textContent = confirmLabel;
        if (cancelBtn) cancelBtn.textContent = cancelLabel;

        const done = (result) => {
          modal.classList.add("hidden");
          okBtn?.removeEventListener("click", onOk);
          cancelBtn?.removeEventListener("click", onCancel);
          modal.removeEventListener("click", onBackdrop);
          resolve(result);
        };
        const onOk = () => done(true);
        const onCancel = () => done(false);
        const onBackdrop = (e) => { if (e.target === modal) done(false); };

        okBtn?.addEventListener("click", onOk);
        cancelBtn?.addEventListener("click", onCancel);
        modal.addEventListener("click", onBackdrop);
        modal.classList.remove("hidden");
        okBtn?.focus();
      });
    },

    launchConfetti() {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const canvas = document.getElementById("confettiCanvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const w = (canvas.width = window.innerWidth);
      const h = (canvas.height = window.innerHeight);
      const colors = ["#8b5cf6", "#22d3ee", "#10b981", "#f59e0b", "#f43f5e", "#a855f7"];

      const pieces = Array.from({ length: 44 }, () => ({
        x: w * (0.25 + Math.random() * 0.5),
        y: h * 0.3,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 9 - 3,
        size: Math.random() * 6 + 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      }));

      function frame() {
        ctx.clearRect(0, 0, w, h);
        let alive = false;
        pieces.forEach((p) => {
          if (p.life <= 0) return;
          alive = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.32;
          p.rot += p.vr;
          p.life -= 0.016;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        });
        if (alive) window.requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, w, h);
      }
      window.requestAnimationFrame(frame);
    },

    initGlassSpotlight() {
      const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
      const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const TILT_SELECTOR = ".kpi-card, .welcome-card, .daily-goal-card, .exam-pill-card, .badge-card, .resource-card, .heatmap-tile, .srs-stage-box, .quick-action-tile";

      let activeTilt = null;
      let rafId = null;
      let pendingEvt = null;

      function clearTilt(node) {
        if (!node) return;
        node.classList.remove("is-tilting");
        node.style.removeProperty("--rx");
        node.style.removeProperty("--ry");
      }

      document.addEventListener("pointermove", (e) => {
        pendingEvt = e;
        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          const ev = pendingEvt;
          if (!ev || !ev.target || !ev.target.closest) return;

          // Spotlight coordinate for glass cards
          const card = ev.target.closest(".glass-card");
          if (card) {
            const rc = card.getBoundingClientRect();
            card.style.setProperty("--gx", `${ev.clientX - rc.left}px`);
            card.style.setProperty("--gy", `${ev.clientY - rc.top}px`);
          }

          // Interactive 3D hover tilt (desktop fine pointer + motion allowed only)
          if (!finePointer || reducedMotion) return;
          const tiltTarget = ev.target.closest(TILT_SELECTOR);
          if (activeTilt && activeTilt !== tiltTarget) {
            clearTilt(activeTilt);
            activeTilt = null;
          }
          if (!tiltTarget) return;

          tiltTarget.classList.add("is-tilt", "is-tilting");
          const r = tiltTarget.getBoundingClientRect();
          const px = (ev.clientX - r.left) / Math.max(1, r.width) - 0.5;
          const py = (ev.clientY - r.top) / Math.max(1, r.height) - 0.5;
          const maxDeg = tiltTarget.classList.contains("welcome-card") ? 3.2 : 5.5;
          tiltTarget.style.setProperty("--rx", `${(-py * maxDeg).toFixed(2)}deg`);
          tiltTarget.style.setProperty("--ry", `${(px * maxDeg).toFixed(2)}deg`);
          activeTilt = tiltTarget;
        });
      }, { passive: true });

      document.addEventListener("pointerleave", () => {
        if (activeTilt) {
          clearTilt(activeTilt);
          activeTilt = null;
        }
      });
    },

    initModalDismiss() {
      document.addEventListener("click", (e) => {
        if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
          e.target.classList.add("hidden");
        }
        const closeBtn = e.target.closest ? e.target.closest("[data-close-modal]") : null;
        if (closeBtn) {
          components.closeModal(closeBtn.dataset.closeModal);
        }
      });
    },
  };

  JobPrep.components = components;
})();
