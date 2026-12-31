/**
 * js/utils/chart-utils.js — Pure SVG Line Charts & Progress Bar Renderers
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.utils = JobPrep.utils || {};

  const charts = {
    /**
     * Render a responsive gradient SVG line/area chart.
     * @param {Array<{label:string, value:number, sub?:string}>} points
     * @param {object} opts
     */
    renderLineChartSvg(points, opts = {}) {
      const W = opts.width || 620;
      const H = opts.height || 220;
      const padL = 42;
      const padR = 20;
      const padT = 22;
      const padB = 34;
      const maxVal = Math.max(1, opts.maxVal || Math.max(...points.map((p) => p.value), 100));
      const color = opts.color || "#22d3ee";
      const gradId = opts.gradId || "jpChartArea";
      const esc = JobPrep.utils.escapeHtml;

      if (!points || points.length === 0) {
        return `<div class="empty-state">${esc(opts.emptyText || "No chart data yet.")}</div>`;
      }

      const innerW = W - padL - padR;
      const innerH = H - padT - padB;
      const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;

      const coords = points.map((p, i) => {
        const x = points.length === 1 ? padL + innerW / 2 : padL + i * stepX;
        const y = padT + innerH - (Math.max(0, Math.min(maxVal, p.value)) / maxVal) * innerH;
        return { x, y, ...p };
      });

      const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
      const areaPath =
        coords.length > 1
          ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
          : "";

      const gridLines = [0, 0.25, 0.5, 0.75, 1]
        .map((t) => {
          const y = padT + innerH - t * innerH;
          const val = Math.round(t * maxVal);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
              stroke="var(--chart-grid)" stroke-dasharray="3 4" />
            <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
              fill="var(--chart-label)" font-size="10">${val}${opts.unit || ""}</text>`;
        })
        .join("");

      const dots = coords
        .map(
          (c) => `
          <g>
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="var(--chart-dot-fill)" stroke="${color}" stroke-width="2.5">
              <title>${esc(c.label)}: ${c.value}${opts.unit || ""}${c.sub ? ` (${esc(c.sub)})` : ""}</title>
            </circle>
            <text x="${c.x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="var(--chart-label)" font-size="10">${esc(String(c.label).slice(0, 10))}</text>
          </g>`
        )
        .join("");

      return `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.ariaLabel || "Performance chart")}">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${color}" stop-opacity="0.34" />
              <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
            </linearGradient>
          </defs>
          ${gridLines}
          ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ""}
          <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
          ${dots}
        </svg>`;
    },
  };

  JobPrep.utils.charts = charts;
})();
