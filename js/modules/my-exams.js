/**
 * js/modules/my-exams.js — Dedicated Exam Preparation Hub (17 Exams across 4 Categories)
 * SSC (CGL, CHSL, MTS, GD) • Railway (NTPC, Group D, ALP) • Banking (IBPS/SBI PO & Clerk)
 * Uttar Pradesh Govt Exams (UPPSC, UPSSSC PET, UP Police, Lekhpal, RO/ARO, Junior Assistant)
 * Tracks real interactive syllabus progress in LocalStorage; never invents playlist URLs or stats.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const CATEGORIES = ["All", "SSC Exams", "Railway Exams", "Banking Exams", "UP Govt Exams"];

  const OFFICIAL_CHANNELS = {
    quant: { label: "Khan Academy — Math", url: "https://www.khanacademy.org/math" },
    nptel: { label: "NPTEL / IIT Open Lectures", url: "https://www.youtube.com/@iit" },
    sansad: { label: "Sansad TV Official", url: "https://www.youtube.com/@SansadTV" },
    pib: { label: "PIB India Official", url: "https://www.youtube.com/@PIBIndia" },
    ddnews: { label: "DD News Official", url: "https://www.youtube.com/@DDNews" },
    cec: { label: "CEC (UGC) Open Lectures", url: "https://www.youtube.com/@cecedusat" },
    archive: { label: "Internet Archive Videos", url: "https://archive.org/details/movies" },
  };

  const EXAMS = [
    // SSC EXAMS
    {
      id: "ssc_cgl", name: "SSC CGL", category: "SSC Exams", body: "SSC",
      pattern: "Tier-1 (100 Q / 200 Marks) + Tier-2 CBT",
      overview: "Combined Graduate Level recruitment for Group B & C posts across central ministries.",
      channels: ["quant", "sansad", "pib", "cec"],
      syllabus: {
        "Quantitative Aptitude": ["Percentage & Profit/Loss", "Ratio, Proportion & Mixture", "Time, Speed & Distance", "Algebra & Geometry", "Trigonometry & Mensuration"],
        "Reasoning": ["Analogy & Classification", "Coding-Decoding & Series", "Syllogism & Venn Diagrams", "Blood Relations & Direction", "Mirror/Paper Folding"],
        "English Grammar": ["Error Spotting & Sentence Improvement", "Active-Passive & Narration", "Cloze Test & Reading Comprehension", "Idioms, Phrases & One-Word"],
        "General Awareness": ["Indian History & Polity", "Geography & Economy", "General Science", "Static GK & Current Affairs"],
      },
    },
    {
      id: "ssc_chsl", name: "SSC CHSL", category: "SSC Exams", body: "SSC",
      pattern: "Tier-1 (100 Q / 200 Marks) + Tier-2 + Skill/Typing Test",
      overview: "Combined Higher Secondary Level (10+2) for LDC, JSA & DEO vacancies.",
      channels: ["quant", "sansad", "pib"],
      syllabus: {
        "Quantitative Aptitude": ["Number System & Simplification", "Percentage, SI & CI", "Time & Work", "Geometry & Trigonometry Basics", "Data Interpretation"],
        "Reasoning": ["Number & Alphabet Series", "Coding-Decoding", "Puzzles & Seating", "Non-Verbal Reasoning"],
        "English": ["Grammar Rules & Tenses", "Synonyms & Antonyms", "Reading Comprehension", "Sentence Rearrangement"],
        "General Awareness": ["History & Culture", "Polity & Constitution", "Science & Computer Basics", "Current Affairs"],
      },
    },
    {
      id: "ssc_mts", name: "SSC MTS", category: "SSC Exams", body: "SSC",
      pattern: "Session-1 (Maths + Reasoning) & Session-2 (GA + English)",
      overview: "Multi-Tasking (Non-Technical) Staff & Havaldar exam with qualifying Session-1.",
      channels: ["quant", "ddnews", "pib"],
      syllabus: {
        "Numerical Ability": ["LCM & HCF", "Percentage & Average", "Ratio & Time-Work", "Profit, Loss & Discount", "Basic Mensuration"],
        "Reasoning": ["Alpha-Numeric Series", "Coding-Decoding", "Odd One Out", "Basic Syllogism"],
        "General Awareness": ["Static GK & Awards", "Indian History & Polity", "General Science", "Current Affairs"],
        "English": ["Vocabulary & Spellings", "Basic Grammar", "Cloze Passage", "Error Detection"],
      },
    },
    {
      id: "ssc_gd", name: "SSC GD", category: "SSC Exams", body: "SSC",
      pattern: "CBT (80 Q / 160 Marks) + PET/PST + Medical",
      overview: "Constable (GD) in CAPFs, SSF, Rifleman (GD) in Assam Rifles.",
      channels: ["quant", "ddnews", "pib"],
      syllabus: {
        "Elementary Maths": ["Number System", "Percentage & Ratio", "Time, Distance & Work", "Simple & Compound Interest", "Mensuration"],
        "Reasoning": ["Analogies & Differences", "Spatial Orientation", "Visual Memory", "Coding-Decoding"],
        "GK & General Awareness": ["India & Neighbouring Countries", "Sports, History & Culture", "Polity & Science", "Current Events"],
        "English / Hindi": ["Grammar Basics", "Comprehension", "Vocabulary / पर्यायवाची & विलोम"],
      },
    },

    // RAILWAY EXAMS
    {
      id: "rrb_ntpc", name: "RRB NTPC", category: "Railway Exams", body: "RRB",
      pattern: "CBT-1 (100 Q) + CBT-2 (120 Q) + Skill/CBAT",
      overview: "Non-Technical Popular Categories — Station Master, Clerk, Goods Guard & Commercial posts.",
      channels: ["quant", "nptel", "ddnews", "pib"],
      syllabus: {
        "Mathematics": ["Number System & Decimals", "Percentage, SI & CI", "Time & Work, Pipes", "Algebra, Geometry & Trig", "Elementary Statistics"],
        "General Intelligence": ["Analogies & Series", "Coding-Decoding", "Syllogism & Venn", "Data Sufficiency", "Statement-Conclusion"],
        "General Awareness": ["Current Events of National Importance", "Indian History & Freedom Struggle", "Indian Polity & Geography", "Physics, Chemistry & Life Science", "Computer & Environment Basics"],
      },
    },
    {
      id: "rrb_group_d", name: "RRB Group D", category: "Railway Exams", body: "RRB",
      pattern: "CBT (100 Q / 90 Min) + PET + Document Verification",
      overview: "Level-1 posts across Indian Railways zones focusing heavily on General Science & Maths.",
      channels: ["quant", "nptel", "ddnews"],
      syllabus: {
        "General Science": ["Class 10 Physics (Light, Electricity, Force)", "Chemistry (Periodic Table, Acids, Metals)", "Biology (Human Body, Diseases, Plants)"],
        "Mathematics": ["BODMAS & Fractions", "Ratio, Percentage & Profit/Loss", "Time, Work & Distance", "Algebra & Geometry Basics"],
        "Reasoning": ["Analogies & Alphabet Series", "Syllogism & Relationships", "Calendar & Clock", "Venn Diagrams"],
        "Current Affairs & GA": ["Science & Tech", "Sports & Culture", "Govt Schemes & Awards"],
      },
    },
    {
      id: "rrb_alp", name: "RRB ALP", category: "Railway Exams", body: "RRB",
      pattern: "CBT-1 + CBT-2 (Part A & Trade Part B) + CBAT",
      overview: "Assistant Loco Pilot recruitment testing Maths, Science, Reasoning & Basic Engineering.",
      channels: ["nptel", "quant", "archive"],
      syllabus: {
        "Mathematics": ["Number System & BODMAS", "Percentage, Ratio & Average", "Time-Speed-Distance", "Mensuration & Trigonometry"],
        "Reasoning": ["Series & Coding-Decoding", "Statement & Assumptions", "Data Interpretation", "Mirror & Embedded Figures"],
        "Basic Science & Engg.": ["Units, Measurements & Mass", "Work, Power & Energy", "Basic Electricity & Heat", "Engineering Drawing Basics", "Occupational Safety & IT Literacy"],
      },
    },

    // BANKING EXAMS
    {
      id: "ibps_po", name: "IBPS PO", category: "Banking Exams", body: "IBPS",
      pattern: "Prelims (100 Q / 60m) + Mains + Descriptive + Interview",
      overview: "Probationary Officer recruitment across Public Sector Banks in India.",
      channels: ["quant", "sansad", "pib"],
      syllabus: {
        "Quantitative Aptitude": ["Approximation & Number Series", "Quadratic Equations", "Data Interpretation (Bar/Pie/Caselet)", "Arithmetic Word Problems"],
        "Reasoning Ability": ["Seating Arrangement & Puzzles", "Syllogism & Inequalities", "Coding-Decoding & Blood Relation", "Logical / Critical Reasoning"],
        "English Language": ["Reading Comprehension", "Para Jumbles & Cloze Test", "Error Spotting & Phrase Replacement", "Essay & Letter Writing (Mains)"],
        "Banking & GA": ["RBI Policies & Monetary Tools", "Banking Terms & NPA/Basel", "Financial Current Affairs (6 Months)", "Computer Aptitude"],
      },
    },
    {
      id: "ibps_clerk", name: "IBPS Clerk", category: "Banking Exams", body: "IBPS",
      pattern: "Prelims (100 Q / 60m) + Mains (190 Q / 160m)",
      overview: "Clerical cadre exam focused on high speed and accuracy in Quant, Reasoning & English.",
      channels: ["quant", "ddnews", "pib"],
      syllabus: {
        "Numerical Ability": ["Simplification & Approximation", "Missing/Wrong Number Series", "Arithmetic Basics", "Data Interpretation"],
        "Reasoning": ["Floor/Box/Linear Puzzles", "Inequality & Syllogism", "Alpha-Numeric Series", "Direction & Blood Relation"],
        "English": ["Reading Comprehension", "Cloze Test & Fillers", "Error Detection & Spelling"],
        "General / Financial Awareness": ["Current Affairs (Last 4–6 Months)", "Static Banking GK", "Govt Schemes"],
      },
    },
    {
      id: "sbi_po", name: "SBI PO", category: "Banking Exams", body: "SBI",
      pattern: "Prelims + Mains (Objective + Descriptive) + Psychometric & Interview",
      overview: "State Bank of India Probationary Officer — highest-level banking aptitude & DI exam.",
      channels: ["quant", "sansad", "pib"],
      syllabus: {
        "Data Analysis & Interpretation": ["Caselet & Missing DI", "Probability & Permutations", "Data Sufficiency", "Arithmetic Comparison"],
        "Reasoning & Computer": ["Complex Multi-Variable Puzzles", "Machine Input-Output", "Critical Reasoning", "Data Sufficiency"],
        "English": ["Inference-Based RC", "Connectors & Starters", "Descriptive Essay & Formal Letter"],
        "Banking & Economy": ["RBI Circulars & Economic Survey", "Union Budget", "Financial Awareness & Schemes"],
      },
    },
    {
      id: "sbi_clerk", name: "SBI Clerk", category: "Banking Exams", body: "SBI",
      pattern: "Prelims (100 Q / 60m) + Mains (190 Q / 160m) + LPT",
      overview: "Junior Associate (Customer Support & Sales) across State Bank of India branches.",
      channels: ["quant", "ddnews", "pib"],
      syllabus: {
        "Quantitative Aptitude": ["Simplification (10–15 Q)", "Number Series & Quadratic", "DI Charts & Tables", "Arithmetic Word Problems"],
        "Reasoning": ["Puzzles & Seating", "Syllogism & Inequality", "Blood Relation & Order/Ranking"],
        "English": ["RC & Vocabulary", "Error Spotting", "Sentence Rearrangement"],
        "General & Financial Awareness": ["Banking Current Affairs", "Static GK", "RBI & Monetary Basics"],
      },
    },

    // UTTAR PRADESH GOVERNMENT EXAMS
    {
      id: "uppsc", name: "UPPSC PCS", category: "UP Govt Exams", body: "UPPSC",
      pattern: "Prelims (GS-1 + CSAT) + Mains (8 Papers incl. UP Special) + Interview",
      overview: "Uttar Pradesh Provincial Civil Services for SDM, DSP, BDO & state gazetted posts.",
      channels: ["sansad", "pib", "cec", "ddnews"],
      syllabus: {
        "History, Culture & UP Special": ["Ancient, Medieval & Modern India", "Indian National Movement", "UP History, Culture, Tribes & Heritage"],
        "Polity & Governance": ["Indian Constitution & Amendments", "Parliament, State Legislature & Panchayati Raj", "Public Policy & UP Governance"],
        "Geography & Environment": ["Indian & World Geography", "UP Rivers, Climate, Soils & Crops", "Ecology, Biodiversity & Climate Change"],
        "Economy & Current Affairs": ["Indian Economy & Union/UP Budget", "UP Govt Schemes & Demography", "National, International & UP Current Affairs"],
        "CSAT & General Science": ["Comprehension & Interpersonal Skills", "Maths & Reasoning Basics", "General Science"],
      },
    },
    {
      id: "upsssc_pet", name: "UPSSSC PET", category: "UP Govt Exams", body: "UPSSSC",
      pattern: "Offline OMR (100 Q / 100 Marks / 2 Hours, -0.25 negative)",
      overview: "Preliminary Eligibility Test qualifying candidates for UP Group C mains exams.",
      channels: ["quant", "pib", "ddnews", "cec"],
      syllabus: {
        "History & National Movement": ["Indus Valley to Modern India", "1857 Revolt & Freedom Struggle"],
        "Polity, Geography & Economy": ["Constitution & Panchayati Raj", "Rivers, Mountains & Time Zones", "Five-Year Plans, GST & Reforms"],
        "Elementary Arithmetic & DI": ["Percentage, Square Roots & Average", "Graph Interpretation (10 Marks)", "Table Interpretation (10 Marks)"],
        "General Hindi & English": ["संधि, विलोम, पर्यायवाची, मुहावरे", "अपठित गद्यांश", "Basic English Grammar & Passage"],
        "Science, Reasoning & CA": ["Physics/Chem/Bio Basics", "Logic & Reasoning", "National, Global & UP Current Affairs"],
      },
    },
    {
      id: "up_police", name: "UP Police Constable / SI", category: "UP Govt Exams", body: "UPPRPB",
      pattern: "Written Exam (150 Q / 300 Marks) + DV/PST + PET",
      overview: "Uttar Pradesh Police Constable & Sub-Inspector recruitment covering GK, UP GK, Hindi, Maths & Mental Aptitude.",
      channels: ["quant", "ddnews", "pib"],
      syllabus: {
        "General Knowledge & UP GK": ["Indian History, Geography & Polity", "UP Education, Culture, Police & Administration", "Internal Security & Current Affairs"],
        "General Hindi": ["वर्णमाला, तत्सम-तद्भव, संधि, समास", "अलंकार, रस, छंद & मुहावरे", "हिंदी साहित्य एवं प्रसिद्ध लेखक"],
        "Numerical & Mental Ability": ["Number System, Percentage, Profit/Loss", "Ratio, Time-Work & Mensuration", "Logical Diagrams & Coding"],
        "Reasoning / Mental Aptitude": ["Law & Order, Public Interest", "Series, Analogy & Blood Relation", "Venn Diagrams & Direction Sense"],
      },
    },
    {
      id: "up_lekhpal", name: "UP Lekhpal", category: "UP Govt Exams", body: "UPSSSC",
      pattern: "Mains Exam (100 Q / 100 Marks / 2 Hours via PET)",
      overview: "UP Rajasva Lekhpal focusing on Hindi, Maths, GK, UP Special & Rural Development.",
      channels: ["quant", "pib", "cec"],
      syllabus: {
        "General Hindi": ["समास, पर्यायवाची, विलोम, तत्सम-तद्भव", "संधियाँ, लोकोक्तियाँ & मुहावरे", "अनेकार्थी शब्द एवं अपठित गद्यांश"],
        "Mathematics": ["Arithmetic & Percentage", "Statistics (Mean, Median, Mode)", "Algebra & Geometry Basics"],
        "General Knowledge & UP GK": ["Indian History, Polity & Geography", "UP Special GK & Current Affairs", "Computer Basics"],
        "Gram Samaj & Vikas": ["Indian Rural Administration", "Land Measurement (Bigha/Hectare)", "Central & UP Rural Welfare Schemes"],
      },
    },
    {
      id: "up_ro_aro", name: "UP RO / ARO", category: "UP Govt Exams", body: "UPPSC",
      pattern: "Prelims (GS 140 Q + Hindi 60 Q) + Mains + Typing (ARO)",
      overview: "Review Officer & Assistant Review Officer at UP Secretariat & UPPSC.",
      channels: ["sansad", "pib", "cec", "ddnews"],
      syllabus: {
        "General Studies (140 Q)": ["Modern History & Culture", "Polity, Geography & Economy", "General Science & Environment", "UP Special (Census, Culture, Economy)", "Current Affairs (National + UP)"],
        "General Hindi (60 Q)": ["विलोम शब्द (10 Q)", "वाक्य एवं वर्तनी शुद्धि (10 Q)", "अनेक शब्दों के एक शब्द (10 Q)", "तत्सम-तद्भव (10 Q)", "विशेष्य एवं विशेषण (10 Q)", "पर्यायवाची शब्द (10 Q)"],
      },
    },
    {
      id: "upsssc_ja", name: "UPSSSC Junior Assistant", category: "UP Govt Exams", body: "UPSSSC",
      pattern: "Mains (100 Q: Hindi, Reasoning, GK, Computer, UP Special) + Typing",
      overview: "Junior Assistant clerical recruitment across Uttar Pradesh state departments.",
      channels: ["nptel", "pib", "ddnews"],
      syllabus: {
        "Hindi Parigyan & Lekhan": ["व्याकरण, शब्दावली, विलोम, पर्यायवाची", "अपठित गद्यांश व पत्र लेखन"],
        "General Intelligence": ["Analogy, Series & Coding", "Blood Relations & Syllogism", "Statement & Logic"],
        "General Knowledge": ["History, Geography & Polity", "Current Affairs & Govt Schemes"],
        "Computer & IT Knowledge": ["Hardware, Software & OS", "MS Office, Internet & Email", "Cyber Security, AI & Digital India"],
        "UP General Knowledge": ["UP History, Rivers, Culture & Districts", "UP Schemes, Census & Economy"],
      },
    },
  ];

  let activeCat = "All";
  let selectedExamId = "ssc_cgl";

  function loadProgressMap() {
    const m = storage.getJSON(STORAGE_KEYS.examSyllabus, {});
    return m && typeof m === "object" ? m : {};
  }

  function saveProgressMap(m) {
    storage.setJSON(STORAGE_KEYS.examSyllabus, m);
    JobPrep.emit("data:changed");
  }

  function computeExamProgress(exam, progressMap) {
    const doneSet = progressMap[exam.id] || {};
    let total = 0;
    let done = 0;
    Object.entries(exam.syllabus).forEach(([subj, topics]) => {
      topics.forEach((_, idx) => {
        total += 1;
        if (doneSet[`${subj}::${idx}`]) done += 1;
      });
    });
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function loadPinned() {
    const arr = storage.getJSON(STORAGE_KEYS.activeExams, null);
    if (Array.isArray(arr) && arr.length > 0) return arr;
    return ["ssc_cgl", "ibps_po", "rrb_ntpc", "uppsc"];
  }

  const myExams = {
    getExams: () => EXAMS,

    getPinnedSummaries() {
      const progress = loadProgressMap();
      const pinned = loadPinned();
      return pinned
        .map((id) => EXAMS.find((e) => e.id === id))
        .filter(Boolean)
        .map((e) => ({ exam: e, ...computeExamProgress(e, progress) }));
    },

    render() {
      const tabsEl = document.getElementById("myExamsCategoryTabs");
      const gridEl = document.getElementById("myExamsGrid");
      const detailEl = document.getElementById("myExamsDetail");
      if (!gridEl || !detailEl) return;

      const progress = loadProgressMap();
      const pinned = loadPinned();

      if (tabsEl) {
        tabsEl.innerHTML = CATEGORIES.map(
          (cat) => `<button type="button" class="chip ${activeCat === cat ? "is-active" : ""}" data-exam-cat="${esc(cat)}">${esc(cat)}</button>`
        ).join("");
      }

      const visible = activeCat === "All" ? EXAMS : EXAMS.filter((e) => e.category === activeCat);
      if (!visible.some((e) => e.id === selectedExamId) && visible.length) {
        selectedExamId = visible[0].id;
      }

      gridEl.innerHTML = visible
        .map((exam) => {
          const stat = computeExamProgress(exam, progress);
          const isPin = pinned.includes(exam.id);
          return `
            <button type="button" class="exam-card ${exam.id === selectedExamId ? "is-selected" : ""}" data-select-exam="${esc(exam.id)}">
              <div class="exam-card-head">
                <div>
                  <span class="badge badge-purple">${esc(exam.category)}</span>
                  <h3 class="exam-card-title" style="margin-top:6px;">${esc(exam.name)}</h3>
                </div>
                <span class="badge ${stat.pct >= 70 ? "badge-emerald" : "badge-cyan"}">${stat.pct}%</span>
              </div>
              <p class="exam-card-meta">${esc(exam.body)} • ${esc(exam.pattern)}</p>
              <div class="exam-progress-track" aria-hidden="true">
                <div class="exam-progress-fill" style="width:${stat.pct}%;"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;color:var(--text-muted);">
                <span>${stat.done}/${stat.total} syllabus topics</span>
                <span>${isPin ? "★ Pinned" : "Click to inspect"}</span>
              </div>
            </button>`;
        })
        .join("");

      const exam = EXAMS.find((e) => e.id === selectedExamId) || EXAMS[0];
      const stat = computeExamProgress(exam, progress);
      const isPin = pinned.includes(exam.id);
      const doneSet = progress[exam.id] || {};
      const savedVideos = (storage.getJSON(STORAGE_KEYS.courseVideos, []) || []).filter(
        (v) => v && (v.exam === exam.name || v.exam === exam.category || String(v.exam || "").toLowerCase().includes(exam.body.toLowerCase()) || v.exam === "All Exams")
      );

      detailEl.innerHTML = `
        <div class="glass-card card-pad">
          <div class="card-head" style="flex-wrap:wrap;">
            <div>
              <span class="badge badge-cyan">${esc(exam.category)} • ${esc(exam.body)}</span>
              <h2 class="card-title" style="margin-top:6px;font-size:1.3rem;">${esc(exam.name)}</h2>
              <p class="card-subtitle">${esc(exam.overview)}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn ${isPin ? "btn-secondary" : "btn-ghost"} btn-sm" data-pin-exam="${esc(exam.id)}">${isPin ? "★ Pinned on Dashboard" : "☆ Pin to Dashboard"}</button>
              <button type="button" class="btn btn-primary btn-sm" data-exam-nav="mocks">Mock Tests →</button>
              <button type="button" class="btn btn-secondary btn-sm" data-exam-nav="practice">PYQ Bank →</button>
            </div>
          </div>

          <div class="exam-detail-panel">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:0.9rem;">Interactive Syllabus Checklist</strong>
                <span class="badge badge-emerald">${stat.done} / ${stat.total} (${stat.pct}%)</span>
              </div>
              <div class="exam-progress-track" style="margin-bottom:12px;">
                <div class="exam-progress-fill" style="width:${stat.pct}%;"></div>
              </div>
              ${Object.entries(exam.syllabus)
                .map(([subj, topics]) => {
                  const sDone = topics.filter((_, i) => doneSet[`${subj}::${i}`]).length;
                  return `
                    <div class="syllabus-group">
                      <div class="syllabus-group-head">
                        <span>${esc(subj)}</span>
                        <span class="badge badge-slate">${sDone}/${topics.length}</span>
                      </div>
                      ${topics
                        .map((topic, idx) => {
                          const key = `${subj}::${idx}`;
                          const checked = Boolean(doneSet[key]);
                          return `
                            <label class="syllabus-item ${checked ? "is-done" : ""}">
                              <input type="checkbox" data-syl-exam="${esc(exam.id)}" data-syl-key="${esc(key)}" ${checked ? "checked" : ""} />
                              <span>${esc(topic)}</span>
                            </label>`;
                        })
                        .join("")}
                    </div>`;
                })
                .join("")}
            </div>

            <div class="stack-md">
              <div class="syllabus-group">
                <div class="syllabus-group-head"><span>Exam Pattern</span></div>
                <p style="font-size:0.84rem;color:var(--text-secondary);margin:0;">${esc(exam.pattern)}</p>
              </div>

              <div class="syllabus-group">
                <div class="syllabus-group-head">
                  <span>Free Public Channels (No Login)</span>
                  <button type="button" class="btn btn-ghost btn-sm" data-exam-nav="videos">All Courses →</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${exam.channels
                    .map((ck) => OFFICIAL_CHANNELS[ck])
                    .filter(Boolean)
                    .map(
                      (ch) => `
                      <div class="dash-mini-item">
                        <div class="dash-mini-copy">
                          <div class="dash-mini-title">${esc(ch.label)}</div>
                          <div class="dash-mini-meta">Official free channel • Zero registration</div>
                        </div>
                        <a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(ch.url))}" target="_blank" rel="noopener noreferrer">Open ↗</a>
                      </div>`
                    )
                    .join("")}
                </div>
              </div>

              <div class="syllabus-group">
                <div class="syllabus-group-head">
                  <span>Your Saved Courses (${savedVideos.length})</span>
                </div>
                ${savedVideos.length
                  ? savedVideos
                      .slice(0, 4)
                      .map(
                        (v) => `
                        <div class="dash-mini-item" style="margin-bottom:6px;">
                          <div class="dash-mini-copy">
                            <div class="dash-mini-title">${esc(v.title)}</div>
                            <div class="dash-mini-meta">${esc(v.subject)} • ${esc(v.portal || "YouTube")} • ${esc(v.status || "Not Started")}</div>
                          </div>
                          <a class="btn btn-ghost btn-sm" href="${esc(utils.safeUrl(v.url) || "#")}" target="_blank" rel="noopener noreferrer">↗</a>
                        </div>`
                      )
                      .join("")
                  : `<p style="font-size:0.8rem;color:var(--text-muted);margin:0;">Add YouTube playlists in Free Courses to link them here automatically.</p>`}
              </div>
            </div>
          </div>
        </div>`;
      this.renderOverlap();
      this.renderFinder();
    },

    renderFinder() {
      const box = document.getElementById("myExamsFinderResults");
      if (!box) return;
      const qual = document.getElementById("finderQualSelect")?.value || "all";
      const track = document.getElementById("finderTrackSelect")?.value || "all";
      const QUAL_MAP = {
        ssc_cgl: "grad", ssc_chsl: "12", ssc_mts: "10", ssc_gd: "10",
        rrb_ntpc: "12", rrb_group_d: "10", rrb_alp: "iti",
        ibps_po: "grad", ibps_clerk: "grad", sbi_po: "grad", sbi_clerk: "grad",
        uppsc: "grad", upsssc_pet: "10", up_police: "12", up_lekhpal: "12", up_ro_aro: "grad", upsssc_ja: "12",
      };
      const QUAL_LABEL = { "10": "Class 10", "12": "Class 12 / 10+2", iti: "ITI / Diploma", grad: "Graduation" };
      const RANK = { "10": 1, "12": 2, iti: 2, grad: 3 };
      const userRank = qual === "all" ? 99 : (RANK[qual] || 99);

      const matches = EXAMS.filter((e) => {
        if (track !== "all" && e.category !== track) return false;
        const req = QUAL_MAP[e.id] || "grad";
        if (qual === "all") return true;
        if (qual === "iti") return req === "10" || req === "iti";
        return RANK[req] <= userRank;
      });

      if (!matches.length) {
        box.innerHTML = `<div class="empty-state">No exams match this qualification &amp; track combination.</div>`;
        return;
      }

      const progress = loadProgressMap();
      box.innerHTML = `
        <div class="exam-grid" style="margin-bottom:8px;">
          ${matches.map((e) => {
            const req = QUAL_MAP[e.id] || "grad";
            const st = computeExamProgress(e, progress);
            return `
              <div class="dash-mini-item" style="flex-direction:column;align-items:stretch;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-size:0.9rem;">${esc(e.name)}</strong>
                  <span class="badge badge-emerald">${esc(QUAL_LABEL[req])}</span>
                </div>
                <div class="dash-mini-meta">${esc(e.category)} • ${esc(e.body)} • ${st.pct}% syllabus done</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" data-finder-inspect="${esc(e.id)}">View Syllabus</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-finder-nav="resources">Official Portals ↗</button>
                </div>
              </div>`;
          }).join("")}
        </div>
        <p class="field-hint" style="margin:0;">Showing typical baseline educational qualification matches only. Exact age limits, category relaxations, stream rules, and salary/pay levels vary by recruitment cycle — always verify the official notification PDF.</p>`;
    },

    renderOverlap() {
      const selA = document.getElementById("overlapExamA");
      const selB = document.getElementById("overlapExamB");
      const body = document.getElementById("myExamsOverlapBody");
      if (!selA || !selB || !body) return;

      if (selA.options.length === 0) {
        const opts = EXAMS.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("");
        selA.innerHTML = opts;
        selB.innerHTML = opts;
        selA.value = "ssc_cgl";
        selB.value = "rrb_ntpc";
      }

      const exA = EXAMS.find((e) => e.id === selA.value) || EXAMS[0];
      const exB = EXAMS.find((e) => e.id === selB.value) || EXAMS[1] || EXAMS[0];
      const normKey = (s) => {
        const l = String(s || "").toLowerCase();
        if (/math|quant|numerical|data analysis|arithmetic/.test(l)) return "Mathematics / Quant";
        if (/reason|mental|intelligence/.test(l)) return "Reasoning";
        if (/english/.test(l)) return "English";
        if (/hindi/.test(l)) return "Hindi";
        if (/science|engg/.test(l)) return "General Science";
        if (/polity|governance/.test(l)) return "Polity";
        if (/history/.test(l)) return "History";
        if (/geo|environment/.test(l)) return "Geography & Env";
        if (/economy|bank/.test(l)) return "Economy / Banking";
        if (/computer/.test(l)) return "Computer Knowledge";
        if (/up |uttar/.test(l)) return "UP Special GK";
        return "General Awareness & CA";
      };

      const setA = new Set(Object.keys(exA.syllabus).map(normKey));
      const setB = new Set(Object.keys(exB.syllabus).map(normKey));
      const shared = [...setA].filter((x) => setB.has(x));
      const onlyA = [...setA].filter((x) => !setB.has(x));
      const onlyB = [...setB].filter((x) => !setA.has(x));

      const progress = loadProgressMap();
      const sA = computeExamProgress(exA, progress);
      const sB = computeExamProgress(exB, progress);
      const routine = storage.getJSON("examTracker_plannerRoutine_v19", null);
      const dailyMins = Array.isArray(routine) && routine.length
        ? Math.max(30, routine.reduce((s, r) => s + (Math.max(0, Number(r.minutes) || 0)), 0))
        : 150;
      const remA = Math.max(0, sA.total - sA.done);
      const remB = Math.max(0, sB.total - sB.done);
      const estWeeksA = Math.ceil((remA * 45) / (dailyMins * 6));
      const estWeeksB = Math.ceil((remB * 45) / (dailyMins * 6));

      body.innerHTML = `
        <div class="grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:12px;">
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label" style="margin-bottom:6px;">Shared Subjects (${shared.length})</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${shared.length ? shared.map((s) => `<span class="badge badge-emerald">${esc(s)}</span>`).join("") : `<span class="field-hint">None overlapping</span>`}
            </div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label" style="margin-bottom:6px;">${esc(exA.name)} Only (${onlyA.length})</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${onlyA.length ? onlyA.map((s) => `<span class="badge badge-purple">${esc(s)}</span>`).join("") : `<span class="field-hint">Fully shared</span>`}
            </div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="field-label" style="margin-bottom:6px;">${esc(exB.name)} Only (${onlyB.length})</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${onlyB.length ? onlyB.map((s) => `<span class="badge badge-cyan">${esc(s)}</span>`).join("") : `<span class="field-hint">Fully shared</span>`}
            </div>
          </div>
        </div>
        <div class="glass-sub" style="padding:12px;">
          <div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;">
            <span style="font-size:0.84rem;"><strong>${esc(exA.name)}:</strong> ${remA} topics remaining (~${estWeeksA} wks at ${dailyMins}m/day × 6d/wk)</span>
            <span style="font-size:0.84rem;"><strong>${esc(exB.name)}:</strong> ${remB} topics remaining (~${estWeeksB} wks)</span>
          </div>
          <p class="field-hint" style="margin:6px 0 0;">Indicative pacing estimate assuming ~45 min per unchecked syllabus topic from your editable Study Planner routine — not a prediction of exam qualification.</p>
        </div>`;
    },

    init() {
      this.render();
      document.getElementById("overlapExamA")?.addEventListener("change", () => this.renderOverlap());
      document.getElementById("overlapExamB")?.addEventListener("change", () => this.renderOverlap());
      document.getElementById("finderQualSelect")?.addEventListener("change", () => this.renderFinder());
      document.getElementById("finderTrackSelect")?.addEventListener("change", () => this.renderFinder());
      document.getElementById("myExamsFinderResults")?.addEventListener("click", (e) => {
        const ins = e.target.closest("[data-finder-inspect]");
        if (ins) {
          selectedExamId = ins.dataset.finderInspect;
          activeCat = "All";
          this.render();
          document.getElementById("myExamsDetail")?.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        const nav = e.target.closest("[data-finder-nav]");
        if (nav) JobPrep.navigation?.switchView(nav.dataset.finderNav);
      });

      document.getElementById("myExamsCategoryTabs")?.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-exam-cat]");
        if (!chip) return;
        activeCat = chip.dataset.examCat;
        this.render();
      });

      document.getElementById("myExamsGrid")?.addEventListener("click", (e) => {
        const card = e.target.closest("[data-select-exam]");
        if (!card) return;
        selectedExamId = card.dataset.selectExam;
        this.render();
      });

      document.getElementById("myExamsDetail")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-syl-exam]");
        if (!cb) return;
        const map = loadProgressMap();
        const id = cb.dataset.sylExam;
        map[id] = map[id] || {};
        if (cb.checked) map[id][cb.dataset.sylKey] = true;
        else delete map[id][cb.dataset.sylKey];
        saveProgressMap(map);
        this.render();
      });

      document.getElementById("myExamsDetail")?.addEventListener("click", (e) => {
        const navBtn = e.target.closest("[data-exam-nav]");
        if (navBtn) {
          JobPrep.navigation?.switchView(navBtn.dataset.examNav);
          return;
        }
        const pinBtn = e.target.closest("[data-pin-exam]");
        if (pinBtn) {
          const id = pinBtn.dataset.pinExam;
          let pinned = [...loadPinned()];
          if (pinned.includes(id)) pinned = pinned.filter((x) => x !== id);
          else pinned.unshift(id);
          if (pinned.length === 0) pinned = [id];
          storage.setJSON(STORAGE_KEYS.activeExams, pinned.slice(0, 6));
          JobPrep.emit("data:changed");
          this.render();
          JobPrep.components.showToast("Updated pinned exams on Dashboard!", "success");
        }
      });

      // Indicative Career Interest & Track Matcher (zero fake eligibility guarantees)
      document.getElementById("ciMatchBtn")?.addEventListener("click", () => {
        const ws = document.getElementById("ciWorkStyle")?.value || "desk";
        const st = document.getElementById("ciStateFocus")?.value || "all";
        const out = document.getElementById("ciMatchResult");
        if (!out) return;
        const map = {
          desk: st === "up"
            ? { tracks: "UPPSC PCS, UP RO/ARO, UPSSSC Junior Assistant, UP Lekhpal & SSC CGL/CHSL", why: "Aligns with office/administrative governance roles with strong UP state focus." }
            : { tracks: "SSC CGL, SSC CHSL, SSC MTS & State PSC administrative posts", why: "Focuses on central/state clerical and executive office roles." },
          banking: { tracks: "IBPS PO/Clerk, SBI PO/Clerk & RBI Assistant", why: "Centers on quantitative speed, financial literacy, customer handling & structured banking careers." },
          field: st === "up"
            ? { tracks: "UP Police Constable/SI, SSC GD & SSC CPO", why: "Matches uniformed public-safety roles (verify official physical standards in notification PDF)." }
            : { tracks: "SSC GD, SSC CPO & State Police recruitments", why: "Matches uniformed field roles (physical standards vary strictly by official notice)." },
          tech: { tracks: "RRB ALP, RRB Technician & RRB NTPC", why: "Pairs well with ITI/Diploma/Science backgrounds and operations-oriented railway roles." },
        };
        const pick = map[ws] || map.desk;
        out.innerHTML = `<strong>Suggested Tracks:</strong> ${esc(pick.tracks)} — ${esc(pick.why)} <em>Always verify official eligibility, age cutoff &amp; domicile rules in the recruitment PDF.</em>`;
      });

      document.getElementById("ciAskMentorBtn")?.addEventListener("click", () => {
        const ws = document.getElementById("ciWorkStyle")?.selectedOptions?.[0]?.textContent || "Administrative";
        const qual = document.getElementById("finderQualSelect")?.selectedOptions?.[0]?.textContent || "All Qualifications";
        JobPrep.navigation?.switchView("mentor");
        const inp = document.getElementById("mentorQuestionInput");
        if (inp) {
          inp.value = `Compare suitable government exam tracks for qualification "${qual}" and interest "${ws}".`;
          inp.focus();
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.myExams = myExams;
})();
