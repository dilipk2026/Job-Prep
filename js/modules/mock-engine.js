/**
 * js/modules/mock-engine.js — Full-Screen Section-Timed Mock Test Engine
 * Features: full-screen exam mode, multiple sections, per-section timers,
 * negative marking, mark for review, auto-save on every answer, auto-submit,
 * solving-time tracking, detailed analysis & Wrong Answer Notebook capture.
 * Uses REAL user PYQ Bank / SRS / Current Affairs items — zero fabricated questions.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const MARKING = {
    ssc: { label: "SSC (+2 / −0.5)", right: 2, wrong: -0.5 },
    bank: { label: "Banking (+1 / −0.25)", right: 1, wrong: -0.25 },
    rail: { label: "Railway (+1 / −0.33)", right: 1, wrong: -0.33 },
    uppsc: { label: "UPPSC (+1.33 / −0.44)", right: 1.33, wrong: -0.44 },
    upsssc: { label: "UPSSSC PET/Lekhpal (+1 / −0.25)", right: 1, wrong: -0.25 },
    up_police: { label: "UP Police (+2 / −0.5)", right: 2, wrong: -0.5 },
    up_ro: { label: "UP RO/ARO (+1 / −0.33)", right: 1, wrong: -0.33 },
    none: { label: "Practice (+1 / 0)", right: 1, wrong: 0 },
  };

  let state = null;
  let timerId = null;
  let questionEnteredAt = 0;

  function saveInProgress() {
    if (!state) return;
    storage.setJSON(STORAGE_KEYS.mockSessions, state);
  }

  function clearInProgress() {
    storage.remove(STORAGE_KEYS.mockSessions);
  }

  function buildSectionsFromUserData(source, secMinutes) {
    const raw = [];
    if (source === "pyq" || source === "all") {
      (storage.getJSON(STORAGE_KEYS.pyqBank, []) || []).forEach((q) => {
        if (q && q.question) {
          raw.push({
            id: q.id,
            section: q.subject || "General",
            topic: q.topic || "General",
            question: q.question,
            options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : [],
            correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : -1,
            answerText: q.explanation || q.answerText || "",
            imageUrl: q.imageUrl ? utils.safeUrl(q.imageUrl) : "",
            exam: q.exam || "Custom",
          });
        }
      });
    }
    if (source === "wrong") {
      (storage.getJSON(STORAGE_KEYS.wrongNotebook, []) || []).forEach((w) => {
        if (w && w.question) {
          raw.push({
            id: w.id,
            section: w.subject || "Revision",
            topic: w.topic || w.errorType || "Mistake",
            question: w.question,
            options: Array.isArray(w.options) && w.options.length >= 2 ? w.options : [],
            correctIndex: Number.isInteger(w.correctIndex) ? w.correctIndex : -1,
            answerText: w.correctAnswer || w.explanation || "",
            exam: w.exam || "Revision",
          });
        }
      });
    }
    if (source === "srs" || source === "all") {
      (storage.getJSON(STORAGE_KEYS.srs, []) || []).forEach((c) => {
        if (c && c.front && c.back) {
          raw.push({
            id: c.id,
            section: c.subject || "SRS",
            topic: c.difficulty || "Flashcard",
            question: c.front,
            options: [],
            correctIndex: -1,
            answerText: c.back,
            exam: "SRS",
          });
        }
      });
    }
    if (raw.length === 0) return [];

    const grouped = new Map();
    raw.forEach((item) => {
      if (!grouped.has(item.section)) grouped.set(item.section, []);
      grouped.get(item.section).push(item);
    });

    const sections = [];
    grouped.forEach((questions, name) => {
      const shuffled = [...questions].sort(() => Math.random() - 0.5).slice(0, 20);
      sections.push({
        name,
        remainingSec: Math.max(60, Math.round(secMinutes * 60)),
        questions: shuffled.map((q) => ({
          ...q,
          selectedIndex: null,
          selfGrade: null, // "correct" | "wrong" for non-MCQ cards
          marked: false,
          visited: false,
          timeSec: 0,
        })),
      });
    });
    return sections;
  }

  function recordCurrentTime() {
    if (!state || !questionEnteredAt) return;
    const sec = state.sections[state.secIdx];
    const q = sec?.questions?.[state.qIdx];
    if (q) {
      q.timeSec += Math.max(0, Math.round((Date.now() - questionEnteredAt) / 1000));
    }
    questionEnteredAt = Date.now();
  }

  function startTimer() {
    if (timerId) window.clearInterval(timerId);
    if (state && !state.paused) {
      const sec = state.sections[state.secIdx];
      if (sec && !sec.endAt) sec.endAt = Date.now() + sec.remainingSec * 1000;
    }
    timerId = window.setInterval(() => {
      if (!state || state.submitted || state.paused) return;
      const sec = state.sections[state.secIdx];
      if (!sec) return;
      if (!sec.endAt) sec.endAt = Date.now() + sec.remainingSec * 1000;
      sec.remainingSec = Math.max(0, Math.ceil((sec.endAt - Date.now()) / 1000));
      const tEl = document.getElementById("mockFsTimer");
      if (tEl) {
        tEl.textContent = utils.date.formatClock(sec.remainingSec);
        tEl.className = `badge ${sec.remainingSec <= 60 ? "badge-rose" : (sec.remainingSec <= 180 ? "badge-amber" : "badge-cyan")}`;
      }
      if (sec.remainingSec === 60 && !sec.lowTimeWarned) {
        sec.lowTimeWarned = true;
        JobPrep.components.showToast("⚠ Less than 1 minute remaining in this section!", "warn");
      }

      if (sec.remainingSec <= 0) {
        if (state.secIdx < state.sections.length - 1) {
          recordCurrentTime();
          state.secIdx += 1;
          state.qIdx = 0;
          state.sections[state.secIdx].endAt = Date.now() + state.sections[state.secIdx].remainingSec * 1000;
          saveInProgress();
          JobPrep.components.showToast(`Time up! Moved to section: ${state.sections[state.secIdx].name}`, "warn");
          mockEngine.render();
        } else {
          mockEngine.submit(true);
        }
      }
    }, 500);
  }

  const mockEngine = {
    startCustom(title, sections, schemeKey = "ssc") {
      if (!sections || sections.length === 0) {
        JobPrep.components.showToast("Add PYQ questions, Flashcards, or Wrong Answers first to start a full mock.", "warn");
        return;
      }
      state = {
        id: utils.uid("mrun"),
        title: title || "Full-Screen CBT Mock",
        scheme: MARKING[schemeKey] ? schemeKey : "ssc",
        startedAt: new Date().toISOString(),
        secIdx: 0,
        qIdx: 0,
        submitted: false,
        sections,
      };
      questionEnteredAt = Date.now();
      saveInProgress();
      document.getElementById("mockFsOverlay")?.classList.remove("hidden");
      document.getElementById("mockFsOverlay")?.requestFullscreen?.().catch(() => {});
      this.render();
      startTimer();
    },

    launch(source = "all", secMinutes = 10, scheme = "ssc", maxQuestions = 20, customTitle = "") {
      const sections = buildSectionsFromUserData(source, secMinutes).map((sec) => ({
        ...sec,
        questions: sec.questions.slice(0, Math.max(1, maxQuestions)),
      }));
      this.startCustom(customTitle || `${source.toUpperCase()} Full-Screen Mock`, sections, scheme);
    },

    resumeSaved() {
      const saved = storage.getJSON(STORAGE_KEYS.mockSessions, null);
      if (!saved || saved.submitted || !Array.isArray(saved.sections) || saved.sections.length === 0) {
        JobPrep.components.showToast("No unfinished mock session found.", "info");
        return;
      }
      state = saved;
      questionEnteredAt = Date.now();
      document.getElementById("mockFsOverlay")?.classList.remove("hidden");
      this.render();
      startTimer();
    },

    render() {
      const ov = document.getElementById("mockFsOverlay");
      if (!ov || !state) return;
      const sec = state.sections[state.secIdx];
      const q = sec?.questions?.[state.qIdx];
      if (!sec || !q) return;
      q.visited = true;

      document.getElementById("mockFsTitle").textContent = state.title;
      const timerBadge = document.getElementById("mockFsTimer");
      if (timerBadge) {
        timerBadge.textContent = utils.date.formatClock(sec.remainingSec);
        timerBadge.className = `badge ${sec.remainingSec <= 60 ? "badge-rose" : (sec.remainingSec <= 180 ? "badge-amber" : "badge-cyan")}`;
      }

      const secTabs = document.getElementById("mockFsSections");
      if (secTabs) {
        secTabs.innerHTML = state.sections
          .map(
            (s, i) => `<button type="button" class="chip ${i === state.secIdx ? "is-active" : ""}" data-mfs-sec="${i}">${esc(s.name)} (${s.questions.length})</button>`
          )
          .join("");
      }

      document.getElementById("mockFsQMeta").textContent = `${sec.name} • Q${state.qIdx + 1}/${sec.questions.length} • ${q.topic} • ${MARKING[state.scheme].label}`;
      document.getElementById("mockFsQText").textContent = q.question;
      const imgWrap = document.getElementById("mockFsQImage");
      if (imgWrap) {
        const safeImg = q.imageUrl ? utils.safeUrl(q.imageUrl) : "";
        if (safeImg) {
          imgWrap.innerHTML = `<img src="${esc(safeImg)}" alt="Question illustration" style="max-width:100%;max-height:280px;border-radius:10px;border:1px solid var(--border-subtle);margin-top:10px;" loading="lazy" />`;
          imgWrap.classList.remove("hidden");
        } else {
          imgWrap.innerHTML = "";
          imgWrap.classList.add("hidden");
        }
      }

      const optWrap = document.getElementById("mockFsOptions");
      if (optWrap) {
        if (q.options && q.options.length >= 2) {
          optWrap.innerHTML = q.options
            .map(
              (opt, i) => `<button type="button" class="exam-fs-opt ${q.selectedIndex === i ? "is-selected" : ""}" data-mfs-opt="${i}"><strong>${String.fromCharCode(65 + i)}.</strong><span>${esc(opt)}</span></button>`
            )
            .join("");
        } else {
          optWrap.innerHTML = `
            <div class="glass-sub" style="padding:14px;">
              <button type="button" class="btn btn-secondary btn-sm" data-mfs-reveal="1">Reveal Reference Answer</button>
              <div id="mockFsRevealBox" class="hidden" style="margin-top:10px;line-height:1.5;">${esc(q.answerText || "No reference answer saved.")}</div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn ${q.selfGrade === "correct" ? "btn-primary" : "btn-secondary"} btn-sm" data-mfs-self="correct">✓ Got It Right</button>
              <button type="button" class="btn ${q.selfGrade === "wrong" ? "btn-danger" : "btn-secondary"} btn-sm" data-mfs-self="wrong">✕ Got It Wrong</button>
            </div>`;
        }
      }

      const pal = document.getElementById("mockFsPalette");
      if (pal) {
        pal.innerHTML = sec.questions
          .map((item, i) => {
            const answered = item.selectedIndex !== null || item.selfGrade !== null;
            let cls = "is-not-visited";
            if (item.marked && answered) cls = "is-answered-review";
            else if (item.marked) cls = "is-review";
            else if (answered) cls = "is-answered";
            else if (item.visited) cls = "is-not-answered";
            return `<button type="button" class="exam-fs-pbtn ${cls} ${i === state.qIdx ? "is-current" : ""}" data-mfs-q="${i}">${i + 1}</button>`;
          })
          .join("");
      }
    },

    submit(auto = false) {
      if (!state || state.submitted) return;
      recordCurrentTime();
      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }
      state.submitted = true;
      const m = MARKING[state.scheme] || MARKING.ssc;

      let right = 0;
      let wrong = 0;
      let unattempted = 0;
      let totalTime = 0;
      const sectionBreakdown = [];
      const wrongItems = [];
      const reviewItems = [];

      state.sections.forEach((sec) => {
        let sr = 0; let sw = 0; let su = 0; let st = 0;
        sec.questions.forEach((q) => {
          st += q.timeSec;
          const isMcq = Array.isArray(q.options) && q.options.length >= 2 && q.correctIndex >= 0;
          if (isMcq) {
            const status = q.selectedIndex === null ? "unattempted" : (q.selectedIndex === q.correctIndex ? "correct" : "wrong");
            reviewItems.push({
              section: sec.name,
              question: q.question,
              status,
              userAnswer: q.selectedIndex !== null ? (q.options[q.selectedIndex] || "") : "Unattempted",
              correctAnswer: q.options[q.correctIndex] || "",
              explanation: q.answerText || "",
              timeSec: q.timeSec || 0,
            });
            if (status === "unattempted") su += 1;
            else if (status === "correct") sr += 1;
            else {
              sw += 1;
              wrongItems.push({
                exam: q.exam,
                subject: sec.name,
                topic: q.topic,
                question: q.question,
                options: q.options,
                correctIndex: q.correctIndex,
                selectedAnswer: q.options[q.selectedIndex] || "",
                correctAnswer: q.options[q.correctIndex] || "",
                explanation: q.answerText || "",
                errorType: "Concept Gap",
              });
            }
          } else {
            const status = !q.selfGrade ? "unattempted" : (q.selfGrade === "correct" ? "correct" : "wrong");
            reviewItems.push({
              section: sec.name,
              question: q.question,
              status,
              userAnswer: q.selfGrade || "Unattempted",
              correctAnswer: q.answerText || "",
              explanation: q.answerText || "",
              timeSec: q.timeSec || 0,
            });
            if (status === "unattempted") su += 1;
            else if (status === "correct") sr += 1;
            else {
              sw += 1;
              wrongItems.push({
                exam: q.exam,
                subject: sec.name,
                topic: q.topic,
                question: q.question,
                options: [],
                correctIndex: -1,
                selectedAnswer: "Marked Wrong",
                correctAnswer: q.answerText || "",
                explanation: q.answerText || "",
                errorType: "Concept Gap",
              });
            }
          }
        });
        right += sr; wrong += sw; unattempted += su; totalTime += st;
        sectionBreakdown.push({
          name: sec.name,
          right: sr,
          wrong: sw,
          unattempted: su,
          accuracy: sr + sw ? Math.round((sr / (sr + sw)) * 100) : 0,
          score: Number((sr * m.right + sw * m.wrong).toFixed(2)),
          avgTimeSec: sec.questions.length ? Math.round(st / sec.questions.length) : 0,
        });
      });

      const totalQ = right + wrong + unattempted;
      const score = Number((right * m.right + wrong * m.wrong).toFixed(2));
      const maxScore = totalQ * m.right;
      const acc = right + wrong ? Math.round((right / (right + wrong)) * 100) : 0;
      const avgSolve = totalQ ? Math.round(totalTime / totalQ) : 0;

      // Auto-capture wrong answers into Wrong Answer Notebook
      if (wrongItems.length && JobPrep.modules.wrongNotebook) {
        JobPrep.modules.wrongNotebook.recordBatch(wrongItems);
      }

      // Persist detailed engine result history
      const hist = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
      hist.push({
        id: state.id,
        date: utils.date.formatDateISO(new Date()),
        title: state.title,
        scheme: m.label,
        totalQ, right, wrong, unattempted, score, maxScore, acc, avgSolve,
        sections: sectionBreakdown,
        review: reviewItems.slice(0, 120),
      });
      storage.setJSON(STORAGE_KEYS.mockEngineResults, hist.slice(-50));
      clearInProgress();

      document.exitFullscreen?.().catch(() => {});
      document.getElementById("mockFsOverlay")?.classList.add("hidden");
      this.renderResultModal(hist[hist.length - 1], auto, hist);
      JobPrep.emit("data:changed");
    },

    renderResultModal(r, auto, hist) {
      const box = document.getElementById("mockEngineResultBody");
      if (!box || !r) return;
      const prev = hist.length >= 2 ? hist[hist.length - 2] : null;
      const delta = prev ? Number((r.score - prev.score).toFixed(2)) : null;

      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <p class="field-hint" style="margin:0;">${auto ? "Auto-submitted when section timer ended." : "Mock submitted."} ${r.wrong} wrong answer(s) auto-saved to Wrong Answer Notebook.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="mockDownloadReportBtn">Download Report (JSON)</button>
        </div>
        <div class="grid-4" style="margin-bottom:14px;">
          <div class="glass-sub" style="padding:10px;"><div class="field-label">Score</div><strong>${r.score}/${r.maxScore}</strong>${delta !== null ? ` <span class="badge ${delta >= 0 ? "badge-emerald" : "badge-rose"}">${delta >= 0 ? "+" : ""}${delta}</span>` : ""}</div>
          <div class="glass-sub" style="padding:10px;"><div class="field-label">Right / Wrong</div><strong>${r.right} / ${r.wrong}</strong></div>
          <div class="glass-sub" style="padding:10px;"><div class="field-label">Accuracy</div><strong>${r.acc}%</strong></div>
          <div class="glass-sub" style="padding:10px;"><div class="field-label">Avg Solve</div><strong>${r.avgSolve}s/Q</strong></div>
        </div>
        <div class="table-wrap" style="margin-bottom:14px;"><table class="data-table"><thead><tr><th>Section</th><th>Right</th><th>Wrong</th><th>Unattempted</th><th>Accuracy</th><th>Avg Time</th><th>Score</th></tr></thead>
        <tbody>${r.sections.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.right}</td><td>${s.wrong}</td><td>${s.unattempted}</td><td>${s.accuracy}%</td><td>${s.avgTimeSec}s</td><td>${s.score}</td></tr>`).join("")}</tbody></table></div>
        ${Array.isArray(r.review) && r.review.length ? `
          <details open style="margin-top:8px;">
            <summary style="cursor:pointer;font-weight:650;margin-bottom:8px;">Question-by-Question Review (${r.review.length})</summary>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;">
              ${r.review.map((rv, idx) => `
                <div class="glass-sub" style="padding:10px;">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
                    <strong style="font-size:0.84rem;">Q${idx + 1} • ${esc(rv.section)}</strong>
                    <span class="badge ${rv.status === "correct" ? "badge-emerald" : (rv.status === "wrong" ? "badge-rose" : "badge-slate")}">${esc(rv.status)} • ${rv.timeSec || 0}s</span>
                  </div>
                  <div style="font-size:0.85rem;margin-bottom:4px;">${esc(rv.question)}</div>
                  <div class="field-hint">Your answer: ${esc(rv.userAnswer)} | Correct: ${esc(rv.correctAnswer || "—")}${rv.explanation ? ` — ${esc(rv.explanation)}` : ""}</div>
                </div>`).join("")}
            </div>
          </details>` : ""}`;
      document.getElementById("mockDownloadReportBtn")?.addEventListener("click", () => {
        utils.downloadFile(
          `job-prep-mock-report-${r.date || "latest"}.json`,
          JSON.stringify(r, null, 2),
          "application/json"
        );
      });
      JobPrep.components.openModal("mockEngineResultModal");
    },

    exitWithoutSubmit() {
      if (timerId) { window.clearInterval(timerId); timerId = null; }
      recordCurrentTime();
      if (state) {
        const sec = state.sections[state.secIdx];
        if (sec && sec.endAt && !state.paused) {
          sec.remainingSec = Math.max(0, Math.ceil((sec.endAt - Date.now()) / 1000));
          sec.endAt = null;
        }
      }
      saveInProgress();
      document.exitFullscreen?.().catch(() => {});
      document.getElementById("mockFsOverlay")?.classList.add("hidden");
      JobPrep.components.showToast("Mock progress auto-saved. Resume anytime.", "info");
    },

    togglePause() {
      if (!state || state.submitted) return;
      const sec = state.sections[state.secIdx];
      const btn = document.getElementById("mockFsPauseBtn");
      if (!state.paused) {
        state.paused = true;
        if (sec && sec.endAt) {
          sec.remainingSec = Math.max(0, Math.ceil((sec.endAt - Date.now()) / 1000));
          sec.endAt = null;
        }
        recordCurrentTime();
        if (btn) btn.textContent = "Resume";
        JobPrep.components.showToast("Test paused.", "info");
      } else {
        state.paused = false;
        if (sec) sec.endAt = Date.now() + sec.remainingSec * 1000;
        questionEnteredAt = Date.now();
        if (btn) btn.textContent = "Pause";
        JobPrep.components.showToast("Test resumed.", "success");
      }
      saveInProgress();
    },

    renderHistory() {
      const el = document.getElementById("mockEngineHistoryList");
      if (!el) return;
      const hist = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
      if (!hist.length) {
        el.innerHTML = `<div class="empty-state">Completed Full-Screen Mock Engine attempts will appear here (immutable reports).</div>`;
        return;
      }
      el.innerHTML = [...hist]
        .reverse()
        .slice(0, 15)
        .map(
          (r) => `
          <div class="sync-log-item" style="flex-wrap:wrap;gap:8px;">
            <div><strong>${esc(r.title)}</strong> <span class="text-muted">(${esc(r.date)})</span></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="badge badge-purple">${r.score}/${r.maxScore}</span>
              <span class="badge badge-emerald">${r.acc}% acc</span>
              <span class="badge badge-cyan">${r.avgSolve}s/Q</span>
              <button type="button" class="btn btn-ghost btn-sm" data-mhist-view="${esc(r.id)}">View Report</button>
            </div>
          </div>`
        )
        .join("");
    },

    init() {
      this.renderHistory();
      JobPrep.on("data:changed", () => this.renderHistory());
      document.getElementById("mockEngineHistoryList")?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-mhist-view]");
        if (!b) return;
        const hist = storage.getJSON(STORAGE_KEYS.mockEngineResults, []) || [];
        const r = hist.find((x) => x.id === b.dataset.mhistView);
        if (r) this.renderResultModal(r, false, [r]);
      });
      document.getElementById("mockFsPauseBtn")?.addEventListener("click", () => this.togglePause());
      document.getElementById("launchFullMockBtn")?.addEventListener("click", () => {
        const src = document.getElementById("mockEngSource")?.value || "all";
        const mins = Number(document.getElementById("mockEngMins")?.value) || 10;
        const scheme = document.getElementById("mockEngScheme")?.value || "ssc";
        this.launch(src, mins, scheme);
      });
      document.getElementById("resumeFullMockBtn")?.addEventListener("click", () => this.resumeSaved());

      document.querySelectorAll("[data-daily-mock]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const count = Number(btn.dataset.dailyMock) || 10;
          const scheme = document.getElementById("mockEngScheme")?.value || "ssc";
          const mins = count <= 10 ? 8 : (count <= 20 ? 15 : 25);
          this.launch("all", mins, scheme, count, `Daily ${count}-Q Practice Challenge`);
        });
      });

      const ov = document.getElementById("mockFsOverlay");
      ov?.addEventListener("click", (e) => {
        const secBtn = e.target.closest("[data-mfs-sec]");
        if (secBtn && state) {
          recordCurrentTime();
          state.secIdx = Number(secBtn.dataset.mfsSec);
          state.qIdx = 0;
          saveInProgress();
          return this.render();
        }
        const qBtn = e.target.closest("[data-mfs-q]");
        if (qBtn && state) {
          recordCurrentTime();
          state.qIdx = Number(qBtn.dataset.mfsQ);
          saveInProgress();
          return this.render();
        }
        const optBtn = e.target.closest("[data-mfs-opt]");
        if (optBtn && state) {
          state.sections[state.secIdx].questions[state.qIdx].selectedIndex = Number(optBtn.dataset.mfsOpt);
          saveInProgress();
          return this.render();
        }
        const selfBtn = e.target.closest("[data-mfs-self]");
        if (selfBtn && state) {
          state.sections[state.secIdx].questions[state.qIdx].selfGrade = selfBtn.dataset.mfsSelf;
          saveInProgress();
          return this.render();
        }
        if (e.target.closest("[data-mfs-reveal]")) {
          document.getElementById("mockFsRevealBox")?.classList.remove("hidden");
        }
      });

      document.getElementById("mockFsPrevBtn")?.addEventListener("click", () => {
        if (!state || state.qIdx <= 0) return;
        recordCurrentTime();
        state.qIdx -= 1;
        this.render();
      });
      document.getElementById("mockFsNextBtn")?.addEventListener("click", () => {
        if (!state) return;
        const sec = state.sections[state.secIdx];
        if (state.qIdx < sec.questions.length - 1) {
          recordCurrentTime();
          state.qIdx += 1;
          this.render();
        } else if (state.secIdx < state.sections.length - 1) {
          recordCurrentTime();
          state.secIdx += 1;
          state.qIdx = 0;
          this.render();
        }
      });
      document.getElementById("mockFsReviewBtn")?.addEventListener("click", () => {
        if (!state) return;
        const q = state.sections[state.secIdx].questions[state.qIdx];
        q.marked = !q.marked;
        saveInProgress();
        this.render();
      });
      document.getElementById("mockFsClearBtn")?.addEventListener("click", () => {
        if (!state) return;
        const q = state.sections[state.secIdx].questions[state.qIdx];
        q.selectedIndex = null;
        q.selfGrade = null;
        saveInProgress();
        this.render();
      });
      document.getElementById("mockFsExitBtn")?.addEventListener("click", () => this.exitWithoutSubmit());
      document.getElementById("mockFsSubmitBtn")?.addEventListener("click", async () => {
        const ok = await JobPrep.components.confirmModal({
          title: "Submit Mock Test?",
          message: "Answers will be scored immediately and wrong answers saved to your Wrong Answer Notebook.",
          confirmLabel: "Submit Test",
        });
        if (ok) this.submit(false);
      });

      // Prevent accidental tab close / refresh while a mock session is active
      window.addEventListener("beforeunload", (e) => {
        if (!state) return;
        saveInProgress();
        e.preventDefault();
        e.returnValue = "";
      });

      // Accessible CBT keyboard navigation inside active fullscreen exam mode
      document.addEventListener("keydown", (e) => {
        if (!state) return;
        const tag = (document.activeElement?.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const overlay = document.getElementById("mockFsOverlay");
        if (!overlay || overlay.classList.contains("hidden")) return;
        if (e.key === "ArrowRight") {
          document.getElementById("mockFsNextBtn")?.click();
        } else if (e.key === "ArrowLeft") {
          document.getElementById("mockFsPrevBtn")?.click();
        } else if (e.key.toLowerCase() === "m") {
          document.getElementById("mockFsReviewBtn")?.click();
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.mockEngine = mockEngine;
})();
