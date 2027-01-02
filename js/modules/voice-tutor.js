/**
 * js/modules/voice-tutor.js — Native Web Speech Extension for Existing AI Study Mentor
 *
 * ZERO duplicate AI assistant. Reuses `#section-mentor` & `#mentorQuestionInput`.
 * - Real browser SpeechRecognition (only starts on explicit mic button click).
 * - Real browser SpeechSynthesis (adjustable rate 0.8x–1.5x, EN/HI voice hint).
 * - Safe voice study commands (navigation/focus only; never deletes data).
 * - Deterministic Math/Reasoning/GK spoken quiz (100% accurate, zero fake AI).
 * - Export Mentor transcript safely to `.txt`.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PREFS_KEY = "examTracker_voicePrefs_v25";

  const QUIZ_BANK = [
    { cat: "Math", q: "What is 25 percent of 200?", qHi: "200 का 25 प्रतिशत कितना होता है?", ans: ["50", "fifty", "पचास"], exp: "25% = 1/4, so 200 ÷ 4 = 50." },
    { cat: "Math", q: "If CP is 500 and SP is 600, what is the profit percent?", qHi: "यदि क्रय मूल्य 500 और विक्रय मूल्य 600 है, तो लाभ प्रतिशत क्या है?", ans: ["20", "20%", "twenty", "बीस"], exp: "Profit = 100. Profit % = (100 / 500) × 100 = 20%." },
    { cat: "Math", q: "A train covers 120 km in 2 hours. What is its speed in km/h?", qHi: "एक ट्रेन 2 घंटे में 120 किमी चलती है। उसकी चाल किमी/घंटा में क्या है?", ans: ["60", "sixty", "साठ"], exp: "Speed = Distance ÷ Time = 120 ÷ 2 = 60 km/h." },
    { cat: "Reasoning", q: "Find the next number: 2, 6, 12, 20, ?", qHi: "अगली संख्या बताइए: 2, 6, 12, 20, ?", ans: ["30", "thirty", "तीस"], exp: "Differences increase by 2: +4, +6, +8, +10 -> 20 + 10 = 30." },
    { cat: "Polity", q: "Which Article of the Indian Constitution guarantees Right to Equality before law?", qHi: "भारतीय संविधान का कौन सा अनुच्छेद कानून के समक्ष समानता का अधिकार देता है?", ans: ["14", "article 14", "fourteen", "चौदह"], exp: "Article 14 guarantees equality before the law and equal protection of the laws." },
    { cat: "Banking", q: "What is the central bank of India called?", qHi: "भारत के केंद्रीय बैंक को क्या कहा जाता है?", ans: ["rbi", "reserve bank of india", "reserve bank"], exp: "The Reserve Bank of India (RBI) is India's central bank." },
  ];

  let recognition = null;
  let isListening = false;
  let lastMentorReply = "";
  let quizIdx = 0;
  let quizScore = 0;
  let quizTotal = 0;

  function loadPrefs() {
    const raw = storage.getJSON(PREFS_KEY, null);
    return raw && typeof raw === "object"
      ? { autoSpeak: Boolean(raw.autoSpeak), rate: Number(raw.rate) || 1.0 }
      : { autoSpeak: false, rate: 1.0 };
  }

  function savePrefs(next) {
    storage.setJSON(PREFS_KEY, next);
  }

  function getSpeechLang() {
    const sel = document.getElementById("mentorLangSelect")?.value || "English";
    if (sel === "Hindi") return "hi-IN";
    return "en-IN";
  }

  function speakText(text) {
    if (!("speechSynthesis" in window) || !text) {
      JobPrep.components?.showToast?.("Text-to-speech is unavailable in this browser.", "warn");
      return;
    }
    const clean = String(text).replace(/\[Connected Backend AI\]/g, "").trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(clean.slice(0, 1200));
    utt.lang = getSpeechLang();
    utt.rate = Math.max(0.75, Math.min(1.6, loadPrefs().rate || 1.0));
    const st = document.getElementById("vtStatusText");
    utt.onstart = () => { if (st) st.textContent = `Speaking (${utt.lang}, ${utt.rate}x)...`; };
    utt.onend = () => { if (st) st.textContent = ""; };
    utt.onerror = () => { if (st) st.textContent = ""; };
    window.speechSynthesis.speak(utt);
  }

  function stopMic() {
    isListening = false;
    try { recognition?.stop?.(); } catch { /* ignore */ }
    const btn = document.getElementById("vtMicBtn");
    const st = document.getElementById("vtStatusText");
    if (btn) btn.textContent = "🎙 Voice Input";
    if (st && st.textContent.startsWith("Listening")) st.textContent = "";
  }

  function runSafeVoiceCommand(rawText) {
    const t = String(rawText || "").toLowerCase();
    if (!t) return false;
    if (/(revision|srs|punaravritti|पुनरावृत्ति)/.test(t)) {
      JobPrep.navigation?.switchView("revision");
      JobPrep.components?.showToast?.("Opened Revision Hub.", "info");
      return true;
    }
    if (/(mock|test|मॉक)/.test(t) && /(show|open|start|dikhao|खोलो)/.test(t)) {
      JobPrep.navigation?.switchView("mocks");
      JobPrep.components?.showToast?.("Opened Mock Tests.", "info");
      return true;
    }
    const minMatch = t.match(/(\d{1,3})\s*(min|minute|minutes|मिनट)/);
    if (/(focus|timer|study session|फ़ोकस)/.test(t) && minMatch) {
      const m = Math.max(5, Math.min(180, Number(minMatch[1]) || 25));
      JobPrep.modules.focusTimer?.startWithMinutes(m, `Voice ${m}m Focus`);
      JobPrep.navigation?.switchView("focus");
      return true;
    }
    if (/(task|todo|कार्य)/.test(t) && /(open|show|add|dikhao|खोलो)/.test(t)) {
      JobPrep.navigation?.switchView("tasks");
      return true;
    }
    return false;
  }

  function renderQuiz() {
    const qEl = document.getElementById("vtQuizQuestion");
    const scoreEl = document.getElementById("vtQuizScore");
    const item = QUIZ_BANK[quizIdx];
    const isHi = (document.getElementById("mentorLangSelect")?.value || "English") === "Hindi";
    if (qEl && item) qEl.textContent = `[${item.cat}] ${isHi ? item.qHi : item.q}`;
    if (scoreEl) scoreEl.textContent = `Score: ${quizScore}/${quizTotal}`;
  }

  const voiceTutor = {
    onMentorReply(text) {
      lastMentorReply = String(text || "");
      if (loadPrefs().autoSpeak) speakText(lastMentorReply);
    },

    init() {
      if (!document.getElementById("mentorVoiceCard")) return;
      const prefs = loadPrefs();
      const autoCb = document.getElementById("vtAutoSpeak");
      const rateSel = document.getElementById("vtRateSelect");
      if (autoCb) autoCb.checked = prefs.autoSpeak;
      if (rateSel) rateSel.value = String(prefs.rate);

      autoCb?.addEventListener("change", () => {
        savePrefs({ ...loadPrefs(), autoSpeak: Boolean(autoCb.checked) });
      });
      rateSel?.addEventListener("change", () => {
        savePrefs({ ...loadPrefs(), rate: Number(rateSel.value) || 1.0 });
      });

      document.getElementById("vtMicBtn")?.addEventListener("click", () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const st = document.getElementById("vtStatusText");
        if (!SR) {
          if (st) st.textContent = "Speech recognition unavailable in this browser (try Chrome/Edge with internet). Type your question instead.";
          return;
        }
        if (isListening) { stopMic(); return; }
        recognition = new SR();
        recognition.lang = getSpeechLang();
        recognition.continuous = false;
        recognition.interimResults = false;
        const inp = document.getElementById("mentorQuestionInput");
        recognition.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript || "";
          if (inp && transcript) {
            inp.value = `${inp.value} ${transcript}`.trim();
            inp.focus();
          }
          if (st) st.textContent = transcript ? "Transcribed! Edit if needed, then press Ask Mentor or Run Command." : "";
        };
        recognition.onerror = (ev) => {
          if (st) st.textContent = `Voice error: ${ev.error || "permission denied / offline"}.`;
          stopMic();
        };
        recognition.onend = () => stopMic();
        try {
          recognition.start();
          isListening = true;
          document.getElementById("vtMicBtn").textContent = "⏹ Stop Mic";
          if (st) st.textContent = `Listening (${recognition.lang}) — browser may send audio to vendor speech service...`;
        } catch {
          stopMic();
        }
      });

      document.getElementById("vtSpeakLastBtn")?.addEventListener("click", () => {
        if (!lastMentorReply) {
          const bubbles = document.querySelectorAll("#mentorChatStream .mentor-bubble.is-mentor span");
          if (bubbles.length) lastMentorReply = bubbles[bubbles.length - 1].textContent || "";
        }
        if (lastMentorReply) speakText(lastMentorReply);
        else JobPrep.components?.showToast?.("No mentor reply yet to read aloud.", "info");
      });

      document.getElementById("vtStopSpeakBtn")?.addEventListener("click", () => {
        try { window.speechSynthesis?.cancel?.(); } catch { /* ignore */ }
        const st = document.getElementById("vtStatusText");
        if (st) st.textContent = "";
      });

      document.getElementById("vtRunCmdBtn")?.addEventListener("click", () => {
        const q = (document.getElementById("mentorQuestionInput")?.value || "").trim();
        if (!runSafeVoiceCommand(q)) {
          JobPrep.components?.showToast?.('Try: "show revision", "open mock tests", or "start 25 minute focus".', "info");
        }
      });

      document.getElementById("vtExportTranscriptBtn")?.addEventListener("click", () => {
        const msgs = Array.from(document.querySelectorAll("#mentorChatStream .mentor-bubble"));
        const lines = msgs.map((m) => `${m.classList.contains("is-user") ? "You" : "Mentor"}: ${(m.querySelector("span")?.textContent || m.textContent || "").trim()}`);
        utils.downloadFile("job-prep-mentor-transcript.txt", lines.join("\n\n"), "text/plain;charset=utf-8");
      });

      // Deterministic Voice / Text Quiz
      renderQuiz();
      document.getElementById("vtQuizSpeakBtn")?.addEventListener("click", () => {
        const item = QUIZ_BANK[quizIdx];
        const isHi = (document.getElementById("mentorLangSelect")?.value || "English") === "Hindi";
        if (item) speakText(isHi ? item.qHi : item.q);
      });
      document.getElementById("vtQuizNextBtn")?.addEventListener("click", () => {
        quizIdx = (quizIdx + 1) % QUIZ_BANK.length;
        const inp = document.getElementById("vtQuizInput");
        if (inp) inp.value = "";
        const fb = document.getElementById("vtQuizFeedback");
        if (fb) fb.textContent = "";
        renderQuiz();
      });
      document.getElementById("vtQuizCheckBtn")?.addEventListener("click", () => {
        const item = QUIZ_BANK[quizIdx];
        const raw = (document.getElementById("vtQuizInput")?.value || "").trim().toLowerCase();
        const fb = document.getElementById("vtQuizFeedback");
        if (!raw || !item || !fb) return;
        quizTotal += 1;
        const ok = item.ans.some((a) => raw === a || raw.includes(a));
        if (ok) quizScore += 1;
        const msg = ok ? `Correct! ${item.exp}` : `Not quite — expected ${item.ans[0]}. ${item.exp}`;
        fb.textContent = msg;
        fb.className = `badge ${ok ? "badge-emerald" : "badge-amber"}`;
        renderQuiz();
        if (loadPrefs().autoSpeak) speakText(msg);
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.voiceTutor = voiceTutor;
})();
