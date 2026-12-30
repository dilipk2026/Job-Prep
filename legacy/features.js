(() => {
  "use strict";

  /* -------------------------------------------------------------------------- */
  /*  Unified Exam Study Tracker — v3 Feature Modules                           */
  /*   1. View Tabs (Dashboard / Mock Tracker / Revision & Heatmap)             */
  /*   2. Exam Countdown Widget (D-Day Tracker)                                 */
  /*   3. Current Affairs Quick Links Bar                                       */
  /*   4. Mock Test Score & Percentile Tracker + SVG Line Chart + Sheet Sync    */
  /*   5. Spaced-Repetition Mistake Queue (1–3–7–21 Days)                       */
  /*   6. Subject-Wise Weak Area Heatmap + Sunday Priority Banner               */
  /*   7. PWA Install Prompt & Service Worker Registration                      */
  /* -------------------------------------------------------------------------- */

  const KEYS = {
    exams: "examTracker_exams_v3",
    links: "examTracker_quickLinks_v3",
    mockLinks: "examTracker_mockLinks_v4",
    mocks: "examTracker_mocks_v3",
    srs: "examTracker_srs_v3",
  };

  const DEFAULT_MOCK_LINKS = [
    { id: "ml_testbook", label: "Testbook Mocks", url: "https://testbook.com/" },
    { id: "ml_olive", label: "Oliveboard", url: "https://www.oliveboard.in/" },
    { id: "ml_adda", label: "Adda247", url: "https://www.adda247.com/" },
    { id: "ml_pm", label: "PracticeMock", url: "https://www.practicemock.com/" },
    { id: "ml_sk", label: "Smartkeeda", url: "https://www.smartkeeda.com/" },
    { id: "ml_guidely", label: "Guidely", url: "https://guidely.in/" },
  ];

  const SRS_STAGES = [1, 3, 7, 21]; // Days

  const DEFAULT_EXAMS = [
    { id: "exam_ssc", name: "SSC CGL Tier-1", date: offsetDateISO(120) },
    { id: "exam_bank", name: "IBPS PO Prelims", date: offsetDateISO(150) },
    { id: "exam_rail", name: "RRB NTPC CBT-1", date: offsetDateISO(180) },
  ];

  const DEFAULT_LINKS = [
    { id: "lnk_pib", label: "PIB News", url: "https://pib.gov.in/" },
    { id: "lnk_rbi", label: "RBI Releases", url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx" },
    { id: "lnk_ssc", label: "SSC Official", url: "https://ssc.gov.in/" },
    { id: "lnk_ibps", label: "IBPS Portal", url: "https://www.ibps.in/" },
  ];

  function offsetDateISO(daysFromNow) {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function addDaysToISO(iso, days) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function daysUntil(iso) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = String(iso || "").split("-").map(Number);
    if (!y || !m || !d) return null;
    const target = new Date(y, m - 1, d);
    return Math.ceil((target - today) / 86400000);
  }

  function initFeatures() {
    const bridge = window.ExamTrackerBridge;
    if (!bridge) return;
    const { storage, showToast, getScriptUrl, fetchJson, formatDateISO, addSyncLog } = bridge;

    let exams = storage.getJSON(KEYS.exams, null);
    if (!Array.isArray(exams) || exams.length === 0) {
      exams = DEFAULT_EXAMS;
      storage.setJSON(KEYS.exams, exams);
    }

    let links = storage.getJSON(KEYS.links, null);
    if (!Array.isArray(links)) {
      links = DEFAULT_LINKS;
      storage.setJSON(KEYS.links, links);
    }

    let mockLinks = storage.getJSON(KEYS.mockLinks, null);
    if (!Array.isArray(mockLinks) || mockLinks.length === 0) {
      mockLinks = DEFAULT_MOCK_LINKS;
      storage.setJSON(KEYS.mockLinks, mockLinks);
    }

    let mocks = storage.getJSON(KEYS.mocks, []);
    if (!Array.isArray(mocks)) mocks = [];

    let srsCards = storage.getJSON(KEYS.srs, []);
    if (!Array.isArray(srsCards)) srsCards = [];

    let mockFilter = "all";
    let activeSrsId = null;
    let deferredInstallPrompt = null;

    const el = {
      installPwaBtn: document.getElementById("installPwaBtn"),
      manageExamsBtn: document.getElementById("manageExamsBtn"),
      examCountdownGrid: document.getElementById("examCountdownGrid"),
      examModal: document.getElementById("examModal"),
      closeExamModalBtn: document.getElementById("closeExamModalBtn"),
      examAddForm: document.getElementById("examAddForm"),
      examNameInput: document.getElementById("examNameInput"),
      examDateInput: document.getElementById("examDateInput"),
      examManageList: document.getElementById("examManageList"),

      quickLinksList: document.getElementById("quickLinksList"),
      addQuickLinkBtn: document.getElementById("addQuickLinkBtn"),
      quickLinkModal: document.getElementById("quickLinkModal"),
      closeQuickLinkBtn: document.getElementById("closeQuickLinkBtn"),
      quickLinkForm: document.getElementById("quickLinkForm"),
      quickLinkLabelInput: document.getElementById("quickLinkLabelInput"),
      quickLinkUrlInput: document.getElementById("quickLinkUrlInput"),

      tabTodoCount: document.getElementById("tabTodoCount"),
      tabMockCount: document.getElementById("tabMockCount"),
      tabDueCount: document.getElementById("tabDueCount"),
      viewDashboard: document.getElementById("viewDashboard"),
      viewTodo: document.getElementById("viewTodo"),
      viewMocks: document.getElementById("viewMocks"),
      viewCA: document.getElementById("viewCA"),
      viewRevision: document.getElementById("viewRevision"),
      todoSection: document.getElementById("todoSection"),
      todoDashboardAnchor: document.getElementById("todoDashboardAnchor"),
      todoDedicatedSlot: document.getElementById("todoDedicatedSlot"),

      mockLinksList: document.getElementById("mockLinksList"),
      mockLinkForm: document.getElementById("mockLinkForm"),
      mockLinkLabelInput: document.getElementById("mockLinkLabelInput"),
      mockLinkUrlInput: document.getElementById("mockLinkUrlInput"),
      mockUrlInput: document.getElementById("mockUrlInput"),

      mockLogForm: document.getElementById("mockLogForm"),
      mockExamSelect: document.getElementById("mockExamSelect"),
      mockDateInput: document.getElementById("mockDateInput"),
      mockTestNameInput: document.getElementById("mockTestNameInput"),
      mockScoreInput: document.getElementById("mockScoreInput"),
      mockMaxInput: document.getElementById("mockMaxInput"),
      mockAccuracyInput: document.getElementById("mockAccuracyInput"),
      mockPercentileInput: document.getElementById("mockPercentileInput"),
      mockWeakSectionInput: document.getElementById("mockWeakSectionInput"),
      pullMocksBtn: document.getElementById("pullMocksBtn"),
      syncAllMocksBtn: document.getElementById("syncAllMocksBtn"),
      mockChartSummary: document.getElementById("mockChartSummary"),
      mockTrendChart: document.getElementById("mockTrendChart"),
      mockAvgScore: document.getElementById("mockAvgScore"),
      mockAvgAcc: document.getElementById("mockAvgAcc"),
      mockAvgPct: document.getElementById("mockAvgPct"),
      mockBestScore: document.getElementById("mockBestScore"),
      mockHistoryBody: document.getElementById("mockHistoryBody"),
      mockEmptyState: document.getElementById("mockEmptyState"),

      sendNoteToSrsBtn: document.getElementById("sendNoteToSrsBtn"),
      srsDueBadge: document.getElementById("srsDueBadge"),
      srsReviewBox: document.getElementById("srsReviewBox"),
      srsCardSubject: document.getElementById("srsCardSubject"),
      srsCardStage: document.getElementById("srsCardStage"),
      srsCardFront: document.getElementById("srsCardFront"),
      srsCardBack: document.getElementById("srsCardBack"),
      srsRevealBtn: document.getElementById("srsRevealBtn"),
      srsGradeRow: document.getElementById("srsGradeRow"),
      srsAgainBtn: document.getElementById("srsAgainBtn"),
      srsGoodBtn: document.getElementById("srsGoodBtn"),
      srsAllCaughtUp: document.getElementById("srsAllCaughtUp"),
      srsAddForm: document.getElementById("srsAddForm"),
      srsFrontInput: document.getElementById("srsFrontInput"),
      srsBackInput: document.getElementById("srsBackInput"),
      srsSubjectInput: document.getElementById("srsSubjectInput"),
      srsQueueList: document.getElementById("srsQueueList"),

      sundayPriorityBanner: document.getElementById("sundayPriorityBanner"),
      weakHeatmapGrid: document.getElementById("weakHeatmapGrid"),
    };

    /* ------------------------ 1. View Tabs Switcher ------------------------ */
    function updateTodoTabCount() {
      const pendingEl = document.getElementById("filterCountPending");
      if (el.tabTodoCount && pendingEl) {
        el.tabTodoCount.textContent = pendingEl.textContent || "0";
      }
    }

    function switchView(viewName) {
      document.querySelectorAll(".view-tab, .mobile-nav-btn").forEach((t) => {
        const active = t.dataset.view === viewName;
        t.classList.toggle("is-active", active);
        if (t.classList.contains("view-tab")) {
          t.setAttribute("aria-selected", String(active));
        }
      });

      // Move single live #todoSection cleanly between Dashboard and dedicated To-Do tab
      if (el.todoSection) {
        if (viewName === "todo" && el.todoDedicatedSlot && el.todoSection.parentElement !== el.todoDedicatedSlot) {
          el.todoDedicatedSlot.appendChild(el.todoSection);
        } else if (viewName === "dashboard" && el.todoDashboardAnchor && el.todoSection.parentElement !== el.todoDashboardAnchor) {
          el.todoDashboardAnchor.appendChild(el.todoSection);
        }
      }

      el.viewDashboard.classList.toggle("hidden", viewName !== "dashboard");
      if (el.viewTodo) el.viewTodo.classList.toggle("hidden", viewName !== "todo");
      el.viewMocks.classList.toggle("hidden", viewName !== "mocks");
      if (el.viewCA) el.viewCA.classList.toggle("hidden", viewName !== "ca");
      el.viewRevision.classList.toggle("hidden", viewName !== "revision");
      updateTodoTabCount();
      if (viewName === "mocks") { renderMockLinks(); renderMocks(); }
      if (viewName === "ca" && window.ExamTrackerCA) window.ExamTrackerCA.render();
      if (viewName === "revision") { renderSrs(); renderHeatmap(); }
      if (window.innerWidth <= 640) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    document.querySelectorAll(".view-tab, .mobile-nav-btn").forEach((tab) => {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    });

    /* --------------------- 2. Exam Countdowns (D-Day) ---------------------- */
    function renderExams() {
      el.examCountdownGrid.innerHTML = "";
      el.examManageList.innerHTML = "";

      const sorted = [...exams].sort((a, b) => (a.date < b.date ? -1 : 1));
      sorted.forEach((ex) => {
        const left = daysUntil(ex.date);
        const card = document.createElement("div");
        card.className = "countdown-card";
        if (left !== null && left <= 30 && left >= 0) card.classList.add("is-urgent");

        const info = document.createElement("div");
        const nm = document.createElement("div"); nm.className = "countdown-name"; nm.textContent = ex.name;
        const dt = document.createElement("div"); dt.className = "countdown-date"; dt.textContent = ex.date;
        info.append(nm, dt);

        const right = document.createElement("div");
        right.className = "countdown-days";
        right.textContent = left === null ? "—" : (left < 0 ? "Done" : (left === 0 ? "TODAY" : `${left}d`));
        const sub = document.createElement("span");
        sub.textContent = left > 0 ? "remaining" : (left === 0 ? "good luck!" : "passed");
        right.appendChild(sub);

        card.append(info, right);
        el.examCountdownGrid.appendChild(card);

        // Manage modal row
        const li = document.createElement("li");
        li.className = "manage-item";
        const span = document.createElement("span");
        span.textContent = `${ex.name} • ${ex.date}`;
        const del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn-ghost btn-sm";
        del.textContent = "Remove";
        del.addEventListener("click", () => {
          exams = exams.filter((x) => x.id !== ex.id);
          storage.setJSON(KEYS.exams, exams);
          renderExams();
        });
        li.append(span, del);
        el.examManageList.appendChild(li);
      });
    }

    el.manageExamsBtn.addEventListener("click", () => el.examModal.classList.remove("hidden"));
    el.closeExamModalBtn.addEventListener("click", () => el.examModal.classList.add("hidden"));
    el.examModal.addEventListener("click", (e) => { if (e.target === el.examModal) el.examModal.classList.add("hidden"); });
    el.examAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = el.examNameInput.value.trim();
      const date = el.examDateInput.value;
      if (!name || !date) return;
      const existing = exams.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (existing) existing.date = date;
      else exams.push({ id: `exam_${Date.now()}`, name, date });
      storage.setJSON(KEYS.exams, exams);
      el.examNameInput.value = "";
      el.examDateInput.value = "";
      renderExams();
      showToast(`Countdown updated: ${name}`);
    });

    /* ------------------- 3. Current Affairs Quick Links -------------------- */
    function renderQuickLinks() {
      el.quickLinksList.innerHTML = "";
      links.forEach((lnk) => {
        const wrap = document.createElement("span");
        wrap.className = "quicklink-chip";

        const a = document.createElement("a");
        a.href = lnk.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${lnk.label} ↗`;
        a.style.color = "inherit";
        a.style.textDecoration = "none";

        const del = document.createElement("button");
        del.type = "button";
        del.className = "quicklink-del";
        del.textContent = "×";
        del.title = `Remove ${lnk.label}`;
        del.addEventListener("click", () => {
          links = links.filter((x) => x.id !== lnk.id);
          storage.setJSON(KEYS.links, links);
          renderQuickLinks();
        });

        wrap.append(a, del);
        el.quickLinksList.appendChild(wrap);
      });
    }

    el.addQuickLinkBtn.addEventListener("click", () => el.quickLinkModal.classList.remove("hidden"));
    el.closeQuickLinkBtn.addEventListener("click", () => el.quickLinkModal.classList.add("hidden"));
    el.quickLinkModal.addEventListener("click", (e) => { if (e.target === el.quickLinkModal) el.quickLinkModal.classList.add("hidden"); });
    el.quickLinkForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const label = el.quickLinkLabelInput.value.trim();
      const url = el.quickLinkUrlInput.value.trim();
      if (!label || !/^https?:\/\//i.test(url)) {
        showToast("Enter a valid http(s) URL");
        return;
      }
      links.push({ id: `lnk_${Date.now()}`, label, url });
      storage.setJSON(KEYS.links, links);
      el.quickLinkLabelInput.value = "";
      el.quickLinkUrlInput.value = "";
      el.quickLinkModal.classList.add("hidden");
      renderQuickLinks();
      showToast(`Quick link "${label}" added`);
    });

    /* ----------------- 4a. Mock Test Portals & Direct Links ---------------- */
    function renderMockLinks() {
      if (!el.mockLinksList) return;
      el.mockLinksList.innerHTML = "";
      mockLinks.forEach((lnk) => {
        const chip = document.createElement("span");
        chip.className = "mock-link-chip";

        const a = document.createElement("a");
        a.href = lnk.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${lnk.label} ↗`;

        const del = document.createElement("button");
        del.type = "button";
        del.className = "quicklink-del";
        del.textContent = "×";
        del.title = `Remove ${lnk.label}`;
        del.addEventListener("click", () => {
          mockLinks = mockLinks.filter((x) => x.id !== lnk.id);
          storage.setJSON(KEYS.mockLinks, mockLinks);
          renderMockLinks();
        });

        chip.append(a, del);
        el.mockLinksList.appendChild(chip);
      });
    }

    if (el.mockLinkForm) {
      el.mockLinkForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const label = el.mockLinkLabelInput.value.trim();
        const url = el.mockLinkUrlInput.value.trim();
        if (!label || !/^https?:\/\//i.test(url)) {
          showToast("Enter a valid http(s) mock link URL");
          return;
        }
        mockLinks.push({ id: `ml_${Date.now()}`, label, url });
        storage.setJSON(KEYS.mockLinks, mockLinks);
        el.mockLinkLabelInput.value = "";
        el.mockLinkUrlInput.value = "";
        renderMockLinks();
        showToast(`Mock link "${label}" added!`);
      });
    }

    /* ------------- 4. Mock Test Score & Percentile Tracker ----------------- */
    async function pushMockToSheet(mockObj) {
      const url = getScriptUrl();
      if (!url || !navigator.onLine) return;
      try {
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "mock", mock: mockObj }),
        });
        addSyncLog("ok", `Mock synced: ${mockObj.exam}`);
      } catch {
        // Silent retry available via Sync All Mocks
      }
    }

    function renderMockSvgChart(list) {
      el.mockTrendChart.innerHTML = "";
      if (list.length === 0) {
        const msg = document.createElement("span");
        msg.className = "field-hint";
        msg.textContent = "Add a mock test score to plot your trend line.";
        el.mockTrendChart.appendChild(msg);
        return;
      }

      const sorted = [...list].sort((a, b) => (a.date < b.date ? -1 : 1));
      const W = 520, H = 190, PAD_X = 40, PAD_Y = 22;
      const plotW = W - PAD_X * 2;
      const plotH = H - PAD_Y * 2;

      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      // Horizontal grid lines (0, 50, 100%)
      [0, 50, 100].forEach((val) => {
        const y = PAD_Y + plotH * (1 - val / 100);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", PAD_X);
        line.setAttribute("x2", W - PAD_X);
        line.setAttribute("y1", y);
        line.setAttribute("y2", y);
        line.setAttribute("stroke", "rgba(148,163,184,0.2)");
        line.setAttribute("stroke-dasharray", "4 4");
        svg.appendChild(line);

        const lbl = document.createElementNS(svgNS, "text");
        lbl.setAttribute("x", 6);
        lbl.setAttribute("y", y + 4);
        lbl.setAttribute("fill", "#94a3b8");
        lbl.setAttribute("font-size", "10");
        lbl.textContent = `${val}%`;
        svg.appendChild(lbl);
      });

      const points = sorted.map((m, i) => {
        const x = sorted.length === 1 ? W / 2 : PAD_X + (i / (sorted.length - 1)) * plotW;
        const pct = Math.max(0, Math.min(100, (Number(m.score) / Math.max(1, Number(m.maxScore))) * 100));
        const y = PAD_Y + plotH * (1 - pct / 100);
        return { x, y, pct: Math.round(pct * 10) / 10, label: m.date.slice(5), exam: m.exam };
      });

      if (points.length > 1) {
        const poly = document.createElementNS(svgNS, "polyline");
        poly.setAttribute("fill", "none");
        poly.setAttribute("stroke", "#6366f1");
        poly.setAttribute("stroke-width", "3");
        poly.setAttribute("stroke-linejoin", "round");
        poly.setAttribute("stroke-linecap", "round");
        poly.setAttribute("points", points.map((p) => `${p.x},${p.y}`).join(" "));
        svg.appendChild(poly);
      }

      points.forEach((p) => {
        const dot = document.createElementNS(svgNS, "circle");
        dot.setAttribute("cx", p.x);
        dot.setAttribute("cy", p.y);
        dot.setAttribute("r", "5");
        dot.setAttribute("fill", "#10b981");
        dot.setAttribute("stroke", "#0b0f17");
        dot.setAttribute("stroke-width", "2");
        const title = document.createElementNS(svgNS, "title");
        title.textContent = `${p.exam} (${p.label}): ${p.pct}%`;
        dot.appendChild(title);
        svg.appendChild(dot);

        const valTxt = document.createElementNS(svgNS, "text");
        valTxt.setAttribute("x", p.x);
        valTxt.setAttribute("y", Math.max(12, p.y - 9));
        valTxt.setAttribute("text-anchor", "middle");
        valTxt.setAttribute("fill", "#94a3b8");
        valTxt.setAttribute("font-size", "10");
        valTxt.textContent = `${p.pct}%`;
        svg.appendChild(valTxt);
      });

      el.mockTrendChart.appendChild(svg);
    }

    function renderMocks() {
      el.tabMockCount.textContent = String(mocks.length);
      document.querySelectorAll(".mock-filter-chip").forEach((c) => {
        c.classList.toggle("is-active", c.dataset.mockFilter === mockFilter);
      });

      const filtered = mockFilter === "all" ? mocks : mocks.filter((m) => m.exam === mockFilter);
      renderMockSvgChart(filtered);

      if (filtered.length > 0) {
        const pcts = filtered.map((m) => (m.score / Math.max(1, m.maxScore)) * 100);
        const avgS = pcts.reduce((a, b) => a + b, 0) / pcts.length;
        const avgA = filtered.reduce((a, m) => a + (Number(m.accuracy) || 0), 0) / filtered.length;
        const avgP = filtered.reduce((a, m) => a + (Number(m.percentile) || 0), 0) / filtered.length;
        el.mockAvgScore.textContent = `${avgS.toFixed(1)}%`;
        el.mockAvgAcc.textContent = `${avgA.toFixed(1)}%`;
        el.mockAvgPct.textContent = `${avgP.toFixed(1)}`;
        el.mockBestScore.textContent = `${Math.max(...pcts).toFixed(1)}%`;
        el.mockChartSummary.textContent = `Showing ${filtered.length} mock test${filtered.length === 1 ? "" : "s"}`;
      } else {
        el.mockAvgScore.textContent = "—";
        el.mockAvgAcc.textContent = "—";
        el.mockAvgPct.textContent = "—";
        el.mockBestScore.textContent = "—";
        el.mockChartSummary.textContent = "Log your first mock test to view trends";
      }

      el.mockHistoryBody.innerHTML = "";
      el.mockEmptyState.classList.toggle("hidden", filtered.length > 0);
      const sortedDesc = [...filtered].sort((a, b) => (a.date < b.date ? 1 : -1));
      sortedDesc.forEach((m) => {
        const tr = document.createElement("tr");
        const pct = Math.round((m.score / Math.max(1, m.maxScore)) * 1000) / 10;
        const cells = [m.date, m.exam, m.testName, `${m.score}/${m.maxScore} (${pct}%)`, `${m.accuracy}%`, `${m.percentile}`, m.weakSection || "—"];
        cells.forEach((txt, idx) => {
          const td = document.createElement("td");
          if (idx === 2 && m.mockUrl && /^https?:\/\//i.test(m.mockUrl)) {
            const a = document.createElement("a");
            a.className = "ca-source-link";
            a.href = m.mockUrl;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.textContent = `${txt} ↗`;
            td.appendChild(a);
          } else {
            td.textContent = txt;
          }
          tr.appendChild(td);
        });
        const act = document.createElement("td");
        const del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn-ghost btn-sm";
        del.textContent = "Delete";
        del.addEventListener("click", () => {
          mocks = mocks.filter((x) => x.id !== m.id);
          storage.setJSON(KEYS.mocks, mocks);
          renderMocks();
          const url = getScriptUrl();
          if (url && navigator.onLine) {
            fetch(url, {
              method: "POST",
              mode: "no-cors",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ type: "mock_delete", id: m.id }),
            }).then(() => addSyncLog("ok", `Mock deleted on Sheet`)).catch(() => {});
          }
          showToast("Mock deleted (syncing to Sheet)");
        });
        act.appendChild(del);
        tr.appendChild(act);
        el.mockHistoryBody.appendChild(tr);
      });
    }

    el.mockDateInput.value = formatDateISO(new Date());
    document.querySelectorAll(".mock-filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        mockFilter = chip.dataset.mockFilter || "all";
        renderMocks();
      });
    });

    el.mockLogForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const mockObj = {
        id: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: el.mockDateInput.value,
        exam: el.mockExamSelect.value,
        testName: el.mockTestNameInput.value.trim(),
        score: Number(el.mockScoreInput.value),
        maxScore: Math.max(1, Number(el.mockMaxInput.value) || 200),
        accuracy: Number(el.mockAccuracyInput.value),
        percentile: Number(el.mockPercentileInput.value),
        weakSection: el.mockWeakSectionInput.value.trim(),
        mockUrl: (el.mockUrlInput && el.mockUrlInput.value.trim()) || "",
      };
      mocks.push(mockObj);
      storage.setJSON(KEYS.mocks, mocks);
      el.mockTestNameInput.value = "";
      el.mockScoreInput.value = "";
      el.mockAccuracyInput.value = "";
      el.mockPercentileInput.value = "";
      el.mockWeakSectionInput.value = "";
      if (el.mockUrlInput) el.mockUrlInput.value = "";
      renderMocks();
      pushMockToSheet(mockObj);
      showToast(`Mock saved: ${mockObj.exam} (${mockObj.score}/${mockObj.maxScore})`);
    });

    el.syncAllMocksBtn.addEventListener("click", async () => {
      const url = getScriptUrl();
      if (!url) { showToast("Set SHEET_CONFIG.scriptUrl in app.js first"); return; }
      if (mocks.length === 0) { showToast("No mocks to sync"); return; }
      try {
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "mocks_batch", mocks }),
        });
        addSyncLog("ok", `Synced ${mocks.length} mocks`);
        showToast(`Synced ${mocks.length} mock tests to MockScores tab!`);
      } catch {
        showToast("Mock batch sync failed");
      }
    });

    el.pullMocksBtn.addEventListener("click", async () => {
      const url = getScriptUrl();
      if (!url) { showToast("Set SHEET_CONFIG.scriptUrl in app.js first"); return; }
      try {
        const res = await fetchJson(url, { action: "mocks" });
        if (res && res.status === "ok" && Array.isArray(res.mocks)) {
          mocks = res.mocks;
          storage.setJSON(KEYS.mocks, mocks);
          renderMocks();
          showToast(`Pulled ${mocks.length} mocks from Sheet!`);
        } else {
          showToast("Ensure Code.gs v3 is deployed");
        }
      } catch {
        showToast("Could not pull mocks from Sheet");
      }
    });

    /* ------------- 5. Spaced-Repetition Queue (1–3–7–21 Days) -------------- */
    function getDueCards() {
      const todayISO = formatDateISO(new Date());
      return srsCards.filter((c) => !c.mastered && c.dueDate <= todayISO);
    }

    function renderSrs() {
      const due = getDueCards();
      el.tabDueCount.textContent = String(due.length);
      el.srsDueBadge.textContent = `${due.length} due today`;
      el.srsDueBadge.className = `badge ${due.length > 0 ? "badge-amber" : "badge-emerald"}`;

      if (due.length > 0) {
        const card = due[0];
        activeSrsId = card.id;
        el.srsReviewBox.classList.remove("hidden");
        el.srsAllCaughtUp.classList.add("hidden");
        el.srsCardSubject.textContent = card.subject || "General";
        el.srsCardStage.textContent = `Day ${SRS_STAGES[card.stageIndex] || 21}`;
        el.srsCardFront.textContent = card.front;
        el.srsCardBack.textContent = card.back;
        el.srsCardBack.classList.add("hidden");
        el.srsRevealBtn.classList.remove("hidden");
        el.srsGradeRow.classList.add("hidden");
      } else {
        activeSrsId = null;
        el.srsReviewBox.classList.add("hidden");
        el.srsAllCaughtUp.classList.remove("hidden");
      }

      el.srsQueueList.innerHTML = "";
      srsCards.forEach((c) => {
        const li = document.createElement("li");
        li.className = "srs-queue-item";
        const left = document.createElement("span");
        left.textContent = `${c.subject}: ${c.front.slice(0, 46)}${c.front.length > 46 ? "…" : ""}`;
        const right = document.createElement("div");
        right.style.display = "flex"; right.style.alignItems = "center"; right.style.gap = "6px";
        const st = document.createElement("span");
        st.className = `badge ${c.mastered ? "badge-emerald" : "badge-slate"}`;
        st.textContent = c.mastered ? "Mastered" : `Due ${c.dueDate}`;
        const del = document.createElement("button");
        del.type = "button"; del.className = "quicklink-del"; del.textContent = "×";
        del.addEventListener("click", () => {
          srsCards = srsCards.filter((x) => x.id !== c.id);
          storage.setJSON(KEYS.srs, srsCards);
          renderSrs();
        });
        right.append(st, del);
        li.append(left, right);
        el.srsQueueList.appendChild(li);
      });
    }

    el.srsRevealBtn.addEventListener("click", () => {
      el.srsCardBack.classList.remove("hidden");
      el.srsRevealBtn.classList.add("hidden");
      el.srsGradeRow.classList.remove("hidden");
    });

    el.srsAgainBtn.addEventListener("click", () => {
      const card = srsCards.find((c) => c.id === activeSrsId);
      if (!card) return;
      card.stageIndex = 0;
      card.dueDate = addDaysToISO(formatDateISO(new Date()), 1);
      storage.setJSON(KEYS.srs, srsCards);
      renderSrs();
      showToast("Reset to Day 1 — see you tomorrow!");
    });

    el.srsGoodBtn.addEventListener("click", () => {
      const card = srsCards.find((c) => c.id === activeSrsId);
      if (!card) return;
      const nextIdx = card.stageIndex + 1;
      if (nextIdx >= SRS_STAGES.length) {
        card.mastered = true;
        showToast("Card mastered! (Completed 1–3–7–21 cycle)");
      } else {
        card.stageIndex = nextIdx;
        card.dueDate = addDaysToISO(formatDateISO(new Date()), SRS_STAGES[nextIdx]);
        showToast(`Scheduled next review in ${SRS_STAGES[nextIdx]} days`);
      }
      storage.setJSON(KEYS.srs, srsCards);
      renderSrs();
    });

    el.srsAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const front = el.srsFrontInput.value.trim();
      const back = el.srsBackInput.value.trim();
      if (!front || !back) return;
      srsCards.push({
        id: `srs_${Date.now()}`,
        front,
        back,
        subject: el.srsSubjectInput.value,
        stageIndex: 0,
        dueDate: formatDateISO(new Date()),
        mastered: false,
      });
      storage.setJSON(KEYS.srs, srsCards);
      el.srsFrontInput.value = "";
      el.srsBackInput.value = "";
      renderSrs();
      showToast("Added to 1–3–7–21 revision queue!");
    });

    el.sendNoteToSrsBtn.addEventListener("click", () => {
      const note = String(bridge.getNotes() || "").trim();
      if (!note) {
        showToast("Write a mistake or formula in notes first.");
        return;
      }
      el.srsFrontInput.value = note.slice(0, 120);
      switchView("revision");
      el.srsBackInput.focus();
      showToast("Note loaded — add the correct shortcut/answer!");
    });

    /* ---------------- 6. Subject-Wise Weak Area Heatmap -------------------- */
    function renderHeatmap() {
      const allTasks = bridge.getAllSavedTasks();
      const buckets = {};
      allTasks.forEach((t) => {
        if (!t || !t.confidence) return;
        const subj = t.category || "General";
        if (!buckets[subj]) buckets[subj] = { strong: 0, medium: 0, weak: 0 };
        buckets[subj][t.confidence]++;
      });

      el.weakHeatmapGrid.innerHTML = "";
      const entries = Object.entries(buckets);
      if (entries.length === 0) {
        el.sundayPriorityBanner.textContent =
          "Tag tasks on the Dashboard as S (Strong), M (Medium), or W (Weak) to highlight priority chapters for Sunday Block 2 & Block 3!";
        return;
      }

      const sorted = entries.sort((a, b) => (b[1].weak * 2 + b[1].medium) - (a[1].weak * 2 + a[1].medium));
      const topWeak = sorted.filter(([, v]) => v.weak > 0).map(([k]) => k).slice(0, 3);
      el.sundayPriorityBanner.textContent = topWeak.length > 0
        ? `Sunday Block 2 & 3 Priority Focus: ${topWeak.join(" • ")}`
        : "Great balance! No weak-tagged subjects right now — keep maintaining with Sunday mocks.";

      sorted.forEach(([subj, stats]) => {
        const tile = document.createElement("div");
        tile.className = "heatmap-tile";
        if (stats.weak > stats.strong) tile.classList.add("is-weak");
        else if (stats.medium > stats.strong) tile.classList.add("is-medium");
        else tile.classList.add("is-strong");

        const name = document.createElement("div");
        name.className = "heatmap-subject";
        name.textContent = subj;

        const st = document.createElement("div");
        st.className = "heatmap-stats";
        st.textContent = `Strong: ${stats.strong} • Medium: ${stats.medium} • Weak: ${stats.weak}`;

        tile.append(name, st);
        el.weakHeatmapGrid.appendChild(tile);
      });
    }

    /* ---------------- 8. JSON Import / Restore + AppState Cloud Sync ------- */
    const importJsonBtn = document.getElementById("importJsonBtn");
    const importJsonInput = document.getElementById("importJsonInput");
    const pushAppStateBtn = document.getElementById("pushAppStateBtn");
    const pullAppStateBtn = document.getElementById("pullAppStateBtn");

    function collectAppStatePayload() {
      return {
        exams,
        links,
        mockLinks,
        srsCards,
        habits: storage.getJSON("examTracker_habits_v3", []),
      };
    }

    function applyAppStatePayload(data) {
      if (!data || typeof data !== "object") return;
      if (Array.isArray(data.exams)) { exams = data.exams; storage.setJSON(KEYS.exams, exams); }
      if (Array.isArray(data.links)) { links = data.links; storage.setJSON(KEYS.links, links); }
      if (Array.isArray(data.mockLinks)) { mockLinks = data.mockLinks; storage.setJSON(KEYS.mockLinks, mockLinks); }
      if (Array.isArray(data.srsCards)) { srsCards = data.srsCards; storage.setJSON(KEYS.srs, srsCards); }
      if (Array.isArray(data.habits)) { storage.setJSON("examTracker_habits_v3", data.habits); }
      renderExams();
      renderQuickLinks();
      renderMockLinks();
      renderSrs();
      renderHeatmap();
    }

    if (pushAppStateBtn) {
      pushAppStateBtn.addEventListener("click", async () => {
        const url = getScriptUrl();
        if (!url) { showToast("Set SHEET_CONFIG.scriptUrl in app.js first"); return; }
        pushAppStateBtn.disabled = true;
        try {
          await fetch(url, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ type: "appstate", data: collectAppStatePayload() }),
          });
          addSyncLog("ok", "Settings synced (AppState)");
          showToast("All SRS cards, habits, exams & links synced to Sheet!");
        } catch {
          showToast("Settings sync failed");
        } finally {
          pushAppStateBtn.disabled = false;
        }
      });
    }

    if (pullAppStateBtn) {
      pullAppStateBtn.addEventListener("click", async () => {
        const url = getScriptUrl();
        if (!url) { showToast("Set SHEET_CONFIG.scriptUrl in app.js first"); return; }
        pullAppStateBtn.disabled = true;
        try {
          const res = await fetchJson(url, { action: "appstate" });
          if (res && res.status === "ok" && res.data) {
            applyAppStatePayload(res.data);
            addSyncLog("ok", "Settings restored (AppState)");
            showToast("Restored SRS, habits, exams & links! Refresh to apply habits.");
          } else {
            showToast("Deploy Code.gs v5 to restore AppState");
          }
        } catch {
          showToast("Could not restore settings from Sheet");
        } finally {
          pullAppStateBtn.disabled = false;
        }
      });
    }

    if (importJsonBtn && importJsonInput) {
      importJsonBtn.addEventListener("click", () => importJsonInput.click());
      importJsonInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (parsed.days && typeof parsed.days === "object") {
            Object.entries(parsed.days).forEach(([iso, dayData]) => {
              if (Array.isArray(dayData.tasks)) storage.setJSON(`examTracker_tasks_v1_${iso}`, dayData.tasks);
              if (typeof dayData.notes === "string") storage.set(`examTracker_notes_v2_${iso}`, dayData.notes);
              if (typeof dayData.focusMinutes === "number") storage.set(`examTracker_focus_v2_${iso}`, String(dayData.focusMinutes));
            });
          }
          if (parsed.alarm) storage.setJSON("examTracker_alarm_v1", parsed.alarm);
          if (parsed.sound) storage.setJSON("examTracker_sound_v2", parsed.sound);
          if (parsed.timerPrefs) storage.setJSON("examTracker_timerPrefs_v2", parsed.timerPrefs);
          if (parsed.appState) applyAppStatePayload(parsed.appState);
          if (Array.isArray(parsed.mocks)) { mocks = parsed.mocks; storage.setJSON(KEYS.mocks, mocks); }
          if (Array.isArray(parsed.currentAffairs)) storage.setJSON("examTracker_currentAffairs_v4", parsed.currentAffairs);
          showToast("Backup restored! Reloading tracker…");
          window.setTimeout(() => window.location.reload(), 900);
        } catch {
          showToast("Invalid JSON backup file.");
        } finally {
          importJsonInput.value = "";
        }
      });
    }

    /* ---------------- 7. PWA Install & Service Worker ---------------------- */
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      el.installPwaBtn.classList.remove("hidden");
    });

    el.installPwaBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch {}
      deferredInstallPrompt = null;
      el.installPwaBtn.classList.add("hidden");
    });

    bridge.addSrsCard = (front, back, subject) => {
      if (!front) return;
      srsCards.push({
        id: `srs_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        front,
        back: back || "Revise key fact from Current Affairs log.",
        subject: subject || "Current Affairs",
        stageIndex: 0,
        dueDate: formatDateISO(new Date()),
        mastered: false,
      });
      storage.setJSON(KEYS.srs, srsCards);
      renderSrs();
    };

    bridge.registerV3({
      onTasksChanged: () => {
        updateTodoTabCount();
        if (!el.viewRevision.classList.contains("hidden")) renderHeatmap();
      },
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        el.examModal.classList.add("hidden");
        el.quickLinkModal.classList.add("hidden");
      }
    });

    renderExams();
    renderQuickLinks();
    renderMockLinks();
    renderMocks();
    renderSrs();
    renderHeatmap();
    updateTodoTabCount();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFeatures);
  } else {
    initFeatures();
  }
})();
