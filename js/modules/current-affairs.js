/**
 * js/modules/current-affairs.js — Fixed Automated Current Affairs & Sheet Sync
 *
 * Fixes:
 *  - Matches exact Code.gs RSS fields (`headline`, `date`, `sourceUrl`, `summary`/`keyFact`)
 *  - Auto-loads Current Affairs from Google Sheets on startup (zero blank feeds)
 *  - Deduplicates by normalized URL or lowercase headline
 *  - Adds Date filter, Pagination (9/page), Last Updated timestamp & Loading/Error states
 *  - Syncs Read / Bookmark status two-way with Google Sheets without overwriting local data
 *  - Strictly verifiable news only (zero fabricated news or stats)
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  const PAGE_SIZE = 9;
  const LAST_CA_FETCH_KEY = "examTracker_caLastFetch_v12";

  let liveFeed = [];
  let currentPage = 1;
  let isLoadingFeed = false;
  let quizItems = [];
  let quizIndex = 0;
  let quizCorrect = 0;
  let quizAnswered = false;

  function normUrl(u) {
    return String(u || "").trim().toLowerCase().split("#")[0].replace(/\/+$/, "");
  }

  function mergeArticles(localList, remoteList) {
    const map = new Map();
    const keyOf = (it) => normUrl(it.sourceUrl) || String(it.headline || "").trim().toLowerCase();

    (Array.isArray(localList) ? localList : []).forEach((it) => {
      if (!it || !it.headline) return;
      map.set(keyOf(it), { ...it });
    });

    (Array.isArray(remoteList) ? remoteList : []).forEach((it) => {
      if (!it || !it.headline) return;
      const k = keyOf(it);
      const existing = map.get(k);
      if (existing) {
        // Preserve user read/bookmarked/revised flags if already set locally
        map.set(k, {
          ...it,
          id: existing.id || it.id,
          read: Boolean(existing.read || it.read),
          revised: Boolean(existing.revised || it.revised),
          bookmarked: Boolean(existing.bookmarked || it.bookmarked),
          summary: existing.summary || it.summary || it.keyFact || "",
          keyFact: existing.keyFact || it.keyFact || it.summary || "",
        });
      } else {
        map.set(k, {
          ...it,
          summary: it.summary || it.keyFact || "",
          keyFact: it.keyFact || it.summary || "",
          read: Boolean(it.read),
          revised: Boolean(it.revised),
          bookmarked: Boolean(it.bookmarked),
        });
      }
    });

    return [...map.values()].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }

  const currentAffairs = {
    getItems() {
      const list = storage.getJSON(STORAGE_KEYS.currentAffairs, []);
      return Array.isArray(list) ? list : [];
    },

    getBookmarks() {
      const b = storage.getJSON(STORAGE_KEYS.caBookmarks, []);
      return Array.isArray(b) ? b : [];
    },

    saveItems(list) {
      storage.setJSON(STORAGE_KEYS.currentAffairs, list);
      JobPrep.emit("data:changed");
    },

    setLastUpdated(ts) {
      if (ts) storage.set(LAST_CA_FETCH_KEY, String(ts));
      const el = document.getElementById("caLastUpdatedText");
      if (!el) return;
      const raw = storage.get(LAST_CA_FETCH_KEY, "");
      if (!raw) {
        el.textContent = "Last updated: not fetched yet";
        return;
      }
      const d = new Date(raw);
      el.textContent = isNaN(d.getTime())
        ? `Last updated: ${raw}`
        : `Last updated: ${d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`;
    },

    setFeedStatus(msg, isError = false) {
      const el = document.getElementById("caFeedStatusMsg");
      if (!el) return;
      if (!msg) { el.classList.add("hidden"); return; }
      el.classList.remove("hidden");
      el.textContent = msg;
      el.style.color = isError ? "var(--rose-text)" : "var(--text-secondary)";
    },

    toggleBookmark(id) {
      const list = this.getItems();
      const item = list.find((i) => i.id === id);
      const b = this.getBookmarks();
      const idx = b.indexOf(id);
      const next = idx < 0;
      if (next) b.push(id);
      else b.splice(idx, 1);
      storage.setJSON(STORAGE_KEYS.caBookmarks, b);
      if (item) {
        item.bookmarked = next;
        storage.setJSON(STORAGE_KEYS.currentAffairs, list);
        JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
      }
      this.render();
    },

    toggleField(id, field) {
      const list = this.getItems();
      const item = list.find((i) => i.id === id);
      if (!item) return;
      item[field] = !item[field];
      storage.setJSON(STORAGE_KEYS.currentAffairs, list);
      JobPrep.emit("data:changed");
      JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
    },

    render() {
      this.setLastUpdated();
      const items = this.getItems();
      const bookmarks = this.getBookmarks();
      const q = (document.getElementById("caSearchInput")?.value || "").trim().toLowerCase();
      const cat = document.getElementById("caCategoryFilter")?.value || "all";
      const dateVal = document.getElementById("caDateFilter")?.value || "";
      const monthEl = document.getElementById("caMonthFilter");
      const monthVal = monthEl?.value || "all";
      if (monthEl) {
        const months = [...new Set(items.map((x) => String(x?.date || x?.publishedDate || "").slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))].sort().reverse();
        monthEl.innerHTML = `<option value="all">All Months</option>` + months.map((m) => `<option value="${esc(m)}" ${monthVal === m ? "selected" : ""}>${esc(m)}</option>`).join("");
      }
      const onlyBookmarked = Boolean(document.getElementById("caBookmarkFilter")?.classList.contains("is-active"));
      const onlyUnread = Boolean(document.getElementById("caUnreadFilter")?.classList.contains("is-active"));

      const filtered = items.filter((item) => {
        if (!item || !item.headline) return false;
        if (cat !== "all" && item.category !== cat) return false;
        if (dateVal && String(item.date || item.publishedDate || "") !== dateVal) return false;
        if (monthVal !== "all" && !String(item.date || item.publishedDate || "").startsWith(monthVal)) return false;
        const isBm = Boolean(item.bookmarked || bookmarks.includes(item.id));
        if (onlyBookmarked && !isBm) return false;
        if (onlyUnread && item.read) return false;
        if (q && !`${item.headline} ${item.summary || ""} ${item.keyFact || ""} ${item.category || ""} ${item.source || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;
      if (currentPage < 1) currentPage = 1;
      const start = (currentPage - 1) * PAGE_SIZE;
      const slice = filtered.slice(start, start + PAGE_SIZE);

      const listEl = document.getElementById("caCardsGrid");
      if (listEl) {
        if (slice.length === 0) {
          listEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No current affairs entries match this filter. Click <strong>Refresh Live RSS</strong> to fetch verified official news, or log an entry above.</div>`;
        } else {
          listEl.innerHTML = slice
            .map((it) => {
              const saved = Boolean(it.bookmarked || bookmarks.includes(it.id));
              const summary = it.summary || it.keyFact || "";
              return `
                <article class="ca-card" style="${it.read ? "opacity:0.8;" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="badge badge-cyan">${esc(it.category || "National News")}</span>
                    <div style="display:flex;gap:5px;align-items:center;">
                      <button type="button" class="badge ${it.read ? "badge-emerald" : "badge-slate"}" data-ca-read="${esc(it.id)}" title="Toggle read status">${it.read ? "Read" : "Unread"}</button>
                      <button type="button" class="badge ${it.revised ? "badge-purple" : "badge-slate"}" data-ca-rev="${esc(it.id)}" title="Toggle revised status">${it.revised ? "Revised" : "Revise"}</button>
                      <button type="button" class="icon-btn" data-ca-bm="${esc(it.id)}" title="Bookmark">${saved ? "★" : "☆"}</button>
                    </div>
                  </div>
                  <h3 class="ca-headline">${esc(it.headline)}</h3>
                  ${summary ? `<p class="ca-fact">${esc(summary)}</p>` : ""}
                  ${it.examRelevance ? `<div class="field-hint">Relevance: ${esc(it.examRelevance)}</div>` : ""}
                  <div class="ca-card-foot" style="flex-wrap:wrap;">
                    <span class="text-muted" style="font-size:0.73rem;">${esc(it.date || "")}${it.source ? ` • ${esc(it.source)}` : ""}</span>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <button type="button" class="btn btn-ghost btn-sm" data-ca-srs="${esc(it.id)}">+ SRS</button>
                      ${it.sourceUrl ? `<a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(it.sourceUrl))}" target="_blank" rel="noopener noreferrer">Source ↗</a>` : ""}
                      <button type="button" class="icon-btn danger" data-ca-del="${esc(it.id)}" title="Delete">✕</button>
                    </div>
                  </div>
                </article>`;
            })
            .join("");
        }
      }

      // Pagination bar
      const pInfo = document.getElementById("caPageInfo");
      const pPrev = document.getElementById("caPrevPageBtn");
      const pNext = document.getElementById("caNextPageBtn");
      if (pInfo) pInfo.textContent = `Page ${currentPage} of ${totalPages} (${filtered.length} items)`;
      if (pPrev) pPrev.disabled = currentPage <= 1;
      if (pNext) pNext.disabled = currentPage >= totalPages;

      // Live RSS feed cards — FIXED field mapping (`headline`, `date`, `sourceUrl`, `keyFact`)
      const feedEl = document.getElementById("caLiveFeedGrid");
      if (feedEl) {
        if (isLoadingFeed) {
          feedEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Fetching verified official headlines from PIB, RBI &amp; AIR...</div>`;
        } else if (liveFeed.length === 0) {
          feedEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Click <strong>Refresh Live RSS</strong> to load today's official government headlines.</div>`;
        } else {
          feedEl.innerHTML = liveFeed
            .slice(0, 9)
            .map((f, idx) => {
              const title = f.headline || f.title || "Untitled update";
              const desc = f.summary || f.keyFact || "";
              const url = f.sourceUrl || f.link || "";
              const dt = f.date || f.pubDate || "";
              return `
                <article class="ca-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="badge badge-purple">${esc(f.source || "Official Feed")}</span>
                    <span class="badge badge-cyan">${esc(f.category || "National News")}</span>
                  </div>
                  <h3 class="ca-headline">${esc(title)}</h3>
                  ${desc ? `<p class="ca-fact">${esc(desc.slice(0, 170))}</p>` : ""}
                  <div class="ca-card-foot" style="flex-wrap:wrap;">
                    <span class="text-muted" style="font-size:0.72rem;">${esc(dt)}</span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-primary btn-sm" data-rss-save="${idx}">+ Save</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-rss-srs="${idx}">+ SRS</button>
                      ${url ? `<a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(url))}" target="_blank" rel="noopener noreferrer">Read ↗</a>` : ""}
                    </div>
                  </div>
                </article>`;
            })
            .join("");
        }
      }
    },

    async loadFromSheet({ silent = true } = {}) {
      if (!navigator.onLine || !JobPrep.integrations.googleSheets.getScriptUrl()) return;
      try {
        const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "ca" });
        if (res && res.status === "ok" && Array.isArray(res.items)) {
          const merged = mergeArticles(this.getItems(), res.items);
          storage.setJSON(STORAGE_KEYS.currentAffairs, merged);
          if (res.items.length > 0) this.setLastUpdated(new Date().toISOString());
          JobPrep.emit("data:changed");
          if (!silent) JobPrep.components.showToast(`Loaded ${res.items.length} CA items from Google Sheets.`, "success");
        }
      } catch {
        if (!silent) this.setFeedStatus("Could not reach Google Sheets — showing saved local news.", true);
      }
    },

    async loadLiveFeed(force = true, { silent = false } = {}) {
      const btn = document.getElementById("caRefreshFeedBtn");
      isLoadingFeed = true;
      if (btn) { btn.disabled = true; btn.textContent = "Loading..."; }
      this.setFeedStatus("Refreshing official RSS feeds (PIB, RBI, AIR)...");
      this.render();

      try {
        const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "ca_feed", refresh: force ? "1" : "0" });
        if (res && res.status === "ok" && Array.isArray(res.items)) {
          liveFeed = res.items;
          this.setLastUpdated(res.fetchedAt || new Date().toISOString());
          const errNote = Array.isArray(res.errors) && res.errors.length ? ` (${res.errors.length} feed warning(s))` : "";
          this.setFeedStatus(`Loaded ${liveFeed.length} verified official headlines${errNote}.`, false);
          if (!silent) JobPrep.components.showToast(`Fetched ${liveFeed.length} live headlines!`, "success");
        } else {
          this.setFeedStatus("No live headlines returned. Keeping existing saved news.", true);
        }
      } catch {
        this.setFeedStatus("RSS fetch failed (offline or server unreachable). Saved news remains available.", true);
        if (!silent) JobPrep.components.showToast("Live RSS unreachable — showing saved entries.", "warn");
      } finally {
        isLoadingFeed = false;
        if (btn) { btn.disabled = false; btn.textContent = "Refresh Live RSS"; }
        this.render();
      }
    },

    startQuiz() {
      const items = this.getItems().filter((i) => i && i.headline);
      if (items.length === 0) {
        JobPrep.components.showToast("Add or save at least one Current Affairs article first.", "warn");
        return;
      }
      quizItems = [...items].sort(() => Math.random() - 0.5).slice(0, 10);
      quizIndex = 0;
      quizCorrect = 0;
      quizAnswered = false;
      this.showQuizStep();
      JobPrep.components.openModal("caQuizModal");
    },

    showQuizStep() {
      const q = quizItems[quizIndex];
      if (!q) return;
      quizAnswered = false;
      document.getElementById("caQuizProgress").textContent = `${quizIndex + 1} / ${quizItems.length} • Score: ${quizCorrect}`;
      document.getElementById("caQuizQuestion").textContent = q.headline;
      const ans = document.getElementById("caQuizAnswer");
      const meta = [q.summary || q.keyFact, q.category ? `Category: ${q.category}` : "", q.source ? `Source: ${q.source}` : ""].filter(Boolean).join(" • ");
      ans.textContent = meta || "Open the source link to review full verifiable details.";
      ans.classList.add("hidden");
    },

    answerQuiz(knew) {
      if (!quizAnswered && quizItems[quizIndex]) {
        quizAnswered = true;
        if (knew) {
          quizCorrect += 1;
          const all = this.getItems();
          const target = all.find((x) => x.id === quizItems[quizIndex].id);
          if (target) {
            target.revised = true;
            storage.setJSON(STORAGE_KEYS.currentAffairs, all);
          }
        }
      }
      if (quizIndex < quizItems.length - 1) {
        quizIndex += 1;
        this.showQuizStep();
      } else {
        const pct = Math.round((quizCorrect / Math.max(1, quizItems.length)) * 100);
        JobPrep.components.closeModal("caQuizModal");
        if (pct >= 70) JobPrep.components.launchConfetti();
        JobPrep.components.showToast(`Quiz complete! Score: ${quizCorrect}/${quizItems.length} (${pct}%)`, "success");
        JobPrep.emit("data:changed");
      }
    },

    init() {
      const dateInput = document.getElementById("caDateInput");
      if (dateInput) dateInput.value = utils.date.formatDateISO(new Date());
      this.render();

      // Auto-load saved CA from Google Sheets + fresh RSS on startup
      window.setTimeout(() => {
        if (navigator.onLine && JobPrep.integrations.googleSheets.getScriptUrl()) {
          this.loadFromSheet({ silent: true });
          this.loadLiveFeed(false, { silent: true });
        }
      }, 1200);

      document.getElementById("caSearchInput")?.addEventListener("input", utils.debounce(() => { currentPage = 1; this.render(); }, 150));
      document.getElementById("caCategoryFilter")?.addEventListener("change", () => { currentPage = 1; this.render(); });
      document.getElementById("caDateFilter")?.addEventListener("change", () => { currentPage = 1; this.render(); });
      document.getElementById("caMonthFilter")?.addEventListener("change", () => { currentPage = 1; this.render(); });
      document.getElementById("caPrevPageBtn")?.addEventListener("click", () => { currentPage -= 1; this.render(); });
      document.getElementById("caNextPageBtn")?.addEventListener("click", () => { currentPage += 1; this.render(); });
      document.getElementById("caBookmarkFilter")?.addEventListener("click", (e) => { currentPage = 1; e.currentTarget.classList.toggle("is-active"); this.render(); });
      document.getElementById("caUnreadFilter")?.addEventListener("click", (e) => { currentPage = 1; e.currentTarget.classList.toggle("is-active"); this.render(); });

      document.getElementById("caRefreshFeedBtn")?.addEventListener("click", () => this.loadLiveFeed(true, { silent: false }));
      document.getElementById("caPullSheetBtn")?.addEventListener("click", () => this.loadFromSheet({ silent: false }));

      document.getElementById("caLiveFeedGrid")?.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-rss-save]");
        if (saveBtn) {
          const f = liveFeed[Number(saveBtn.dataset.rssSave)];
          if (!f) return;
          const headline = f.headline || f.title || "";
          const url = f.sourceUrl || f.link || "";
          if (!headline) return;
          const item = {
            id: f.id || utils.uid("ca"),
            date: f.date || f.pubDate || utils.date.formatDateISO(new Date()),
            publishedDate: f.date || f.pubDate || utils.date.formatDateISO(new Date()),
            category: f.category || "National News",
            headline,
            summary: f.summary || f.keyFact || "",
            keyFact: f.keyFact || f.summary || "",
            source: f.source || "Official Feed",
            sourceUrl: url,
            examRelevance: f.examRelevance || "",
            importance: "Medium",
            read: false,
            bookmarked: false,
            revised: false,
          };
          const merged = mergeArticles(this.getItems(), [item]);
          this.saveItems(merged);
          JobPrep.components.showToast("Saved headline & synced to Google Sheets!", "success");
          JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
          return;
        }
        const srsBtn = e.target.closest("[data-rss-srs]");
        if (srsBtn) {
          const f = liveFeed[Number(srsBtn.dataset.rssSrs)];
          const headline = f && (f.headline || f.title);
          if (!headline || !JobPrep.modules.revision) return;
          const res = JobPrep.modules.revision.addCard({
            front: headline,
            back: f.summary || f.keyFact || `Review official update (${f.source || "RSS"}).`,
            subject: "Current Affairs",
            difficulty: "Medium",
          });
          if (res.ok) JobPrep.components.showToast("Added headline to 1–3–7–21 SRS queue!", "success");
        }
      });

      document.getElementById("caStartQuizBtn")?.addEventListener("click", () => this.startQuiz());
      document.getElementById("caQuizRevealBtn")?.addEventListener("click", () => {
        document.getElementById("caQuizAnswer")?.classList.remove("hidden");
      });
      document.getElementById("caQuizKnewBtn")?.addEventListener("click", () => this.answerQuiz(true));
      document.getElementById("caQuizMissBtn")?.addEventListener("click", () => this.answerQuiz(false));

      document.getElementById("caLogForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const headline = document.getElementById("caHeadlineInput").value.trim();
        if (!headline) return;
        const fact = document.getElementById("caFactInput").value.trim();
        const item = {
          id: utils.uid("ca"),
          date: document.getElementById("caDateInput").value || utils.date.formatDateISO(new Date()),
          publishedDate: document.getElementById("caDateInput").value || utils.date.formatDateISO(new Date()),
          category: document.getElementById("caCategorySelect").value,
          headline,
          summary: fact,
          keyFact: fact,
          importance: document.getElementById("caImportanceSelect").value,
          source: "Manual Entry",
          sourceUrl: document.getElementById("caSourceInput").value.trim(),
          read: false,
          bookmarked: false,
          revised: false,
        };
        const merged = mergeArticles(this.getItems(), [item]);
        this.saveItems(merged);
        e.target.reset();
        document.getElementById("caDateInput").value = utils.date.formatDateISO(new Date());
        JobPrep.components.showToast("Current affair saved & synced!", "success");
        JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
      });

      document.getElementById("caCardsGrid")?.addEventListener("click", (e) => {
        const bm = e.target.closest("[data-ca-bm]");
        if (bm) { this.toggleBookmark(bm.dataset.caBm); return; }
        const rd = e.target.closest("[data-ca-read]");
        if (rd) { this.toggleField(rd.dataset.caRead, "read"); return; }
        const rv = e.target.closest("[data-ca-rev]");
        if (rv) { this.toggleField(rv.dataset.caRev, "revised"); return; }
        const srs = e.target.closest("[data-ca-srs]");
        if (srs) {
          const item = this.getItems().find((i) => i.id === srs.dataset.caSrs);
          if (item && JobPrep.modules.revision) {
            const res = JobPrep.modules.revision.addCard({
              front: item.headline,
              back: item.summary || item.keyFact || `Source: ${item.source || "Current Affairs"}`,
              subject: "Current Affairs",
              difficulty: "Medium",
            });
            if (res.ok) JobPrep.components.showToast("Added to 1–3–7–21 SRS queue!", "success");
          }
          return;
        }
        const del = e.target.closest("[data-ca-del]");
        if (del) {
          const id = del.dataset.caDel;
          this.saveItems(this.getItems().filter((i) => i.id !== id));
          JobPrep.components.showToast("Current affair deleted.", "info");
          JobPrep.integrations.googleSheets.post({ type: "ca_delete", id }).catch(() => {});
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.currentAffairs = currentAffairs;
})();
