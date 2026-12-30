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
      document.addEventListener("pointermove", (e) => {
        const card = e.target && e.target.closest ? e.target.closest(".glass-card") : null;
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--gx", `${e.clientX - r.left}px`);
        card.style.setProperty("--gy", `${e.clientY - r.top}px`);
      }, { passive: true });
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
