/**
 * js/modules/interview-studio.js — Interview Prep, Real Web Speech Practice,
 * Situational Judgment, Solo GD Workbench & Self-Introduction Builder.
 *
 * Strictly zero fake voice recording, zero fake live participants,
 * zero fabricated selection claims or personality/accent scoring.
 * Uses native Web Speech APIs only on explicit user action.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const HIST_KEY = "examTracker_interviewHistory_v24";
  const BM_KEY = "examTracker_interviewBm_v24";
  const INTRO_KEY = "examTracker_interviewIntro_v24";

  const CATEGORIES = [
    { id: "uppsc", name: "UPPSC PCS", note: "Includes interview stage for PCS posts" },
    { id: "upsc", name: "UPSC / State PSC", note: "Personality Test stage applies" },
    { id: "banking", name: "IBPS PO / SBI PO", note: "Officer-grade interview stage (not Clerk)" },
    { id: "teaching", name: "Teaching Recruitment", note: "Demo / interview where applicable" },
    { id: "police", name: "Police Recruitment", note: "Selected SI / officer posts where applicable" },
    { id: "sj", name: "Situational Judgment", note: "Administrative & ethics scenarios" },
  ];

  // Curated educational practice bank (guidance only, NOT official keys)
  const QUESTIONS = [
    { id: "iq1", cat: "uppsc", diff: "Beginner", q: "Introduce yourself briefly and explain why you want to serve in Uttar Pradesh administration.", qHi: "अपना संक्षिप्त परिचय दें और बताएं कि आप उत्तर प्रदेश प्रशासन में सेवा क्यों करना चाहते हैं।", hint: "Keep it 60–90 seconds: education, background, genuine motivation & one strength. Avoid personal identifiers." },
    { id: "iq2", cat: "uppsc", diff: "Intermediate", q: "What are two key development challenges facing your district, and how would you prioritize them?", qHi: "आपके जिले के दो प्रमुख विकास चुनौतियाँ क्या हैं और आप उन्हें कैसे प्राथमिकता देंगे?", hint: "Use Structure: Issue -> Affected Citizens -> Practical administrative step -> Measurable check." },
    { id: "iq3", cat: "upsc", diff: "Intermediate", q: "How should a civil servant balance strict rule compliance with empathy in urgent public grievances?", qHi: "तत्काल जन शिकायतों में एक सिविल सेवक को नियमों के पालन और सहानुभूति के बीच संतुलन कैसे बनाना चाहिए?", hint: "Address fairness, transparency, legal discretion, documenting rationale, and long-term process fix." },
    { id: "iq4", cat: "upsc", diff: "Advanced", q: "Discuss the role of cooperative federalism in implementing welfare schemes effectively.", qHi: "कल्याणकारी योजनाओं के प्रभावी क्रियान्वयन में सहकारी संघवाद की भूमिका पर चर्चा कीजिए।", hint: "Balance Centre-State fiscal/operational roles, data-sharing, and local accountability." },
    { id: "iq5", cat: "banking", diff: "Beginner", q: "What is financial inclusion, and how can a rural bank branch improve adoption safely?", qHi: "वित्तीय समावेशन क्या है और एक ग्रामीण बैंक शाखा इसे सुरक्षित रूप से कैसे बढ़ा सकती है?", hint: "Mention banking access, digital safety awareness, clear communication, and grievance redressal." },
    { id: "iq6", cat: "banking", diff: "Intermediate", q: "Explain the basic difference between Repo Rate and CRR and how they affect borrowers.", qHi: "रेपो दर और सीआरआर के बीच बुनियादी अंतर समझाइए और वे उधारकर्ताओं को कैसे प्रभावित करते हैं।", hint: "Define each clearly (policy lending rate vs cash reserve requirement), keep examples accurate." },
    { id: "iq7", cat: "banking", diff: "Advanced", q: "An upset customer accuses your branch of an unauthorized deduction. How do you handle it?", qHi: "एक नाराज़ ग्राहक आपकी शाखा पर अनधिकृत कटौती का आरोप लगाता है। आप इसे कैसे संभालेंगे?", hint: "Listen calmly -> Verify ledger/records -> Explain official dispute process & timeline -> Follow up." },
    { id: "iq8", cat: "teaching", diff: "Beginner", q: "How would you keep a mixed-ability classroom engaged during a difficult topic?", qHi: "एक कठिन विषय के दौरान आप मिश्रित क्षमता वाली कक्षा को कैसे व्यस्त रखेंगे?", hint: "Mention scaffolding, checking understanding, relatable examples, and respectful encouragement." },
    { id: "iq9", cat: "police", diff: "Intermediate", q: "How can community policing help build public trust before an emergency occurs?", qHi: "किसी आपात स्थिति से पहले सामुदायिक पुलिसिंग जनता का विश्वास बनाने में कैसे मदद कर सकती है?", hint: "Cover proactive dialogue, transparency, quick grievance response, and citizen partnerships." },
    { id: "iq10", cat: "sj", diff: "Intermediate", q: "A senior informally asks you to bypass a verification step to save time. What would you do?", qHi: "समय बचाने के लिए एक वरिष्ठ अनौपचारिक रूप से आपसे सत्यापन चरण छोड़ने को कहते हैं। आप क्या करेंगे?", hint: "Stay respectful, cite objective procedure risk, propose a fast compliant alternative, document decisions." },
  ];

  const GD_TOPICS = [
    "Digital public infrastructure and rural accessibility",
    "Balancing automation with employment generation in India",
    "Financial literacy as a mandatory school skill",
    "Strengthening local governance for sustainable cities",
  ];

  let activeTab = "practice";
  let activeQ = QUESTIONS[0];
  let recognition = null;
  let isRecording = false;
  let filterCat = "all";
  let filterDiff = "all";
  let searchQ = "";

  function loadArr(key) {
    const raw = storage.getJSON(key, []);
    return Array.isArray(raw) ? raw : [];
  }

  function speechSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function getSpeechLang() {
    const l = JobPrep.i18n?.getLang?.() || "en";
    return l === "hi" ? "hi-IN" : "en-IN";
  }

  function evaluateStructure(text) {
    const clean = String(text || "").trim();
    const words = clean ? clean.split(/\s+/).length : 0;
    const sentences = clean ? clean.split(/[.!?।]+/).filter((s) => s.trim()).length : 0;
    const hasExample = /\b(for example|example|instance|udhaharan|उदाहरण|such as|like when)\b/i.test(clean);
    const hasStructure = /\b(first|second|finally|therefore|because|step|firstly|pehle|dusra|प्रथम|अंततः|इसलिए)\b/i.test(clean);
    const checks = [
      { label: "Length (40–220 words guide)", pass: words >= 40 && words <= 220, note: `${words} words` },
      { label: "Multi-sentence clarity", pass: sentences >= 2, note: `${sentences} sentence(s)` },
      { label: "Structured flow markers", pass: hasStructure, note: hasStructure ? "Detected" : "Try First / Second / Conclusion" },
      { label: "Concrete example / reasoning", pass: hasExample, note: hasExample ? "Detected" : "Add 1 practical example" },
    ];
    return { words, checks };
  }

  function renderTabs() {
    document.querySelectorAll("[data-iv-tab]").forEach((b) => b.classList.toggle("is-active", b.dataset.ivTab === activeTab));
    document.querySelectorAll(".iv-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `iv-panel-${activeTab}`));
  }

  function renderActiveQuestion() {
    const qEl = document.getElementById("ivQuestionText");
    const hEl = document.getElementById("ivQuestionHint");
    const metaEl = document.getElementById("ivQuestionMeta");
    if (!qEl || !activeQ) return;
    const isHi = (JobPrep.i18n?.getLang?.() || "en") === "hi";
    qEl.textContent = isHi && activeQ.qHi ? `${activeQ.qHi}` : activeQ.q;
    if (hEl) hEl.textContent = `Guidance (educational only): ${activeQ.hint}`;
    if (metaEl) metaEl.textContent = `${CATEGORIES.find((c) => c.id === activeQ.cat)?.name || activeQ.cat} • ${activeQ.diff}`;
  }

  function renderBank() {
    const el = document.getElementById("ivBankList");
    if (!el) return;
    const bms = new Set(loadArr(BM_KEY));
    const shown = QUESTIONS.filter((q) => {
      if (filterCat !== "all" && q.cat !== filterCat) return false;
      if (filterDiff !== "all" && q.diff !== filterDiff) return false;
      if (searchQ && !`${q.q} ${q.qHi} ${q.hint}`.toLowerCase().includes(searchQ.toLowerCase())) return false;
      return true;
    });
    el.innerHTML = shown.length
      ? shown.map((q) => `
          <article class="glass-sub" style="padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
              <div>
                <strong>${esc(q.q)}</strong>
                <div class="field-hint" lang="hi">${esc(q.qHi)}</div>
                <div class="field-hint" style="margin-top:4px;">${esc(q.cat.toUpperCase())} • ${esc(q.diff)} • ${esc(q.hint)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" data-iv-load="${esc(q.id)}">Practice</button>
                <button type="button" class="btn btn-ghost btn-sm" data-iv-bm="${esc(q.id)}">${bms.has(q.id) ? "★ Saved" : "☆ Save"}</button>
              </div>
            </div>
          </article>`).join("")
      : `<div class="empty-state">No matching questions.</div>`;
  }

  function renderHistory() {
    const el = document.getElementById("ivHistoryList");
    const countEl = document.getElementById("ivStatSessions");
    const hist = loadArr(HIST_KEY);
    if (countEl) countEl.textContent = String(hist.length);
    if (!el) return;
    if (!hist.length) {
      el.innerHTML = `<div class="empty-state">No practice sessions saved yet. Complete a text or voice answer above to track your progress privately on this device.</div>`;
      return;
    }
    el.innerHTML = hist.map((h) => `
      <article class="glass-sub" style="padding:12px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div>
            <strong>${esc(h.question)}</strong>
            <div class="field-hint">${esc(h.at)} • ${esc(h.mode)} • ${esc(h.words)} words • Local self-review (not a selection prediction)</div>
          </div>
          <button type="button" class="icon-btn danger" data-iv-del="${esc(h.id)}" title="Delete transcript">✕</button>
        </div>
        <p style="font-size:0.84rem;margin-top:6px;white-space:pre-wrap;">${esc(h.answer)}</p>
      </article>`).join("");
  }

  function stopVoice() {
    isRecording = false;
    try { recognition?.stop?.(); } catch { /* ignore */ }
    const btn = document.getElementById("ivVoiceBtn");
    const st = document.getElementById("ivVoiceStatus");
    if (btn) btn.textContent = "🎙 Start Voice Answer";
    if (st) st.textContent = "";
  }

  const interviewStudio = {
    render() {
      if (!document.getElementById("section-interview")) return;
      renderTabs();
      renderActiveQuestion();
      renderBank();
      renderHistory();
    },

    init() {
      if (!document.getElementById("section-interview")) return;

      const catOpts = CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} — ${esc(c.note)}</option>`).join("");
      const catSel = document.getElementById("ivCatSelect");
      if (catSel) catSel.innerHTML = catOpts;
      const bankCat = document.getElementById("ivBankCat");
      if (bankCat) bankCat.innerHTML = `<option value="all">All Categories</option>` + CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
      const gdSel = document.getElementById("ivGdTopic");
      if (gdSel) gdSel.innerHTML = GD_TOPICS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");

      const savedIntro = storage.getJSON(INTRO_KEY, null);
      if (savedIntro) {
        ["ivIntroEdu", "ivIntroStrength", "ivIntroGoal", "ivIntroExp"].forEach((id) => {
          const el = document.getElementById(id);
          if (el && savedIntro[id]) el.value = savedIntro[id];
        });
      }

      document.querySelectorAll("[data-iv-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.ivTab || "practice";
          renderTabs();
        });
      });

      document.getElementById("ivNextQBtn")?.addEventListener("click", () => {
        const cat = document.getElementById("ivCatSelect")?.value || "uppsc";
        const diff = document.getElementById("ivDiffSelect")?.value || "all";
        const pool = QUESTIONS.filter((q) => (q.cat === cat) && (diff === "all" || q.diff === diff));
        const list = pool.length ? pool : QUESTIONS;
        const idx = list.findIndex((q) => q.id === activeQ.id);
        activeQ = list[(idx + 1) % list.length];
        renderActiveQuestion();
      });

      document.getElementById("ivSpeakQBtn")?.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) {
          JobPrep.components?.showToast?.("Spoken playback is not supported in this browser.", "warning");
          return;
        }
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(document.getElementById("ivQuestionText")?.textContent || activeQ.q);
        utt.lang = getSpeechLang();
        window.speechSynthesis.speak(utt);
      });

      document.getElementById("ivVoiceBtn")?.addEventListener("click", () => {
        if (!speechSupported()) {
          const st = document.getElementById("ivVoiceStatus");
          if (st) st.textContent = "Browser speech recognition is unavailable here (supported in Chrome/Edge with internet). Type your answer below instead.";
          return;
        }
        if (isRecording) {
          stopVoice();
          return;
        }
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SR();
        recognition.lang = getSpeechLang();
        recognition.continuous = true;
        recognition.interimResults = false;
        const ta = document.getElementById("ivAnswerInput");
        recognition.onresult = (event) => {
          let chunk = "";
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            chunk += `${event.results[i][0].transcript} `;
          }
          if (ta) ta.value = `${ta.value} ${chunk}`.trim();
        };
        recognition.onerror = (ev) => {
          const st = document.getElementById("ivVoiceStatus");
          if (st) st.textContent = `Voice error: ${ev.error || "permission denied / offline"}. Switch to text input anytime.`;
          stopVoice();
        };
        recognition.onend = () => stopVoice();
        try {
          recognition.start();
          isRecording = true;
          document.getElementById("ivVoiceBtn").textContent = "⏹ Stop Recording";
          document.getElementById("ivVoiceStatus").textContent = "Listening (explicit permission active — requires internet in most browsers)...";
        } catch {
          stopVoice();
        }
      });

      document.getElementById("ivEvalBtn")?.addEventListener("click", () => {
        const answer = (document.getElementById("ivAnswerInput")?.value || "").trim();
        const fbEl = document.getElementById("ivFeedbackBox");
        if (!answer) {
          if (fbEl) fbEl.innerHTML = `<div class="empty-state">Enter or speak your answer first.</div>`;
          return;
        }
        const res = evaluateStructure(answer);
        if (fbEl) {
          fbEl.innerHTML = `
            <div style="margin-bottom:8px;"><strong>Transparent Structure Review</strong> <span class="badge badge-slate">Educational Only • Not Selection Prediction</span></div>
            ${res.checks.map((c) => `
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;border-bottom:1px solid var(--border-subtle);">
                <span>${esc(c.label)}</span>
                <span class="badge ${c.pass ? "badge-emerald" : "badge-amber"}">${esc(c.note)}</span>
              </div>`).join("")}
            <p class="field-hint" style="margin-top:8px;">Key prompt to check: ${esc(activeQ.hint)}</p>`;
        }
        const hist = loadArr(HIST_KEY);
        hist.unshift({
          id: utils.uid("iv"),
          question: activeQ.q,
          answer,
          words: res.words,
          mode: isRecording ? "Voice + Text" : "Text",
          at: new Date().toLocaleString("en-IN"),
        });
        storage.setJSON(HIST_KEY, hist.slice(0, 60));
        renderHistory();
      });

      document.getElementById("ivAskMentorBtn")?.addEventListener("click", () => {
        JobPrep.navigation?.switchView("mentor");
        const input = document.getElementById("mentorQuestionInput");
        if (input) {
          input.value = `Help me structure an answer for this interview question: ${activeQ.q}`;
          input.focus();
        }
      });

      document.getElementById("ivBankCat")?.addEventListener("change", (e) => { filterCat = e.target.value; renderBank(); });
      document.getElementById("ivBankDiff")?.addEventListener("change", (e) => { filterDiff = e.target.value; renderBank(); });
      document.getElementById("ivBankSearch")?.addEventListener("input", (e) => { searchQ = e.target.value; renderBank(); });
      document.getElementById("ivBankList")?.addEventListener("click", (e) => {
        const load = e.target.closest("[data-iv-load]");
        if (load) {
          const found = QUESTIONS.find((q) => q.id === load.dataset.ivLoad);
          if (found) { activeQ = found; activeTab = "practice"; this.render(); }
          return;
        }
        const bm = e.target.closest("[data-iv-bm]");
        if (bm) {
          const set = new Set(loadArr(BM_KEY));
          const id = bm.dataset.ivBm;
          if (set.has(id)) set.delete(id); else set.add(id);
          storage.setJSON(BM_KEY, Array.from(set));
          renderBank();
        }
      });

      document.getElementById("ivIntroForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const edu = document.getElementById("ivIntroEdu").value.trim();
        const str = document.getElementById("ivIntroStrength").value.trim();
        const goal = document.getElementById("ivIntroGoal").value.trim();
        const exp = document.getElementById("ivIntroExp").value.trim();
        storage.setJSON(INTRO_KEY, { ivIntroEdu: edu, ivIntroStrength: str, ivIntroGoal: goal, ivIntroExp: exp });
        const out = document.getElementById("ivIntroPreview");
        if (out) {
          const parts = [
            edu ? `I have completed ${edu}.` : "",
            exp ? `My experience includes ${exp}.` : "",
            str ? `One key strength I bring is ${str}.` : "",
            goal ? `I am preparing for this role because ${goal}.` : "",
          ].filter(Boolean);
          out.textContent = parts.length ? parts.join(" ") : "Fill in your genuine background above to generate an organized draft.";
        }
      });

      document.getElementById("ivHistoryList")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-iv-del]");
        if (!del) return;
        storage.setJSON(HIST_KEY, loadArr(HIST_KEY).filter((x) => x.id !== del.dataset.ivDel));
        renderHistory();
      });

      document.getElementById("ivClearHistBtn")?.addEventListener("click", () => {
        if (!window.confirm("Delete all saved interview transcripts from this device?")) return;
        try { window.localStorage.removeItem(HIST_KEY); } catch { /* ignore */ }
        renderHistory();
      });

      document.getElementById("ivExportHistBtn")?.addEventListener("click", () => {
        const hist = loadArr(HIST_KEY);
        if (!hist.length) {
          JobPrep.components?.showToast?.("No saved interview transcripts to export.", "warn");
          return;
        }
        const txt = hist.map((h) => `[${h.at}] (${h.mode}, ${h.words} words)\nQ: ${h.question}\nA: ${h.answer}`).join("\n\n---\n\n");
        utils.downloadFile("job-prep-interview-transcripts.txt", txt, "text/plain;charset=utf-8");
        JobPrep.components?.showToast?.(`Exported ${hist.length} transcript(s)!`, "success");
      });

      let introTimer = null;
      let introSec = 60;
      document.getElementById("ivIntroTimerBtn")?.addEventListener("click", () => {
        const btn = document.getElementById("ivIntroTimerBtn");
        const disp = document.getElementById("ivIntroTimerDisplay");
        if (introTimer) {
          window.clearInterval(introTimer);
          introTimer = null;
          introSec = 60;
          if (btn) btn.textContent = "Start 60s Speaking Timer";
          if (disp) disp.textContent = "60s ready";
          return;
        }
        introSec = 60;
        if (btn) btn.textContent = "Stop Timer";
        if (disp) disp.textContent = "60s left";
        introTimer = window.setInterval(() => {
          introSec -= 1;
          if (introSec <= 0) {
            window.clearInterval(introTimer);
            introTimer = null;
            if (btn) btn.textContent = "Start 60s Speaking Timer";
            if (disp) disp.textContent = "Done! (60s)";
            JobPrep.components?.showToast?.("60-second introduction timer complete!", "success");
            return;
          }
          if (disp) disp.textContent = `${introSec}s left`;
        }, 1000);
      });

      this.render();
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.interviewStudio = interviewStudio;
})();
