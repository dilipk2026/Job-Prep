/**
 * js/modules/helpdesk.js — Searchable FAQ Knowledge Base & Local Support Ticket Draft Queue
 * (integrated inside `#section-settings` and shared with `admin.html` CMS).
 *
 * Strictly ZERO fake live-chat agents, ZERO fabricated ticket resolutions,
 * and ZERO internal admin notes exposed to students.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const TICKETS_KEY = "examTracker_supportTickets_v28";

  const FAQS = [
    { cat: "Getting Started", q: "Do I need to create an account to use Free Courses or PYQs?", a: "No. Free Courses, PYQ Bank, Study Planner, Mock Tests, Official Portals, Scholarships & Offline tools all work without login." },
    { cat: "Data & Backup", q: "Where is my study progress stored?", a: "In your browser's LocalStorage (and IndexedDB for PDFs). Export JSON backups regularly from Settings, or configure optional Google Sheets sync." },
    { cat: "Offline & PWA", q: "How do I install Job-Prep on Android or iPhone?", a: "Android Chrome: Menu -> Install app / Add to Home screen. iOS Safari: Share -> Add to Home Screen. Note: live YouTube embeds, RSS & browser voice recognition need internet." },
    { cat: "Mock Tests", q: "Are Mock Test scores official exam cutoffs?", a: "No. Mock scores and Readiness indices are indicative practice tracking metrics only — always check official commission notices." },
    { cat: "Language", q: "How do I switch between English, Hindi & Hinglish?", a: "Use the EN / हिंदी / Hinglish selector in the top bar. Switching never resets or duplicates your progress." },
    { cat: "Privacy", q: "Is my Date of Birth saved in the Age Eligibility Checker?", a: "No. The Age Eligibility Checker runs strictly in memory and never saves your Date of Birth to LocalStorage or any server." },
    { cat: "Voice Tutor", q: "Why isn't the microphone button working in my browser?", a: "Web Speech Recognition requires explicit permission and is best supported in Chrome/Edge with internet. Text mode always works 100% offline." },
    { cat: "Support", q: "Is live chat available right now?", a: "No live support agents are connected on static hosting. Submit a ticket draft below or report bugs via the GitHub repository Issues page." },
  ];

  const TICKET_CATS = ["Technical / Bug", "Mock Tests", "Practice Questions", "Study Materials / PDF", "Video Courses", "Scholarship Info", "Job Notifications", "Feature Request", "Other"];

  let faqQuery = "";

  function loadTickets() {
    const raw = storage.getJSON(TICKETS_KEY, []);
    return Array.isArray(raw) ? raw : [];
  }

  function renderFaqs() {
    const box = document.getElementById("hdFaqList");
    if (!box) return;
    const q = faqQuery.trim().toLowerCase();
    const shown = FAQS.filter((f) => !q || `${f.cat} ${f.q} ${f.a}`.toLowerCase().includes(q));
    box.innerHTML = shown.length
      ? shown.map((f) => `
          <details class="glass-sub" style="padding:10px 12px;margin-bottom:6px;">
            <summary style="cursor:pointer;font-weight:600;font-size:0.86rem;">${esc(f.q)} <span class="badge badge-slate" style="margin-left:6px;">${esc(f.cat)}</span></summary>
            <p class="field-hint" style="margin-top:6px;">${esc(f.a)}</p>
          </details>`).join("")
      : `<div class="empty-state">No FAQ articles match "${esc(q)}". Submit a ticket draft below.</div>`;
  }

  function renderTickets() {
    const box = document.getElementById("hdTicketsList");
    if (!box) return;
    const list = loadTickets();
    if (!list.length) {
      box.innerHTML = `<div class="empty-state">No support tickets logged yet. Remote multi-agent support requires deploying <code>supabase/helpdesk_schema.sql</code>.</div>`;
      return;
    }
    // Never render internal admin notes in student-facing view
    box.innerHTML = list.map((t) => `
      <div class="dash-mini-item" style="flex-wrap:wrap;gap:8px;">
        <div class="dash-mini-copy">
          <div class="dash-mini-title"><code>${esc(t.ticketNo)}</code> — ${esc(t.subject)}</div>
          <div class="dash-mini-meta">${esc(t.category)} • Priority: ${esc(t.priority)} • ${esc(t.createdAt)}</div>
          ${t.reply ? `<div class="field-hint" style="margin-top:4px;"><strong>Support Reply:</strong> ${esc(t.reply)}</div>` : ""}
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="badge ${t.status === "Resolved" || t.status === "Closed" ? "badge-emerald" : "badge-amber"}">${esc(t.status || "Open")}</span>
          <button type="button" class="icon-btn danger" data-hd-del="${esc(t.id)}" title="Delete ticket">✕</button>
        </div>
      </div>`).join("");
  }

  const helpdesk = {
    render() {
      renderFaqs();
      renderTickets();
    },

    init() {
      if (!document.getElementById("helpdeskCard")) return;
      const catSel = document.getElementById("hdCategory");
      if (catSel) catSel.innerHTML = TICKET_CATS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      this.render();

      document.getElementById("hdFaqSearch")?.addEventListener("input", (e) => {
        faqQuery = e.target.value || "";
        renderFaqs();
      });

      document.getElementById("hdTicketForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const subject = document.getElementById("hdSubject").value.trim();
        const desc = document.getElementById("hdDesc").value.trim();
        if (!subject || !desc) return;
        const list = loadTickets();
        const rec = {
          id: utils.uid("tkt"),
          ticketNo: `JP-${String(Date.now()).slice(-6)}`,
          subject,
          category: document.getElementById("hdCategory").value,
          priority: document.getElementById("hdPriority").value,
          description: desc,
          status: "Open",
          reply: "",
          createdAt: new Date().toLocaleString("en-IN"),
        };
        list.unshift(rec);
        storage.setJSON(TICKETS_KEY, list);
        e.target.reset();
        renderTickets();
        JobPrep.components?.showToast?.(`Ticket ${rec.ticketNo} saved locally (visible in Owner CMS).`, "success");
      });

      document.getElementById("hdTicketsList")?.addEventListener("click", (e) => {
        const del = e.target.closest("[data-hd-del]");
        if (!del) return;
        storage.setJSON(TICKETS_KEY, loadTickets().filter((x) => x.id !== del.dataset.hdDel));
        renderTickets();
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.helpdesk = helpdesk;
})();
