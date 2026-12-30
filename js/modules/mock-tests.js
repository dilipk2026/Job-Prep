/**
 * js/modules/mock-tests.js — Mock Tests with Subject-Wise Marks, Deltas & Charts
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const DEFAULT_MOCK_LINKS = [
    { id: "ml_testbook", label: "Testbook", url: "https://testbook.com/" },
    { id: "ml_olive", label: "Oliveboard", url: "https://www.oliveboard.in/" },
    { id: "ml_adda", label: "Adda247", url: "https://www.adda247.com/" },
    { id: "ml_pm", label: "PracticeMock", url: "https://www.practicemock.com/" },
    { id: "ml_sk", label: "Smartkeeda", url: "https://www.smartkeeda.com/" },
  ];

  let examFilter = "all";

  const mockTests = {
    getMocks() {
      const m = storage.getJSON(STORAGE_KEYS.mocks, []);
      return Array.isArray(m) ? m : [];
    },

    getMockLinks() {
      const l = storage.getJSON(STORAGE_KEYS.mockLinks, null);
      if (Array.isArray(l) && l.length > 0) return l;
      storage.setJSON(STORAGE_KEYS.mockLinks, DEFAULT_MOCK_LINKS);
      return DEFAULT_MOCK_LINKS;
    },

    computeAutoTotal() {
      const q = Number(document.getElementById("mockSubjQuant")?.value || 0);
      const r = Number(document.getElementById("mockSubjReas")?.value || 0);
      const e = Number(document.getElementById("mockSubjEng")?.value || 0);
      const g = Number(document.getElementById("mockSubjGa")?.value || 0);
      const hasAny = ["mockSubjQuant", "mockSubjReas", "mockSubjEng", "mockSubjGa"].some(
        (id) => (document.getElementById(id)?.value || "").trim() !== ""
      );
      if (hasAny) {
        const sum = q + r + e + g;
        const scoreEl = document.getElementById("mockScoreInput");
        if (scoreEl) scoreEl.value = String(Number(sum.toFixed(2)));
      }
    },

    render() {
      const mocks = this.getMocks();
      const filtered = examFilter === "all" ? mocks : mocks.filter((m) => m.exam === examFilter);

      const avgPct = filtered.length
        ? Math.round(filtered.reduce((s, m) => s + ((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100, 0) / filtered.length)
        : 0;
      const avgAcc = filtered.length
        ? Math.round(filtered.reduce((s, m) => s + (Number(m.accuracy) || 0), 0) / filtered.length)
        : 0;
      const avgPerc = filtered.length
        ? (filtered.reduce((s, m) => s + (Number(m.percentile) || 0), 0) / filtered.length).toFixed(1)
        : "0.0";

      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
      set("mockStatCount", filtered.length);
      set("mockStatAvgScore", `${avgPct}%`);
      set("mockStatAvgAcc", `${avgAcc}%`);
      set("mockStatAvgPerc", `${avgPerc}%`);

      // Portals
      const portalsEl = document.getElementById("mockPortalsRow");
      if (portalsEl) {
        portalsEl.innerHTML = this.getMockLinks()
          .map(
            (l) => `
            <a class="portal-link-chip" href="${esc(utils.safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">
              <span>${esc(l.label)}</span><span>↗</span>
            </a>`
          )
          .join("");
      }

      // Score trend chart
      const chartEl = document.getElementById("mockScoreChart");
      if (chartEl) {
        const points = filtered.slice(-14).map((m) => ({
          label: m.date ? m.date.slice(5) : (m.testName || "Mock").slice(0, 8),
          value: Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100),
          sub: `${m.exam}: ${m.score}/${m.maxScore}`,
        }));
        chartEl.innerHTML = utils.charts.renderLineChartSvg(points, {
          maxVal: 100,
          unit: "%",
          color: "#a855f7",
          gradId: "jpMockGrad",
          emptyText: "Log your first mock test to unlock the performance trend chart.",
        });
      }

      // Subject-wise analysis (combines weakSection + recorded subject scores)
      const weakEl = document.getElementById("mockSubjectBreakdown");
      if (weakEl) {
        const subjTotals = { Quant: [], Reasoning: [], English: [], GA: [] };
        const weakCounts = {};
        filtered.forEach((m) => {
          if (m.subjects) {
            if (m.subjects.quant !== "" && m.subjects.quant != null) subjTotals.Quant.push(Number(m.subjects.quant));
            if (m.subjects.reasoning !== "" && m.subjects.reasoning != null) subjTotals.Reasoning.push(Number(m.subjects.reasoning));
            if (m.subjects.english !== "" && m.subjects.english != null) subjTotals.English.push(Number(m.subjects.english));
            if (m.subjects.ga !== "" && m.subjects.ga != null) subjTotals.GA.push(Number(m.subjects.ga));
          }
          const w = String(m.weakSection || "").trim();
          if (w) weakCounts[w] = (weakCounts[w] || 0) + 1;
        });

        const avgBlocks = Object.entries(subjTotals)
          .filter(([, arr]) => arr.length > 0)
          .map(([k, arr]) => {
            const avg = (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1);
            return `
              <div class="subject-perf-row">
                <div class="subject-perf-meta"><span>${k} avg</span><span class="badge badge-cyan">${avg} marks</span></div>
                <div class="progress-track"><div class="progress-fill cyan" style="width:${Math.min(100, Number(avg) * 2)}%"></div></div>
              </div>`;
          });

        const weakEntries = Object.entries(weakCounts).sort((a, b) => b[1] - a[1]);
        const maxW = weakEntries.length ? weakEntries[0][1] : 1;
        const weakBlocks = weakEntries.map(
          ([name, count]) => `
          <div class="subject-perf-row">
            <div class="subject-perf-meta"><span>${esc(name)}</span><span class="badge badge-rose">${count}× weak</span></div>
            <div class="progress-track"><div class="progress-fill rose" style="width:${Math.round((count / maxW) * 100)}%"></div></div>
          </div>`
        );

        const combined = [...avgBlocks, ...weakBlocks];
        weakEl.innerHTML = combined.length
          ? combined.join("")
          : `<div class="empty-state">Add subject-wise marks or weak sections when logging mocks to see analysis.</div>`;
      }

      // Section-wise Marks per Minute (Time-Split Analyzer)
      const timeEl = document.getElementById("mockTimeSplitList");
      if (timeEl) {
        const sums = { quant: { m: 0, t: 0 }, reasoning: { m: 0, t: 0 }, english: { m: 0, t: 0 }, ga: { m: 0, t: 0 } };
        const labels = { quant: "Quant", reasoning: "Reasoning", english: "English", ga: "GA / Science" };
        filtered.forEach((m) => {
          if (!m.subjects || !m.timeSplit) return;
          Object.keys(sums).forEach((k) => {
            const tm = Number(m.timeSplit[k]) || 0;
            const mk = Number(m.subjects[k]) || 0;
            if (tm > 0) { sums[k].t += tm; sums[k].m += mk; }
          });
        });
        const rows = Object.entries(sums).filter(([, v]) => v.t > 0);
        timeEl.innerHTML = rows.length
          ? rows
              .map(([k, v]) => {
                const mpm = (v.m / v.t).toFixed(2);
                return `
                  <div class="subject-perf-row">
                    <div class="subject-perf-meta"><span>${labels[k]}</span><span class="badge badge-cyan">${mpm} marks/min (${v.t}m)</span></div>
                    <div class="progress-track"><div class="progress-fill cyan" style="width:${Math.min(100, Math.round(Number(mpm) * 40))}%"></div></div>
                  </div>`;
              })
              .join("")
          : `<div class="empty-state">Enter optional section minutes when logging mocks to unlock Marks/Minute efficiency.</div>`;
      }

      // History table with attempt-over-attempt comparison delta
      const tbody = document.getElementById("mockHistoryBody");
      if (tbody) {
        if (filtered.length === 0) {
          tbody.innerHTML = `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px;">No mock tests logged yet.</td></tr>`;
        } else {
          const prevPctByExam = {};
          const withDelta = filtered.map((m) => {
            const pct = Math.round(((Number(m.score) || 0) / Math.max(1, Number(m.maxScore) || 100)) * 100);
            const prev = prevPctByExam[m.exam];
            const delta = prev !== undefined ? pct - prev : null;
            prevPctByExam[m.exam] = pct;
            return { ...m, pct, delta };
          });

          tbody.innerHTML = [...withDelta]
            .reverse()
            .map((m) => {
              const deltaHtml =
                m.delta === null
                  ? ""
                  : `<span class="badge ${m.delta >= 0 ? "badge-emerald" : "badge-rose"}" style="margin-left:5px;">${m.delta >= 0 ? "▲ +" : "▼ "}${m.delta}%</span>`;
              return `
                <tr>
                  <td>${esc(m.date || "—")}</td>
                  <td><span class="badge badge-purple">${esc(m.exam)}</span></td>
                  <td>${m.mockUrl ? `<a href="${esc(utils.safeUrl(m.mockUrl))}" target="_blank" rel="noopener noreferrer" style="color:var(--cyan-text);">${esc(m.testName)} ↗</a>` : esc(m.testName)}</td>
                  <td><strong>${Number(m.score)}</strong>/${Number(m.maxScore)} <span class="text-muted">(${m.pct}%)</span>${deltaHtml}</td>
                  <td>${Number(m.accuracy) || 0}%</td>
                  <td>${Number(m.percentile) || 0}%ile</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px;">
                      ${m.weakSection ? `<span class="badge badge-amber">${esc(m.weakSection)}</span>` : ""}
                      <button type="button" class="icon-btn danger" data-mock-del="${esc(m.id)}" title="Delete mock">✕</button>
                    </div>
                  </td>
                </tr>`;
            })
            .join("");
        }
      }
    },

    init() {
      const dateInput = document.getElementById("mockDateInput");
      if (dateInput) dateInput.value = utils.date.formatDateISO(new Date());
      this.render();

      ["mockSubjQuant", "mockSubjReas", "mockSubjEng", "mockSubjGa"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", () => this.computeAutoTotal());
      });

      document.querySelectorAll("[data-mock-filter]").forEach((chip) => {
        chip.addEventListener("click", () => {
          examFilter = chip.dataset.mockFilter;
          document.querySelectorAll("[data-mock-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
          this.render();
        });
      });

      document.getElementById("mockLogForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        this.computeAutoTotal();
        const subjects = {
          quant: document.getElementById("mockSubjQuant")?.value.trim() || "",
          reasoning: document.getElementById("mockSubjReas")?.value.trim() || "",
          english: document.getElementById("mockSubjEng")?.value.trim() || "",
          ga: document.getElementById("mockSubjGa")?.value.trim() || "",
        };
        const timeSplit = {
          quant: document.getElementById("mockTimeQuant")?.value.trim() || "",
          reasoning: document.getElementById("mockTimeReas")?.value.trim() || "",
          english: document.getElementById("mockTimeEng")?.value.trim() || "",
          ga: document.getElementById("mockTimeGa")?.value.trim() || "",
        };
        const obj = {
          id: utils.uid("mock"),
          date: document.getElementById("mockDateInput").value || utils.date.formatDateISO(new Date()),
          exam: document.getElementById("mockExamSelect").value,
          testName: document.getElementById("mockNameInput").value.trim(),
          score: Number(document.getElementById("mockScoreInput").value),
          maxScore: Math.max(1, Number(document.getElementById("mockMaxInput").value) || 200),
          accuracy: Math.max(0, Math.min(100, Number(document.getElementById("mockAccuracyInput").value) || 0)),
          percentile: Math.max(0, Math.min(100, Number(document.getElementById("mockPercentileInput").value) || 0)),
          weakSection: document.getElementById("mockWeakInput").value.trim(),
          mockUrl: document.getElementById("mockUrlInput").value.trim(),
          subjects,
          timeSplit,
        };
        if (!obj.testName) return;
        const list = this.getMocks();
        list.push(obj);
        storage.setJSON(STORAGE_KEYS.mocks, list);
        e.target.reset();
        document.getElementById("mockDateInput").value = utils.date.formatDateISO(new Date());
        JobPrep.emit("data:changed");
        JobPrep.components.showToast(`Mock saved: ${obj.exam} (${obj.score}/${obj.maxScore})`, "success");
        JobPrep.integrations.googleSheets.post({ type: "mock", mock: obj }).catch(() => {});
      });

      document.getElementById("mockHistoryBody")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-mock-del]");
        if (!del) return;
        const id = del.dataset.mockDel;
        storage.setJSON(STORAGE_KEYS.mocks, this.getMocks().filter((m) => m.id !== id));
        JobPrep.emit("data:changed");
        JobPrep.components.showToast("Mock entry deleted.", "info");
        JobPrep.integrations.googleSheets.post({ type: "mock_delete", id }).catch(() => {});
      });

      document.getElementById("pullMocksBtn")?.addEventListener("click", async () => {
        try {
          const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "mocks" });
          if (res && res.status === "ok" && Array.isArray(res.mocks)) {
            storage.setJSON(STORAGE_KEYS.mocks, res.mocks);
            JobPrep.emit("data:changed");
            JobPrep.components.showToast(`Pulled ${res.mocks.length} mocks from Sheet!`, "success");
          }
        } catch {
          JobPrep.components.showToast("Could not pull mocks right now.", "warn");
        }
      });

      document.getElementById("syncMocksBtn")?.addEventListener("click", async () => {
        const mocks = this.getMocks();
        try {
          await JobPrep.integrations.googleSheets.post({ type: "mocks_batch", mocks });
          JobPrep.components.showToast(`Synced ${mocks.length} mocks to Google Sheets!`, "success");
        } catch {
          JobPrep.components.showToast("Mock sync failed.", "error");
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.mockTests = mockTests;
})();
