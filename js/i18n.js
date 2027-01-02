/**
 * js/i18n.js — Unified English / Hindi (हिंदी) / Hinglish Localization Engine,
 * Transliteration Search Expansion & Government Exam Terminology Glossary.
 *
 * - Persists choice in `examTracker_lang_v1` (works for Guests without login).
 * - Syncs existing Mentor, Notification & Student Success language settings.
 * - Preserves all official exam names, icons, badges, user data & progress.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const esc = (s) => (JobPrep.utils?.escapeHtml ? JobPrep.utils.escapeHtml(s) : String(s ?? ""));

  const LANG_KEY = "examTracker_lang_v1";
  const SUPPORTED = ["en", "hi", "hinglish"];
  const LABEL_MAP = { en: "English", hi: "Hindi", hinglish: "Hinglish" };
  const HTML_LANG_MAP = { en: "en", hi: "hi", hinglish: "en-IN" };

  const NAV_LABELS = {
    dashboard: { en: "Dashboard", hi: "डैशबोर्ड", hinglish: "Dashboard" },
    exams: { en: "My Exams", hi: "मेरी परीक्षाएं", hinglish: "Mere Exams" },
    success: { en: "Success Journey", hi: "सफलता यात्रा", hinglish: "Success Journey" },
    intelligence: { en: "Exam Intelligence", hi: "परीक्षा इंटेलिजेंस", hinglish: "Exam Intelligence" },
    analytics: { en: "Analytics", hi: "विश्लेषण", hinglish: "Analytics" },
    planner: { en: "Study Planner", hi: "अध्ययन योजना", hinglish: "Study Planner" },
    timetable: { en: "Timetable", hi: "समय-सारणी", hinglish: "Timetable" },
    tasks: { en: "Tasks", hi: "कार्य सूची", hinglish: "Tasks" },
    focus: { en: "Focus Studio", hi: "फ़ोकस स्टूडियो", hinglish: "Focus Studio" },
    practice: { en: "Practice Arena", hi: "अभ्यास क्षेत्र", hinglish: "Practice Arena" },
    "speed-math": { en: "Speed Math", hi: "स्पीड मैथ्स", hinglish: "Speed Math" },
    mocks: { en: "Mock Tests", hi: "मॉक टेस्ट", hinglish: "Mock Tests" },
    "current-affairs": { en: "Current Affairs", hi: "समसामयिकी", hinglish: "Current Affairs" },
    flashcards: { en: "Flashcards", hi: "फ़्लैशकार्ड", hinglish: "Flashcards" },
    revision: { en: "Revision Hub", hi: "पुनरावृत्ति केंद्र", hinglish: "Revision Hub" },
    vault: { en: "Knowledge Vault", hi: "ज्ञान भंडार", hinglish: "Knowledge Vault" },
    mentor: { en: "AI Study Mentor", hi: "एआई अध्ययन मेंटर", hinglish: "AI Study Mentor" },
    community: { en: "Community", hi: "समुदाय और मंच", hinglish: "Community & Forums" },
    interview: { en: "Interview Prep", hi: "साक्षात्कार तैयारी", hinglish: "Interview Prep" },
    videos: { en: "Free Courses", hi: "निःशुल्क कोर्स", hinglish: "Free Courses" },
    resources: { en: "Resources", hi: "संसाधन", hinglish: "Resources" },
    settings: { en: "Settings", hi: "सेटिंग्स", hinglish: "Settings" },
  };

  const SECTION_TITLES = {
    dashboard: { en: "Welcome back, Achiever!", hi: "स्वागत है, अभ्यर्थी!", hinglish: "Welcome back, Achiever!" },
    exams: { en: "My Exams", hi: "मेरी परीक्षाएं", hinglish: "Mere Target Exams" },
    success: { en: "Student Success & Selection Journey", hi: "सफलता और चयन यात्रा", hinglish: "Student Success & Selection Journey" },
    intelligence: { en: "Exam Intelligence", hi: "परीक्षा इंटेलिजेंस", hinglish: "Exam Intelligence" },
    analytics: { en: "Analytics & Progress Reports", hi: "विश्लेषण और प्रगति रिपोर्ट", hinglish: "Analytics & Progress Reports" },
    planner: { en: "Smart Study Planner", hi: "स्मार्ट अध्ययन योजना", hinglish: "Smart Study Planner" },
    timetable: { en: "My Timetable", hi: "मेरी समय-सारणी", hinglish: "Mera Timetable" },
    tasks: { en: "Study Tasks", hi: "अध्ययन कार्य", hinglish: "Study Tasks" },
    focus: { en: "Focus Studio", hi: "फ़ोकस स्टूडियो", hinglish: "Focus Studio" },
    practice: { en: "Practice Arena & PYQ Bank", hi: "अभ्यास और पूर्व-वर्ष प्रश्न बैंक", hinglish: "Practice Arena & PYQ Bank" },
    "speed-math": { en: "Speed Math Lab", hi: "स्पीड मैथ्स लैब", hinglish: "Speed Math Lab" },
    mocks: { en: "Mock Tests & CBT Engine", hi: "मॉक टेस्ट और सीबीटी इंजन", hinglish: "Mock Tests & CBT Engine" },
    "current-affairs": { en: "Current Affairs & GK Hub", hi: "समसामयिकी एवं सामान्य ज्ञान", hinglish: "Current Affairs & GK Hub" },
    flashcards: { en: "Flashcards", hi: "फ़्लैशकार्ड", hinglish: "Flashcards" },
    revision: { en: "Revision Hub", hi: "पुनरावृत्ति केंद्र", hinglish: "Revision Hub" },
    vault: { en: "Knowledge Vault", hi: "ज्ञान भंडार एवं नोट्स", hinglish: "Knowledge Vault & Notes" },
    mentor: { en: "AI Study Mentor", hi: "एआई अध्ययन मेंटर", hinglish: "AI Study Mentor" },
    community: { en: "Community & Doubt Workbench", hi: "समुदाय एवं संदेह समाधान", hinglish: "Community & Doubt Workbench" },
    interview: { en: "Interview Prep Studio", hi: "साक्षात्कार तैयारी स्टूडियो", hinglish: "Interview Prep Studio" },
    videos: { en: "Free Courses & YouTube", hi: "निःशुल्क कोर्स और यूट्यूब", hinglish: "Free Courses & YouTube" },
    resources: { en: "Resources & Portals", hi: "संसाधन एवं आधिकारिक पोर्टल", hinglish: "Resources & Official Portals" },
    settings: { en: "Settings", hi: "सेटिंग्स", hinglish: "Settings" },
  };

  const UI_STRINGS = {
    searchPlaceholder: {
      en: "Search tasks, mocks, news, courses, Hindi/Hinglish...",
      hi: "कार्य, मॉक, समाचार, कोर्स, गणित/तर्कशक्ति खोजें...",
      hinglish: "Search karein: ganit, reasoning, courses, mocks...",
    },
    streakLabel: { en: "day streak", hi: "दिन स्ट्रीक", hinglish: "day streak" },
    navGroupOverview: { en: "Overview", hi: "सारांश", hinglish: "Overview" },
    navGroupPlan: { en: "Plan & Focus", hi: "योजना और फ़ोकस", hinglish: "Plan & Focus" },
    navGroupPractice: { en: "Practice & Learn", hi: "अभ्यास और अध्ययन", hinglish: "Practice & Learn" },
    navGroupRetain: { en: "Retain & System", hi: "पुनरावृत्ति और सिस्टम", hinglish: "Retain & System" },
    glossaryTitle: { en: "Exam Terminology Glossary (EN • हिंदी • Hinglish)", hi: "परीक्षा शब्दावली शब्दकोश (EN • हिंदी • Hinglish)", hinglish: "Exam Glossary (EN • Hindi • Hinglish)" },
    glossarySub: { en: "Search official government exam terms in English, Hindi or Hinglish.", hi: "सरकारी परीक्षा के आधिकारिक शब्दों को हिंदी, अंग्रेज़ी या हिंग्लिश में खोजें।", hinglish: "Official exam terms ko English, Hindi ya Hinglish me search karein." },
  };

  // Transliteration equivalence groups (supports Hindi, Hinglish & English global search)
  const SEARCH_SYNONYMS = [
    ["math", "mathematics", "quant", "quantitative", "ganit", "गणित", "अंकगणित"],
    ["reasoning", "tarkshakti", "तर्कशक्ति", "buddhimatta", "बुद्धिमत्ता"],
    ["english", "angrezi", "अंग्रेजी", "अंग्रेज़ी", "grammar", "vyakaran", "व्याकरण"],
    ["hindi", "हिन्दी", "हिंदी", "sahitya", "साहित्य"],
    ["history", "itihas", "इतिहास"],
    ["geography", "bhugol", "भूगोल"],
    ["polity", "samvidhan", "संविधान", "rajvyavastha", "राजव्यवस्था"],
    ["economy", "economics", "arthvyavastha", "अर्थव्यवस्था", "banking"],
    ["science", "vigyan", "विज्ञान", "physics", "chemistry", "biology"],
    ["computer", "कंप्यूटर", "कम्प्यूटर"],
    ["current affairs", "samsamayiki", "समसामयिकी", "news", "samachar", "समाचार"],
    ["exam", "pariksha", "परीक्षा", "recruitment", "bharti", "भर्ती"],
    ["syllabus", "pathyakram", "पाठ्यक्रम"],
    ["mock", "test", "मॉक", "टेस्ट"],
    ["note", "notes", "नोट्स", "pdf"],
    ["course", "video", "playlist", "कोर्स", "वीडियो"],
    ["goal", "lakshya", "लक्ष्य"],
    ["revision", "punaravritti", "पुनरावृत्ति", "flashcard", "srs"],
  ];

  // Verified Government Examination Terminology Glossary
  const GLOSSARY = [
    { en: "Eligibility", hi: "पात्रता", hinglish: "Patrata / Qualification", cat: "Recruitment" },
    { en: "Syllabus", hi: "पाठ्यक्रम", hinglish: "Pathyakram", cat: "Exam Pattern" },
    { en: "Admit Card", hi: "प्रवेश पत्र", hinglish: "Pravesh Patra", cat: "Recruitment" },
    { en: "Cut-off", hi: "न्यूनतम अर्हक अंक", hinglish: "Minimum qualifying marks", cat: "Results" },
    { en: "Negative Marking", hi: "ऋणात्मक अंकन", hinglish: "Galat uttar par penalty", cat: "Exam Pattern" },
    { en: "Answer Key", hi: "उत्तर कुंजी", hinglish: "Uttar Kunji", cat: "Results" },
    { en: "Merit List", hi: "योग्यता सूची", hinglish: "Chayan / Merit list", cat: "Results" },
    { en: "Preliminary Examination", hi: "प्रारंभिक परीक्षा", hinglish: "Prelims / Tier-1", cat: "Exam Pattern" },
    { en: "Main Examination", hi: "मुख्य परीक्षा", hinglish: "Mains / Tier-2", cat: "Exam Pattern" },
    { en: "Document Verification", hi: "दस्तावेज़ सत्यापन", hinglish: "Documents ki jaanch (DV)", cat: "Recruitment" },
    { en: "Vacancy / Notification", hi: "रिक्ति / अधिसूचना", hinglish: "Bharti notice / pad", cat: "Recruitment" },
    { en: "Quantitative Aptitude", hi: "मात्रात्मक अभिरुचि", hinglish: "Maths / Ganit", cat: "Subjects" },
    { en: "General Intelligence & Reasoning", hi: "सामान्य बुद्धिमत्ता एवं तर्कशक्ति", hinglish: "Reasoning / Tarkshakti", cat: "Subjects" },
    { en: "General Awareness", hi: "सामान्य जागरूकता", hinglish: "GA / Samanya Gyan", cat: "Subjects" },
    { en: "Current Affairs", hi: "समसामयिकी", hinglish: "Latest news & events", cat: "Subjects" },
    { en: "Previous Year Questions (PYQ)", hi: "पिछले वर्षों के प्रश्न", hinglish: "Purane exam papers", cat: "Practice" },
    { en: "Normalization", hi: "मानकीकरण", hinglish: "Multi-shift score balancing", cat: "Results" },
    { en: "Age Relaxation", hi: "आयु सीमा में छूट", hinglish: "Upper age me chhoot", cat: "Recruitment" },
    { en: "Fundamental Rights", hi: "मौलिक अधिकार", hinglish: "Constitution ke basic rights", cat: "Polity" },
    { en: "Directive Principles (DPSP)", hi: "राज्य के नीति निदेशक तत्व", hinglish: "Rajya ke nirdeshak tatva", cat: "Polity" },
    { en: "Monetary Policy", hi: "मौद्रिक नीति", hinglish: "RBI ki interest rate policy", cat: "Banking" },
    { en: "Fiscal Deficit", hi: "राजकोषीय घाटा", hinglish: "Govt revenue vs expenditure gap", cat: "Economy" },
    { en: "Percentage", hi: "प्रतिशत", hinglish: "100 ke comparison me value", cat: "Maths" },
    { en: "Compound Interest", hi: "चक्रवृद्धि ब्याज", hinglish: "Byaj par byaj", cat: "Maths" },
  ];

  let currentLang = "en";

  function normalizeLang(v) {
    const s = String(v || "").toLowerCase().trim();
    if (s === "hi" || s === "hindi" || s === "हिंदी") return "hi";
    if (s === "hinglish") return "hinglish";
    return "en";
  }

  function applyDOM() {
    const root = document.documentElement;
    root.setAttribute("lang", HTML_LANG_MAP[currentLang] || "en");
    root.setAttribute("data-lang", currentLang);

    // Topbar language selector
    const topSel = document.getElementById("topbarLangSelect");
    if (topSel && topSel.value !== currentLang) topSel.value = currentLang;

    // Sidebar nav items (preserve icons & badge spans)
    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      const view = btn.dataset.view;
      const lbl = btn.querySelector(".nav-label");
      const entry = NAV_LABELS[view];
      if (lbl && entry) {
        lbl.textContent = entry[currentLang] || entry.en;
        btn.setAttribute("data-tooltip", entry[currentLang] || entry.en);
      }
    });

    // Sidebar group labels
    const groupKeys = ["navGroupOverview", "navGroupPlan", "navGroupPractice", "navGroupRetain"];
    document.querySelectorAll(".nav-group-label").forEach((el, idx) => {
      const k = groupKeys[idx];
      if (k && UI_STRINGS[k]) el.textContent = UI_STRINGS[k][currentLang] || UI_STRINGS[k].en;
    });

    // Search placeholder & streak text
    const searchIn = document.getElementById("globalSearchInput");
    if (searchIn) searchIn.placeholder = UI_STRINGS.searchPlaceholder[currentLang] || UI_STRINGS.searchPlaceholder.en;
    const streakTxt = document.querySelector(".streak-text-long");
    if (streakTxt) streakTxt.textContent = UI_STRINGS.streakLabel[currentLang] || UI_STRINGS.streakLabel.en;

    // Section H1 titles (skip dashboard hero greeting if dynamic)
    Object.keys(SECTION_TITLES).forEach((secId) => {
      const sec = document.getElementById(`section-${secId}`);
      if (!sec) return;
      const h1 = sec.querySelector(".section-title");
      if (h1 && secId !== "dashboard") {
        h1.textContent = SECTION_TITLES[secId][currentLang] || SECTION_TITLES[secId].en;
      }
    });

    // Glossary header
    const gTitle = document.getElementById("glossaryTitle");
    const gSub = document.getElementById("glossarySubtitle");
    if (gTitle) gTitle.textContent = UI_STRINGS.glossaryTitle[currentLang] || UI_STRINGS.glossaryTitle.en;
    if (gSub) gSub.textContent = UI_STRINGS.glossarySub[currentLang] || UI_STRINGS.glossarySub.en;
  }

  function syncOtherModules() {
    const label = LABEL_MAP[currentLang] || "English";
    const mentorSel = document.getElementById("mentorLangSelect");
    if (mentorSel && mentorSel.value !== label) mentorSel.value = label;
    const ssSel = document.getElementById("ssLangSelect");
    if (ssSel && ssSel.value !== label) ssSel.value = label;

    try {
      const nRaw = window.localStorage.getItem("examTracker_notifPrefs_v20");
      const nObj = nRaw ? JSON.parse(nRaw) : { quietEnabled: true, quietStart: "22:00", quietEnd: "07:00", lang: label };
      if (nObj.lang !== label) {
        nObj.lang = label;
        window.localStorage.setItem("examTracker_notifPrefs_v20", JSON.stringify(nObj));
      }
      const pRaw = window.localStorage.getItem("examTracker_successPrivacy_v22");
      if (pRaw) {
        const pObj = JSON.parse(pRaw);
        if (pObj && pObj.lang !== label) {
          pObj.lang = label;
          window.localStorage.setItem("examTracker_successPrivacy_v22", JSON.stringify(pObj));
        }
      }
    } catch { /* ignore */ }

    JobPrep.modules?.notificationCenter?.render?.();
    JobPrep.modules?.studentSuccess?.render?.();
  }

  function renderGlossary() {
    const body = document.getElementById("glossaryTbody");
    if (!body) return;
    const q = (document.getElementById("glossarySearchInput")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("glossaryCatSelect")?.value || "all";
    const tokens = i18n.expandQueryTokens(q);
    const rows = GLOSSARY.filter((g) => {
      if (cat !== "all" && g.cat !== cat) return false;
      if (!q) return true;
      const hay = `${g.en} ${g.hi} ${g.hinglish} ${g.cat}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    body.innerHTML = rows.length
      ? rows.map((g) => `
          <tr>
            <td><strong>${esc(g.en)}</strong></td>
            <td lang="hi">${esc(g.hi)}</td>
            <td>${esc(g.hinglish)}</td>
            <td><span class="badge badge-slate">${esc(g.cat)}</span></td>
          </tr>`).join("")
      : `<tr><td colspan="4" class="text-muted">No matching terminology found.</td></tr>`;
  }

  const i18n = {
    getLang: () => currentLang,
    getLabel: () => LABEL_MAP[currentLang] || "English",
    getGlossary: () => GLOSSARY.slice(),

    t(key, fallback = "") {
      const e = UI_STRINGS[key];
      if (!e) return fallback || key;
      return e[currentLang] || e.en || fallback;
    },

    expandQueryTokens(rawQuery) {
      const q = String(rawQuery || "").trim().toLowerCase();
      if (!q) return [];
      const set = new Set([q]);
      SEARCH_SYNONYMS.forEach((group) => {
        if (group.some((term) => q.includes(term) || term.includes(q))) {
          group.forEach((term) => set.add(term));
        }
      });
      return Array.from(set);
    },

    setLang(nextLang, persist = true) {
      const clean = normalizeLang(nextLang);
      currentLang = SUPPORTED.includes(clean) ? clean : "en";
      if (persist) {
        try { window.localStorage.setItem(LANG_KEY, currentLang); } catch { /* ignore */ }
      }
      applyDOM();
      syncOtherModules();
      renderGlossary();
    },

    init() {
      let saved = "en";
      try { saved = window.localStorage.getItem(LANG_KEY) || "en"; } catch { /* ignore */ }
      currentLang = normalizeLang(saved);
      applyDOM();
      renderGlossary();

      document.getElementById("topbarLangSelect")?.addEventListener("change", (e) => {
        this.setLang(e.target.value, true);
        JobPrep.components?.showToast?.(`Language switched to ${LABEL_MAP[currentLang] || "English"}`, "info");
      });

      document.getElementById("glossarySearchInput")?.addEventListener("input", () => renderGlossary());
      document.getElementById("glossaryCatSelect")?.addEventListener("change", () => renderGlossary());
    },
  };

  JobPrep.i18n = i18n;
})();
