/**
 * js/modules/course-videos.js — No-Login Free Course Videos Library & Google Sheets Sync
 * Supports privacy-enhanced YouTube embeds (youtube-nocookie.com), YouTube playlists,
 * Internet Archive embeds, and open no-login portals (Khan Academy, NPTEL, Sansad TV, etc.).
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const SUBJECTS_15 = [
    "All Subjects",
    "Mathematics",
    "Quantitative Aptitude",
    "Reasoning",
    "English Grammar",
    "Hindi Grammar",
    "General Knowledge",
    "General Science",
    "Indian History",
    "Indian Geography",
    "Indian Polity",
    "Indian Economy",
    "Computer Knowledge",
    "Current Affairs",
    "Banking Awareness",
    "Uttar Pradesh GK",
  ];

  const LEARNING_PATHS = [
    {
      id: "lp_ssc",
      title: "SSC Foundation",
      examFilter: "SSC CGL",
      steps: ["Basic Mathematics", "Reasoning Foundation", "English Grammar", "General Studies", "Previous-Year Questions"],
    },
    {
      id: "lp_rail",
      title: "Railway Foundation",
      examFilter: "Railways",
      steps: ["Mathematics", "Reasoning", "General Science", "General Awareness", "Railway Previous-Year Questions"],
    },
    {
      id: "lp_bank",
      title: "Banking Foundation",
      examFilter: "Banking",
      steps: ["Quantitative Aptitude", "Reasoning", "English", "Banking Awareness", "Current Affairs"],
    },
    {
      id: "lp_up",
      title: "UP Govt Exam Foundation",
      examFilter: "UP Govt",
      steps: ["Hindi Grammar", "Mathematics", "Reasoning", "General Knowledge", "Uttar Pradesh GK", "Current Affairs"],
    },
  ];

  const DEFAULT_VIDEOS = [
    {
      id: "vid_def_nptel",
      title: "NPTEL / IIT Open Video Lectures (No Login)",
      exam: "All Exams",
      subject: "Mathematics",
      topic: "Engineering, Maths & Core Fundamentals",
      portal: "NPTEL / YouTube",
      language: "English",
      level: "Intermediate",
      lessons: 0,
      durationMin: 0,
      url: "https://www.youtube.com/@iit",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "Browse free public playlists directly on YouTube without creating an account.",
    },
    {
      id: "vid_def_sansad",
      title: "Sansad TV — Polity, Budget & Current Affairs",
      exam: "UPSC / IAS",
      subject: "Indian Polity",
      topic: "Parliament, Schemes & Policy Explainers",
      portal: "Sansad TV / YouTube",
      language: "Bilingual",
      level: "Intermediate",
      lessons: 0,
      durationMin: 0,
      url: "https://www.youtube.com/@SansadTV",
      embedId: "",
      status: "Not Started",
      bookmarked: true,
      notes: "Official public broadcaster channel for UPSC, UPPSC, State PSC & SSC GS.",
    },
    {
      id: "vid_def_pib",
      title: "PIB India Official Briefings & Schemes",
      exam: "All Exams",
      subject: "Current Affairs",
      topic: "Government Schemes & Official Updates",
      portal: "PIB India / YouTube",
      language: "Bilingual",
      level: "Beginner",
      lessons: 0,
      durationMin: 0,
      url: "https://www.youtube.com/@PIBIndia",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "Official press briefings from Government of India ministries.",
    },
    {
      id: "vid_def_ddnews",
      title: "DD News — Daily National & Global Bulletins",
      exam: "Banking",
      subject: "Current Affairs",
      topic: "Daily News & Economy Highlights",
      portal: "DD News / YouTube",
      language: "Bilingual",
      level: "Beginner",
      lessons: 0,
      durationMin: 0,
      url: "https://www.youtube.com/@DDNews",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "Free public news bulletins with zero registration required.",
    },
    {
      id: "vid_def_cec",
      title: "CEC (UGC) Open University Lectures",
      exam: "UPSC / IAS",
      subject: "Indian History",
      topic: "History, Geography, Economy & Social Sciences",
      portal: "CEC / YouTube",
      language: "English",
      level: "Advanced",
      lessons: 0,
      durationMin: 0,
      url: "https://www.youtube.com/@cecedusat",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "UGC Consortium for Educational Communication public lecture archive.",
    },
    {
      id: "vid_def_khan",
      title: "Khan Academy — Arithmetic, Algebra & Geometry",
      exam: "SSC CGL",
      subject: "Quantitative Aptitude",
      topic: "Foundational Maths & Statistics",
      portal: "Khan Academy",
      language: "English",
      level: "Beginner",
      lessons: 0,
      durationMin: 0,
      url: "https://www.khanacademy.org/math",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "Lessons play directly in the browser without signing in (opens in new tab).",
    },
    {
      id: "vid_def_archive",
      title: "Internet Archive — Free Downloadable Lectures",
      exam: "All Exams",
      subject: "General Knowledge",
      topic: "Portable Offline Educational Videos",
      portal: "Archive.org",
      language: "English",
      level: "Beginner",
      lessons: 0,
      durationMin: 0,
      url: "https://archive.org/details/movies",
      embedId: "",
      status: "Not Started",
      bookmarked: false,
      notes: "Stream or download public-domain videos for offline preparation.",
    },
  ];

  const STATUS_ORDER = ["Not Started", "Watching", "Completed"];
  let examFilter = "all";
  let subjectFilter = "All Subjects";
  let channelFilter = "all";
  let levelFilter = "all";
  let sortMode = "recent";
  let statusFilter = "all";
  let bookmarkedOnly = false;
  let searchQuery = "";
  let editingId = null;
  let lastFilteredIds = [];
  let activeDetailId = null;

  function posterToneForSubject(subj) {
    const s = String(subj || "").toLowerCase();
    if (/math|quant|computer/.test(s)) return "";
    if (/history|geography|polity|uttar/.test(s)) return "tone-emerald";
    if (/current|economy|general knowledge/.test(s)) return "tone-cyan";
    return "tone-amber";
  }

  function thumbHtml(v) {
    const id = String(v.embedId || extractEmbedId(v.url) || "").trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return `
        <div class="course-thumb-wrap">
          <img class="course-thumb-img" src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="${esc(v.title)}" loading="lazy" />
          <span class="course-level-pill">${esc(v.level || "Beginner")}</span>
        </div>`;
    }
    const tone = posterToneForSubject(v.subject);
    return `
      <div class="course-thumb-wrap">
        <div class="course-poster ${tone}">
          <span class="course-poster-tag">${esc(v.portal || "Open Portal")}</span>
          <span class="course-poster-title">${esc(v.subject || "Free Course")}</span>
        </div>
        <span class="course-level-pill">${esc(v.level || "Beginner")}</span>
      </div>`;
  }

  function extractEmbedId(rawUrl) {
    const u = String(rawUrl || "").trim();
    if (!u) return "";
    const ytMatch = u.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch) return ytMatch[1];
    const plMatch = u.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
    if (plMatch && /youtube\.com|youtu\.be/i.test(u)) return `pl:${plMatch[1]}`;
    const iaMatch = u.match(/archive\.org\/(?:details|embed)\/([A-Za-z0-9._-]+)/i);
    if (iaMatch && iaMatch[1].toLowerCase() !== "movies") return `ia:${iaMatch[1]}`;
    return "";
  }

  function detectPortal(rawUrl) {
    const u = String(rawUrl || "").toLowerCase();
    if (u.includes("youtube.com") || u.includes("youtu.be")) return "YouTube";
    if (u.includes("khanacademy.org")) return "Khan Academy";
    if (u.includes("archive.org")) return "Archive.org";
    if (u.includes("nptel.ac.in")) return "NPTEL";
    if (u.includes("swayam")) return "SWAYAM";
    return "Open Portal";
  }

  function buildSafeEmbedUrl(embedId) {
    const id = String(embedId || "").trim();
    if (!id) return "";
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    }
    if (id.startsWith("pl:")) {
      const listId = id.slice(3);
      if (/^[A-Za-z0-9_-]{10,}$/.test(listId)) {
        return `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}`;
      }
    }
    if (id.startsWith("ia:")) {
      const iaId = id.slice(3);
      if (/^[A-Za-z0-9._-]+$/.test(iaId)) {
        return `https://archive.org/embed/${iaId}`;
      }
    }
    return "";
  }

  function normalizeVideo(raw) {
    const url = utils.safeUrl(raw && raw.url);
    return {
      id: String((raw && raw.id) || utils.uid("vid")).trim(),
      title: String((raw && raw.title) || "").trim(),
      exam: String((raw && raw.exam) || "All Exams").trim(),
      subject: String((raw && raw.subject) || "General Knowledge").trim(),
      topic: String((raw && raw.topic) || "").trim(),
      portal: String((raw && raw.portal) || detectPortal(url)).trim(),
      language: String((raw && raw.language) || "English").trim(),
      level: ["Beginner", "Intermediate", "Advanced"].includes(raw && raw.level) ? raw.level : "Beginner",
      lessons: Math.max(0, Math.round(Number(raw && raw.lessons) || 0)),
      durationMin: Math.max(0, Math.round(Number(raw && raw.durationMin) || 0)),
      url,
      embedId: String((raw && raw.embedId) || extractEmbedId(url)).trim(),
      status: STATUS_ORDER.includes(raw && raw.status) ? raw.status : "Not Started",
      bookmarked: Boolean(raw && raw.bookmarked),
      notes: String((raw && raw.notes) || "").trim(),
      lastWatchedAt: (raw && raw.lastWatchedAt) || "",
    };
  }

  function statusBadgeClass(status) {
    if (status === "Completed") return "badge-emerald";
    if (status === "Watching") return "badge-cyan";
    return "badge-slate";
  }

  function stopPlayerFrame() {
    const frame = document.getElementById("videoPlayerFrame");
    if (frame) frame.setAttribute("src", "about:blank");
  }

  const courseVideos = {
    getVideos() {
      const v = storage.getJSON(STORAGE_KEYS.courseVideos, null);
      if (Array.isArray(v)) return v;
      storage.setJSON(STORAGE_KEYS.courseVideos, DEFAULT_VIDEOS);
      return DEFAULT_VIDEOS;
    },

    getRecentCourses(limit = 4) {
      const list = this.getVideos().filter((v) => v && v.status !== "Completed");
      list.sort((a, b) => {
        const ta = a.lastWatchedAt || "";
        const tb = b.lastWatchedAt || "";
        if (ta !== tb) return tb.localeCompare(ta);
        if (a.status === "Watching" && b.status !== "Watching") return -1;
        if (b.status === "Watching" && a.status !== "Watching") return 1;
        return (b.bookmarked ? 1 : 0) - (a.bookmarked ? 1 : 0);
      });
      return list.slice(0, limit);
    },

    markOpened(videoId) {
      const list = [...this.getVideos()];
      const item = list.find((x) => x.id === videoId);
      if (!item) return;
      item.lastWatchedAt = new Date().toISOString();
      if (item.status === "Not Started") item.status = "Watching";
      this.saveVideos(list);
    },

    saveVideos(list) {
      storage.setJSON(STORAGE_KEYS.courseVideos, list);
      JobPrep.emit("data:changed");
    },

    openPlayer(video) {
      const modal = document.getElementById("videoPlayerModal");
      const frame = document.getElementById("videoPlayerFrame");
      const titleEl = document.getElementById("videoPlayerTitle");
      const metaEl = document.getElementById("videoPlayerMeta");
      const extLink = document.getElementById("videoPlayerExternalLink");
      const safeHref = utils.safeUrl(video.url);
      const embedUrl = buildSafeEmbedUrl(video.embedId || extractEmbedId(video.url));

      if (!embedUrl) {
        if (safeHref) window.open(safeHref, "_blank", "noopener,noreferrer");
        else JobPrep.components.showToast("Invalid video URL.", "warn");
        return;
      }
      if (!modal || !frame) return;
      if (titleEl) titleEl.textContent = video.title || "Course Video";
      if (metaEl) metaEl.textContent = [video.exam, video.subject, video.portal, video.language, video.durationMin ? `${video.durationMin}m` : ""].filter(Boolean).join(" • ");
      if (extLink) {
        extLink.setAttribute("href", safeHref || "#");
      }
      frame.setAttribute("src", embedUrl);
      modal.classList.remove("hidden");
    },

    closePlayer() {
      stopPlayerFrame();
      document.getElementById("videoPlayerModal")?.classList.add("hidden");
    },

    logStudyMinutes(video) {
      const mins = Math.max(0, Number(video.durationMin) || 0);
      if (mins <= 0) return;
      const todayISO = utils.date.formatDateISO(new Date());
      const cur = Math.max(0, Number(storage.get(`${STORAGE_KEYS.focusPrefix}${todayISO}`, "0")) || 0);
      storage.set(`${STORAGE_KEYS.focusPrefix}${todayISO}`, String(cur + mins));
      JobPrep.sync?.scheduleAutoSync?.(todayISO, utils.date.getDayName(new Date()));
      JobPrep.components.showToast(`Logged +${mins} min to today's study time!`, "success");
    },

    saveToNotes(video) {
      const notes = storage.getJSON(STORAGE_KEYS.digitalNotes, []) || [];
      const arr = Array.isArray(notes) ? notes : [];
      const body = [
        `Source: ${video.portal} (${video.url})`,
        `Exam: ${video.exam} | Subject: ${video.subject}${video.topic ? ` | Topic: ${video.topic}` : ""}`,
        "",
        video.notes || "Key lecture takeaways:",
      ].join("\n");
      arr.unshift({
        id: utils.uid("note"),
        title: `Video: ${video.title}`.slice(0, 120),
        subject: video.subject || "General",
        topic: video.topic || "Course Video",
        tags: `video,${video.exam}`,
        body,
        pinned: false,
        archived: false,
        updatedAt: new Date().toISOString(),
      });
      storage.setJSON(STORAGE_KEYS.digitalNotes, arr);
      JobPrep.sync?.syncAppState?.({ silent: true });
      JobPrep.emit("data:changed");
      JobPrep.components.showToast("Saved lecture summary to Digital Notes!", "success");
    },

    addToSrs(video) {
      if (!JobPrep.modules.revision?.addCard) return;
      const back = video.notes || `${video.portal} — ${video.topic || video.subject}\n${video.url}`;
      const res = JobPrep.modules.revision.addCard({
        front: `Revise Video: ${video.title}`,
        back,
        subject: video.subject || "General",
        difficulty: "Medium",
      });
      if (res && res.ok) {
        JobPrep.components.showToast("Added video to Spaced Repetition queue!", "success");
      }
    },

    exportCSV() {
      const list = this.getVideos();
      const csvEsc = utils.csvEscape;
      const rows = [["Video ID", "Title", "Exam", "Subject", "Topic", "Portal", "Language", "Duration (min)", "Status", "Bookmarked", "URL", "Notes"]];
      list.forEach((v) => {
        rows.push([v.id, v.title, v.exam, v.subject, v.topic || "", v.portal || "", v.language || "", v.durationMin || 0, v.status || "Not Started", v.bookmarked ? "Yes" : "No", v.url || "", v.notes || ""]);
      });
      utils.downloadFile(
        `job-prep-course-videos-${utils.date.formatDateISO(new Date())}.csv`,
        rows.map((r) => r.map(csvEsc).join(",")).join("\n"),
        "text/csv;charset=utf-8"
      );
      JobPrep.components.showToast(`Exported ${list.length} video(s) to CSV.`, "success");
    },

    renderStats(list) {
      const statsEl = document.getElementById("courseVideosStats");
      if (!statsEl) return;
      const total = list.length;
      const done = list.filter((v) => v.status === "Completed").length;
      const saved = list.filter((v) => v.bookmarked).length;
      const mins = list.filter((v) => v.status === "Completed").reduce((s, v) => s + (Number(v.durationMin) || 0), 0);
      statsEl.innerHTML = [
        `<span class="badge badge-slate">${total} videos</span>`,
        `<span class="badge badge-emerald">${done} completed</span>`,
        `<span class="badge badge-purple">${saved} bookmarked</span>`,
        mins > 0 ? `<span class="badge badge-cyan">${mins} min watched</span>` : "",
      ].filter(Boolean).join("");
    },

    render() {
      const grid = document.getElementById("courseVideosGrid");
      if (!grid) return;

      const all = this.getVideos();
      this.renderStats(all);

      const subjSel = document.getElementById("courseVideosSubjectFilter");
      if (subjSel && subjSel.options.length === 0) {
        subjSel.innerHTML = SUBJECTS_15.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
      }

      const chanSel = document.getElementById("courseVideosChannelFilter");
      if (chanSel) {
        const channels = [...new Set(all.map((v) => String(v && v.portal || "").trim()).filter(Boolean))].sort();
        const prev = channelFilter;
        chanSel.innerHTML = `<option value="all">All Channels</option>` + channels.map((c) => `<option value="${esc(c)}" ${c === prev ? "selected" : ""}>${esc(c)}</option>`).join("");
      }

      this.renderLearningPaths();

      const q = searchQuery.trim().toLowerCase();
      const filtered = all.filter((v) => {
        if (!v) return false;
        if (examFilter !== "all" && v.exam !== "All Exams") {
          const ex = String(v.exam || "").toLowerCase();
          if (examFilter === "SSC CGL" && !ex.includes("ssc")) return false;
          else if (examFilter === "Banking" && !/(bank|ibps|sbi)/.test(ex)) return false;
          else if (examFilter === "Railways" && !/(rail|rrb)/.test(ex)) return false;
          else if (examFilter === "UP Govt" && !/(uppsc|upsssc|up police|up lekhpal|up ro|uttar)/.test(ex)) return false;
          else if (!["SSC CGL", "Banking", "Railways", "UP Govt"].includes(examFilter) && v.exam !== examFilter) return false;
        }
        if (subjectFilter !== "All Subjects" && v.subject !== subjectFilter) return false;
        if (channelFilter !== "all" && (v.portal || "") !== channelFilter) return false;
        if (levelFilter !== "all" && (v.level || "Beginner") !== levelFilter) return false;
        if (statusFilter !== "all" && v.status !== statusFilter) return false;
        if (bookmarkedOnly && !v.bookmarked) return false;
        if (q && !`${v.title} ${v.subject} ${v.topic || ""} ${v.portal || ""} ${v.exam} ${v.language || ""} ${v.level || ""} ${v.notes || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const levelRank = { Beginner: 0, Intermediate: 1, Advanced: 2 };
      if (sortMode === "alpha") filtered.sort((a, b) => String(a.title).localeCompare(String(b.title)));
      else if (sortMode === "beginner") filtered.sort((a, b) => (levelRank[a.level] ?? 9) - (levelRank[b.level] ?? 9));
      else if (sortMode === "completed") filtered.sort((a, b) => (b.status === "Completed" ? 1 : 0) - (a.status === "Completed" ? 1 : 0));
      else filtered.sort((a, b) => String(b.lastWatchedAt || "").localeCompare(String(a.lastWatchedAt || "")));

      lastFilteredIds = filtered.map((v) => v.id);

      if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;">No course videos match these filters. Add a free YouTube, NPTEL, Khan Academy, or Archive.org link above!</div>`;
        return;
      }

      grid.innerHTML = filtered
        .map((v) => {
          const safeHref = utils.safeUrl(v.url);
          const hasEmbed = Boolean(buildSafeEmbedUrl(v.embedId || extractEmbedId(v.url)));
          const nextStatus = STATUS_ORDER[(STATUS_ORDER.indexOf(v.status) + 1) % STATUS_ORDER.length];
          const metaParts = [
            v.portal,
            v.language,
            Number(v.lessons) > 0 ? `${v.lessons} lessons` : "",
            Number(v.durationMin) > 0 ? `${v.durationMin} min` : "",
            v.topic,
          ].filter(Boolean);
          return `
            <article class="resource-card video-card course-card">
              ${thumbHtml(v)}
              <div class="course-body">
                <div class="video-card-top">
                  <div class="video-badges">
                    <span class="badge badge-emerald">FREE</span>
                    <span class="badge badge-purple">${esc(v.exam)}</span>
                    <span class="badge badge-cyan">${esc(v.subject)}</span>
                    <span class="badge ${statusBadgeClass(v.status)}">${esc(v.status)}</span>
                  </div>
                  <button type="button" class="icon-btn" data-vid-bm="${esc(v.id)}" aria-label="${v.bookmarked ? "Remove bookmark" : "Bookmark video"}" title="${v.bookmarked ? "Bookmarked" : "Bookmark"}">${v.bookmarked ? "★" : "☆"}</button>
                </div>
                <h3 class="resource-title"><button type="button" style="background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit;cursor:pointer;" data-vid-detail="${esc(v.id)}">${esc(v.title)}</button></h3>
                <p class="resource-note">${esc(metaParts.join(" • "))}</p>
                ${v.notes ? `<p class="video-notes">${esc(v.notes)}</p>` : ""}
                <div class="resource-foot video-actions">
                  <div class="video-btn-group">
                    ${hasEmbed ? `<button type="button" class="btn btn-primary btn-sm" data-vid-play="${esc(v.id)}">▶ ${v.status === "Watching" ? "Continue" : "Watch"}</button>` : ""}
                    <button type="button" class="btn btn-secondary btn-sm" data-vid-detail="${esc(v.id)}">Details</button>
                    <a class="btn ${hasEmbed ? "btn-ghost" : "btn-primary"} btn-sm" data-vid-open="${esc(v.id)}" href="${esc(safeHref || "#")}" target="_blank" rel="noopener noreferrer">${v.status === "Watching" && !hasEmbed ? "Continue ↗" : "Open ↗"}</a>
                  </div>
                  <div class="video-btn-group">
                    <button type="button" class="btn btn-secondary btn-sm" data-vid-status="${esc(v.id)}" title="Switch to ${esc(nextStatus)}">${v.status === "Completed" ? "✓ Done" : (v.status === "Watching" ? "Finish" : "Start")}</button>
                    <button type="button" class="icon-btn" data-vid-edit="${esc(v.id)}" title="Edit video">✎</button>
                    <button type="button" class="icon-btn" data-vid-note="${esc(v.id)}" title="Save to Digital Notes">📝</button>
                    <button type="button" class="icon-btn" data-vid-srs="${esc(v.id)}" title="Add to SRS Revision">🔁</button>
                    <button type="button" class="icon-btn danger" data-vid-del="${esc(v.id)}" title="Delete video">✕</button>
                  </div>
                </div>
              </div>
            </article>`;
        })
        .join("");
    },

    resetForm() {
      editingId = null;
      const form = document.getElementById("addCourseVideoForm");
      form?.reset();
      const submitBtn = document.getElementById("vidSubmitBtn");
      if (submitBtn) submitBtn.textContent = "Save Video";
      document.getElementById("vidCancelEditBtn")?.classList.add("hidden");
    },

    loadIntoForm(video) {
      editingId = video.id;
      const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ""; };
      setVal("vidTitle", video.title);
      setVal("vidUrl", video.url);
      setVal("vidExam", video.exam);
      setVal("vidSubject", video.subject);
      setVal("vidTopic", video.topic || "");
      setVal("vidPortal", video.portal || "");
      setVal("vidLang", video.language || "English");
      setVal("vidLevel", video.level || "Beginner");
      setVal("vidLessons", video.lessons || "");
      setVal("vidDuration", video.durationMin || "");
      setVal("vidNotes", video.notes || "");
      const submitBtn = document.getElementById("vidSubmitBtn");
      if (submitBtn) submitBtn.textContent = "Update Video";
      document.getElementById("vidCancelEditBtn")?.classList.remove("hidden");
      document.getElementById("vidTitle")?.focus();
    },

    renderLearningPaths() {
      const box = document.getElementById("courseLearningPaths");
      if (!box) return;
      const state = storage.getJSON(STORAGE_KEYS.learningPaths, {}) || {};
      box.innerHTML = LEARNING_PATHS.map((lp) => {
        const done = lp.steps.filter((_, i) => state[`${lp.id}_${i}`]).length;
        const pct = Math.round((done / lp.steps.length) * 100);
        return `
          <div class="learning-path-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:0.94rem;color:var(--text-primary);">${esc(lp.title)}</strong>
              <span class="badge ${pct === 100 ? "badge-emerald" : "badge-cyan"}">${pct}%</span>
            </div>
            <div class="exam-progress-track"><div class="exam-progress-fill" style="width:${pct}%;"></div></div>
            ${lp.steps
              .map((step, i) => {
                const key = `${lp.id}_${i}`;
                const checked = Boolean(state[key]);
                return `<label class="roadmap-milestone ${checked ? "is-done" : ""}"><input type="checkbox" data-lp-key="${esc(key)}" ${checked ? "checked" : ""} /><span>${esc(step)}</span></label>`;
              })
              .join("")}
            <button type="button" class="btn btn-ghost btn-sm" style="align-self:flex-start;margin-top:auto;" data-lp-filter="${esc(lp.examFilter)}">Filter ${esc(lp.examFilter)} Courses →</button>
          </div>`;
      }).join("");
    },

    openDetail(videoId) {
      const all = this.getVideos();
      const v = all.find((item) => item && item.id === videoId);
      const modal = document.getElementById("courseDetailModal");
      const body = document.getElementById("courseDetailBody");
      if (!v || !modal || !body) return;
      activeDetailId = v.id;
      const safeHref = utils.safeUrl(v.url) || "#";
      const embedUrl = buildSafeEmbedUrl(v.embedId || extractEmbedId(v.url));
      const idx = lastFilteredIds.indexOf(v.id);
      const prevId = idx > 0 ? lastFilteredIds[idx - 1] : null;
      const nextId = idx >= 0 && idx < lastFilteredIds.length - 1 ? lastFilteredIds[idx + 1] : null;
      const related = all.filter((x) => x && x.id !== v.id && (x.subject === v.subject || x.exam === v.exam)).slice(0, 4);

      body.innerHTML = `
        <div class="course-detail-layout">
          <div>
            ${embedUrl
              ? `<div class="video-frame-wrap" style="margin-bottom:12px;"><iframe src="${esc(embedUrl)}" title="${esc(v.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
              : `${thumbHtml(v)}`}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;">
              <span class="badge badge-emerald">FREE PUBLIC CONTENT</span>
              <span class="badge badge-purple">${esc(v.exam)}</span>
              <span class="badge badge-cyan">${esc(v.subject)}</span>
              <span class="badge badge-slate">${esc(v.level || "Beginner")}</span>
              ${Number(v.lessons) > 0 ? `<span class="badge badge-slate">${Number(v.lessons)} lessons</span>` : ""}
              ${Number(v.durationMin) > 0 ? `<span class="badge badge-slate">${Number(v.durationMin)} min</span>` : ""}
            </div>
            <h3 style="font-size:1.15rem;margin:0 0 6px;">${esc(v.title)}</h3>
            <p class="card-subtitle" style="margin-bottom:12px;">${esc(v.portal || "Open Portal")} • ${esc(v.language || "English")}${v.topic ? ` • ${esc(v.topic)}` : ""}</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
              <a class="btn btn-primary btn-sm" href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer">Open on ${esc(v.portal || "Source")} ↗</a>
              <button type="button" class="btn btn-secondary btn-sm" data-cd-status="${esc(v.id)}">${v.status === "Completed" ? "✓ Completed" : "Mark Completed"}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cd-bm="${esc(v.id)}">${v.bookmarked ? "★ Bookmarked" : "☆ Bookmark"}</button>
              ${prevId ? `<button type="button" class="btn btn-ghost btn-sm" data-cd-go="${esc(prevId)}">← Prev</button>` : ""}
              ${nextId ? `<button type="button" class="btn btn-ghost btn-sm" data-cd-go="${esc(nextId)}">Next →</button>` : ""}
            </div>
          </div>
          <div class="stack-md">
            <div>
              <label for="courseDetailNotes" class="field-label">Lesson Notes &amp; Timestamps</label>
              <textarea id="courseDetailNotes" class="textarea" rows="5" placeholder="Write formulas, key points, or timestamp cues...">${esc(v.notes || "")}</textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <button type="button" class="btn btn-primary btn-sm" data-cd-save-note="${esc(v.id)}">Save Note</button>
                <button type="button" class="btn btn-ghost btn-sm" data-cd-to-vault="${esc(v.id)}">→ Digital Notes</button>
                <button type="button" class="btn btn-ghost btn-sm" data-cd-to-srs="${esc(v.id)}">→ SRS Card</button>
              </div>
            </div>
            <div>
              <strong style="font-size:0.86rem;display:block;margin-bottom:8px;">Related Free Courses</strong>
              <div class="course-related-list">
                ${related.length
                  ? related.map((r) => `<button type="button" class="dash-mini-item" style="width:100%;text-align:left;cursor:pointer;" data-cd-go="${esc(r.id)}"><div class="dash-mini-copy"><div class="dash-mini-title">${esc(r.title)}</div><div class="dash-mini-meta">${esc(r.subject)} • ${esc(r.portal || "Open Portal")}</div></div><span class="badge badge-cyan">View</span></button>`).join("")
                  : `<p class="card-subtitle">Add more playlists to see related courses.</p>`}
              </div>
            </div>
          </div>
        </div>`;
      modal.classList.remove("hidden");
    },

    exportJSON() {
      const list = this.getVideos();
      utils.downloadFile(
        `job-prep-courses-${utils.date.formatDateISO(new Date())}.json`,
        JSON.stringify(list, null, 2),
        "application/json"
      );
      JobPrep.components.showToast(`Exported ${list.length} course(s) as JSON.`, "success");
    },

    importJSON(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = utils.stripDangerousKeys(JSON.parse(String(reader.result || "[]")));
          if (!Array.isArray(parsed)) throw new Error("Expected JSON array");
          const current = [...this.getVideos()];
          const seen = new Set(current.map((v) => v.url));
          let added = 0;
          parsed.forEach((raw) => {
            if (!raw || !raw.title) return;
            const url = utils.safeUrl(raw.playlistUrl || raw.url);
            if (!url || seen.has(url)) return;
            current.unshift(normalizeVideo({
              id: raw.id,
              title: raw.title,
              url,
              exam: Array.isArray(raw.exams) ? raw.exams[0] : (raw.exam || "All Exams"),
              subject: raw.subject || "General Knowledge",
              topic: raw.topic || "",
              portal: raw.channel || raw.teacher || raw.portal || detectPortal(url),
              language: raw.language || "English",
              level: raw.level || "Beginner",
              lessons: raw.lessons || 0,
              durationMin: raw.durationMin || 0,
              notes: raw.description || raw.notes || "",
            }));
            seen.add(url);
            added += 1;
          });
          this.saveVideos(current);
          this.render();
          JobPrep.components.showToast(`Imported ${added} verified course(s)!`, "success");
        } catch {
          JobPrep.components.showToast("Invalid course JSON file.", "error");
        }
      };
      reader.readAsText(file);
    },

    init() {
      this.render();

      // Non-blocking seed merge from verified-courses.json when hosted over HTTP
      if (typeof fetch === "function" && window.location.protocol.startsWith("http")) {
        fetch("./assets/data/verified-courses.json")
          .then((r) => (r.ok ? r.json() : null))
          .then((arr) => {
            if (!Array.isArray(arr) || !arr.length) return;
            const existing = this.getVideos();
            if (existing.length > 0) return;
            const seeded = arr.map((raw) =>
              normalizeVideo({
                id: raw.id,
                title: raw.title,
                url: raw.playlistUrl || raw.url,
                exam: Array.isArray(raw.exams) ? raw.exams[0] : "All Exams",
                subject: raw.subject,
                portal: raw.channel || raw.teacher,
                language: raw.language || "English",
                level: raw.level || "Beginner",
                lessons: raw.lessons || 0,
                durationMin: raw.durationMin || 0,
                notes: raw.description || "",
              })
            );
            this.saveVideos(seeded);
            this.render();
          })
          .catch(() => {});
      }

      const modal = document.getElementById("videoPlayerModal");
      if (modal && typeof MutationObserver !== "undefined") {
        const obs = new MutationObserver(() => {
          if (modal.classList.contains("hidden")) stopPlayerFrame();
        });
        obs.observe(modal, { attributes: true, attributeFilter: ["class"] });
      }
      document.getElementById("videoPlayerCloseBtn")?.addEventListener("click", () => this.closePlayer());
      document.getElementById("openVideosFromResourcesBtn")?.addEventListener("click", () => {
        JobPrep.navigation?.switchView("videos");
      });

      const searchEl = document.getElementById("courseVideosSearch");
      searchEl?.addEventListener("input", utils.debounce(() => {
        searchQuery = searchEl.value || "";
        this.render();
      }, 180));

      document.querySelectorAll("[data-vid-exam]").forEach((chip) => {
        chip.addEventListener("click", () => {
          examFilter = chip.dataset.vidExam;
          document.querySelectorAll("[data-vid-exam]").forEach((c) => c.classList.toggle("is-active", c === chip));
          this.render();
        });
      });

      const subjSel = document.getElementById("courseVideosSubjectFilter");
      if (subjSel && subjSel.options.length === 0) {
        subjSel.innerHTML = SUBJECTS_15.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
      }
      subjSel?.addEventListener("change", (e) => {
        subjectFilter = e.target.value || "All Subjects";
        this.render();
      });

      document.getElementById("courseVideosChannelFilter")?.addEventListener("change", (e) => {
        channelFilter = e.target.value || "all";
        this.render();
      });

      document.getElementById("courseVideosLevelFilter")?.addEventListener("change", (e) => {
        levelFilter = e.target.value || "all";
        this.render();
      });

      document.getElementById("courseVideosSortSelect")?.addEventListener("change", (e) => {
        sortMode = e.target.value || "recent";
        this.render();
      });

      document.getElementById("exportVideosJsonBtn")?.addEventListener("click", () => this.exportJSON());
      document.getElementById("importVideosJsonInput")?.addEventListener("change", (e) => {
        this.importJSON(e.target.files && e.target.files[0]);
        e.target.value = "";
      });

      document.getElementById("courseLearningPaths")?.addEventListener("change", (e) => {
        const cb = e.target.closest("[data-lp-key]");
        if (!cb) return;
        const st = storage.getJSON(STORAGE_KEYS.learningPaths, {}) || {};
        if (cb.checked) st[cb.dataset.lpKey] = true;
        else delete st[cb.dataset.lpKey];
        storage.setJSON(STORAGE_KEYS.learningPaths, st);
        this.renderLearningPaths();
      });

      document.getElementById("courseLearningPaths")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-lp-filter]");
        if (!btn) return;
        examFilter = btn.dataset.lpFilter;
        document.querySelectorAll("[data-vid-exam]").forEach((c) => c.classList.toggle("is-active", c.dataset.vidExam === examFilter));
        this.render();
        document.getElementById("courseVideosGrid")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      const detailModal = document.getElementById("courseDetailModal");
      if (detailModal && typeof MutationObserver !== "undefined") {
        const dObs = new MutationObserver(() => {
          if (detailModal.classList.contains("hidden")) {
            detailModal.querySelectorAll("iframe").forEach((fr) => fr.setAttribute("src", "about:blank"));
          }
        });
        dObs.observe(detailModal, { attributes: true, attributeFilter: ["class"] });
      }
      document.getElementById("courseDetailCloseBtn")?.addEventListener("click", () => {
        const dm = document.getElementById("courseDetailModal");
        dm?.querySelectorAll("iframe").forEach((fr) => fr.setAttribute("src", "about:blank"));
        dm?.classList.add("hidden");
      });

      document.getElementById("courseDetailBody")?.addEventListener("click", (e) => {
        const go = e.target.closest("[data-cd-go]");
        if (go) { this.openDetail(go.dataset.cdGo); return; }
        const stBtn = e.target.closest("[data-cd-status]");
        if (stBtn) {
          const list = [...this.getVideos()];
          const v = list.find((x) => x.id === stBtn.dataset.cdStatus);
          if (!v) return;
          v.status = v.status === "Completed" ? "Watching" : "Completed";
          this.saveVideos(list);
          this.render();
          this.openDetail(v.id);
          JobPrep.integrations.googleSheets.post({ type: "video", video: v }).catch(() => {});
          return;
        }
        const bmBtn = e.target.closest("[data-cd-bm]");
        if (bmBtn) {
          const list = [...this.getVideos()];
          const v = list.find((x) => x.id === bmBtn.dataset.cdBm);
          if (!v) return;
          v.bookmarked = !v.bookmarked;
          this.saveVideos(list);
          this.render();
          this.openDetail(v.id);
          return;
        }
        const saveNoteBtn = e.target.closest("[data-cd-save-note]");
        if (saveNoteBtn) {
          const list = [...this.getVideos()];
          const v = list.find((x) => x.id === saveNoteBtn.dataset.cdSaveNote);
          if (!v) return;
          v.notes = (document.getElementById("courseDetailNotes")?.value || "").trim();
          this.saveVideos(list);
          this.render();
          JobPrep.components.showToast("Course notes saved!", "success");
          JobPrep.integrations.googleSheets.post({ type: "video", video: v }).catch(() => {});
          return;
        }
        const vaultBtn = e.target.closest("[data-cd-to-vault]");
        if (vaultBtn) {
          const v = this.getVideos().find((x) => x.id === vaultBtn.dataset.cdToVault);
          if (v) this.saveToNotes(v);
          return;
        }
        const srsBtn = e.target.closest("[data-cd-to-srs]");
        if (srsBtn) {
          const v = this.getVideos().find((x) => x.id === srsBtn.dataset.cdToSrs);
          if (v) this.addToSrs(v);
        }
      });

      document.getElementById("courseVideosStatusFilter")?.addEventListener("change", (e) => {
        statusFilter = e.target.value || "all";
        this.render();
      });

      document.getElementById("courseVideosBookmarkToggle")?.addEventListener("click", (e) => {
        bookmarkedOnly = !bookmarkedOnly;
        e.currentTarget.classList.toggle("is-active", bookmarkedOnly);
        e.currentTarget.setAttribute("aria-pressed", String(bookmarkedOnly));
        this.render();
      });

      document.getElementById("vidCancelEditBtn")?.addEventListener("click", () => this.resetForm());

      document.getElementById("addCourseVideoForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const urlRaw = document.getElementById("vidUrl").value.trim();
        const safeHref = utils.safeUrl(urlRaw);
        const title = document.getElementById("vidTitle").value.trim();
        if (!title || !safeHref) {
          JobPrep.components.showToast("Enter a valid http/https video URL and title.", "warn");
          return;
        }
        const list = [...this.getVideos()];
        const existing = editingId ? list.find((v) => v.id === editingId) : null;
        const video = normalizeVideo({
          id: existing ? existing.id : utils.uid("vid"),
          title,
          url: safeHref,
          exam: document.getElementById("vidExam").value,
          subject: document.getElementById("vidSubject").value.trim() || "General",
          topic: document.getElementById("vidTopic").value.trim(),
          portal: document.getElementById("vidPortal").value.trim() || detectPortal(safeHref),
          language: document.getElementById("vidLang").value,
          level: document.getElementById("vidLevel")?.value || "Beginner",
          lessons: document.getElementById("vidLessons")?.value || 0,
          durationMin: document.getElementById("vidDuration").value,
          embedId: extractEmbedId(safeHref),
          status: existing ? existing.status : "Not Started",
          bookmarked: existing ? existing.bookmarked : false,
          notes: document.getElementById("vidNotes").value.trim(),
        });

        if (existing) {
          const idx = list.findIndex((v) => v.id === existing.id);
          if (idx !== -1) list[idx] = video;
        } else {
          list.unshift(video);
        }
        this.saveVideos(list);
        this.resetForm();
        this.render();
        JobPrep.components.showToast(existing ? "Video updated!" : "Video added to library!", "success");
        JobPrep.integrations.googleSheets.post({ type: "video", video }).catch(() => {});
      });

      document.getElementById("pullVideosBtn")?.addEventListener("click", async () => {
        try {
          const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "videos" });
          if (res && res.status === "ok" && Array.isArray(res.videos)) {
            if (res.videos.length > 0) {
              const merged = [...this.getVideos()];
              const byId = new Set(merged.map((v) => v.id));
              res.videos.forEach((rv) => {
                const norm = normalizeVideo(rv);
                if (!norm.title || !norm.url) return;
                if (byId.has(norm.id)) {
                  const idx = merged.findIndex((v) => v.id === norm.id);
                  if (idx !== -1) merged[idx] = norm;
                } else {
                  merged.push(norm);
                  byId.add(norm.id);
                }
              });
              this.saveVideos(merged);
            }
            this.render();
            JobPrep.components.showToast(`Pulled ${res.videos.length} video(s) from CourseVideos sheet!`, "success");
          } else {
            JobPrep.components.showToast("Deploy updated Code.gs v8 to enable ?action=videos.", "warn");
          }
        } catch {
          JobPrep.components.showToast("Could not pull course videos right now.", "warn");
        }
      });

      document.getElementById("pushVideosBtn")?.addEventListener("click", async () => {
        const videos = this.getVideos();
        if (!videos.length) {
          JobPrep.components.showToast("No videos to push.", "info");
          return;
        }
        try {
          const res = await JobPrep.integrations.googleSheets.post({ type: "video_batch", videos });
          if (res && res.status === "ok") {
            JobPrep.components.showToast(`Synced ${videos.length} video(s) to CourseVideos sheet!`, "success");
          } else {
            JobPrep.components.showToast("Deploy updated Code.gs v8 to enable CourseVideos sync.", "warn");
          }
        } catch {
          JobPrep.components.showToast("Video sync failed — check Sheets connection.", "warn");
        }
      });

      document.getElementById("exportVideosCsvBtn")?.addEventListener("click", () => this.exportCSV());

      document.getElementById("courseVideosGrid")?.addEventListener("click", async (e) => {
        const list = [...this.getVideos()];
        const detailBtn = e.target.closest("[data-vid-detail]");
        if (detailBtn) {
          this.markOpened(detailBtn.dataset.vidDetail);
          this.openDetail(detailBtn.dataset.vidDetail);
          this.render();
          return;
        }
        const playBtn = e.target.closest("[data-vid-play]");
        if (playBtn) {
          const v = list.find((item) => item.id === playBtn.dataset.vidPlay);
          if (v) {
            this.markOpened(v.id);
            this.openPlayer(v);
            this.render();
          }
          return;
        }
        const openLink = e.target.closest("[data-vid-open]");
        if (openLink) {
          this.markOpened(openLink.dataset.vidOpen);
          return;
        }
        const bmBtn = e.target.closest("[data-vid-bm]");
        if (bmBtn) {
          const v = list.find((item) => item.id === bmBtn.dataset.vidBm);
          if (!v) return;
          v.bookmarked = !v.bookmarked;
          this.saveVideos(list);
          this.render();
          JobPrep.integrations.googleSheets.post({ type: "video", video: v }).catch(() => {});
          return;
        }
        const statusBtn = e.target.closest("[data-vid-status]");
        if (statusBtn) {
          const v = list.find((item) => item.id === statusBtn.dataset.vidStatus);
          if (!v) return;
          const prev = v.status;
          v.status = STATUS_ORDER[(STATUS_ORDER.indexOf(v.status) + 1) % STATUS_ORDER.length];
          this.saveVideos(list);
          if (prev !== "Completed" && v.status === "Completed" && Number(v.durationMin) > 0) {
            this.logStudyMinutes(v);
          }
          this.render();
          JobPrep.integrations.googleSheets.post({ type: "video", video: v }).catch(() => {});
          return;
        }
        const editBtn = e.target.closest("[data-vid-edit]");
        if (editBtn) {
          const v = list.find((item) => item.id === editBtn.dataset.vidEdit);
          if (v) this.loadIntoForm(v);
          return;
        }
        const noteBtn = e.target.closest("[data-vid-note]");
        if (noteBtn) {
          const v = list.find((item) => item.id === noteBtn.dataset.vidNote);
          if (v) this.saveToNotes(v);
          return;
        }
        const srsBtn = e.target.closest("[data-vid-srs]");
        if (srsBtn) {
          const v = list.find((item) => item.id === srsBtn.dataset.vidSrs);
          if (v) this.addToSrs(v);
          return;
        }
        const delBtn = e.target.closest("[data-vid-del]");
        if (delBtn) {
          const id = delBtn.dataset.vidDel;
          const v = list.find((item) => item.id === id);
          const ok = await JobPrep.components.confirmModal({
            title: "Remove Course Video?",
            message: `Remove "${v ? v.title : "this video"}" from your library?`,
            confirmLabel: "Remove",
          });
          if (!ok) return;
          this.saveVideos(list.filter((item) => item.id !== id));
          this.render();
          JobPrep.integrations.googleSheets.post({ type: "video_delete", id }).catch(() => {});
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.courseVideos = courseVideos;
})();
