/**
 * js/modules/current-affairs.js — Verified RSS Feed, Read/Revised Status & Quiz Score
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS, utils } = JobPrep;
  const esc = utils.escapeHtml;

  let liveFeed = [];
  let quizItems = [];
  let quizIndex = 0;
  let quizCorrect = 0;
  let quizAnswered = false;

  const currentAffairs = {
    getItems() {
      const list = storage.getJSON(STORAGE_KEYS.currentAffairs, []);
      return Array.isArray(list) ? list : [];
    },

    getBookmarks() {
      const b = storage.getJSON(STORAGE_KEYS.caBookmarks, []);
      return Array.isArray(b) ? b : [];
    },

    toggleBookmark(id) {
      const b = this.getBookmarks();
      const idx = b.indexOf(id);
      if (idx >= 0) b.splice(idx, 1);
      else b.push(id);
      storage.setJSON(STORAGE_KEYS.caBookmarks, b);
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
      const items = this.getItems();
      const bookmarks = this.getBookmarks();
      const q = (document.getElementById("caSearchInput")?.value || "").trim().toLowerCase();
      const cat = document.getElementById("caCategoryFilter")?.value || "all";
      const onlyBookmarked = Boolean(document.getElementById("caBookmarkFilter")?.classList.contains("is-active"));
      const onlyUnread = Boolean(document.getElementById("caUnreadFilter")?.classList.contains("is-active"));

      const filtered = items.filter((item) => {
        if (!item) return false;
        if (cat !== "all" && item.category !== cat) return false;
        if (onlyBookmarked && !bookmarks.includes(item.id)) return false;
        if (onlyUnread && item.read) return false;
        if (q && !`${item.headline} ${item.keyFact} ${item.category}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const listEl = document.getElementById("caCardsGrid");
      if (listEl) {
        if (filtered.length === 0) {
          listEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No current affairs entries match this filter. Log verified news above or refresh live official RSS.</div>`;
        } else {
          listEl.innerHTML = [...filtered]
            .reverse()
            .map((it) => {
              const saved = bookmarks.includes(it.id);
              return `
                <article class="ca-card" style="${it.read ? "opacity:0.8;" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span class="badge badge-cyan">${esc(it.category || "General")}</span>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="badge ${it.read ? "badge-emerald" : "badge-slate"}" data-ca-read="${esc(it.id)}" title="Toggle read status">${it.read ? "Read" : "Unread"}</button>
                      <button type="button" class="badge ${it.revised ? "badge-purple" : "badge-slate"}" data-ca-rev="${esc(it.id)}" title="Toggle revised status">${it.revised ? "Revised" : "Revise"}</button>
                      <button type="button" class="icon-btn" data-ca-bm="${esc(it.id)}" title="Bookmark">${saved ? "★" : "☆"}</button>
                    </div>
                  </div>
                  <h3 class="ca-headline">${esc(it.headline)}</h3>
                  ${it.keyFact ? `<p class="ca-fact">${esc(it.keyFact)}</p>` : ""}
                  <div class="ca-card-foot">
                    <span class="text-muted" style="font-size:0.73rem;">${esc(it.date || "")}</span>
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${it.sourceUrl ? `<a class="btn btn-ghost btn-sm" href="${esc(utils.safeUrl(it.sourceUrl))}" target="_blank" rel="noopener noreferrer">Source ↗</a>` : ""}
                      <button type="button" class="icon-btn danger" data-ca-del="${esc(it.id)}" title="Delete">✕</button>
                    </div>
                  </div>
                </article>`;
            })
            .join("");
        }
      }

      const feedEl = document.getElementById("caLiveFeedGrid");
      if (feedEl && liveFeed.length > 0) {
        feedEl.innerHTML = liveFeed
          .slice(0, 6)
          .map(
            (f, idx) => `
            <article class="ca-card">
              <span class="badge badge-purple">${esc(f.source || "Official Feed")}</span>
              <h3 class="ca-headline">${esc(f.title || "")}</h3>
              <div class="ca-card-foot" style="flex-wrap:wrap;">
                <span class="text-muted" style="font-size:0.72rem;">${esc(f.pubDate || "Official RSS")}</span>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-sm" data-rss-save="${idx}">+ Save</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-rss-srs="${idx}">+ SRS</button>
                  ${f.link ? `<a class="btn btn-secondary btn-sm" href="${esc(utils.safeUrl(f.link))}" target="_blank" rel="noopener noreferrer">Read ↗</a>` : ""}
                </div>
              </div>
            </article>`
          )
          .join("");
      }
    },

    startQuiz() {
      const items = this.getItems().filter((i) => i && i.headline);
      if (items.length === 0) {
        JobPrep.components.showToast("Add at least one current affair entry to start the quiz.", "warn");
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
      ans.textContent = q.keyFact || "Review your source link for detailed notes.";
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

    async loadLiveFeed() {
      const btn = document.getElementById("caRefreshFeedBtn");
      if (btn) btn.textContent = "Loading...";
      try {
        const res = await JobPrep.integrations.googleSheets.fetchJson({ action: "ca_feed", refresh: "1" });
        if (res && res.status === "ok" && Array.isArray(res.items)) {
          liveFeed = res.items;
          this.render();
          JobPrep.components.showToast(`Loaded ${liveFeed.length} verified official headlines!`, "success");
        } else {
          JobPrep.components.showToast("No live headlines returned from Code.gs.", "info");
        }
      } catch {
        JobPrep.components.showToast("Live RSS feed unreachable right now.", "warn");
      } finally {
        if (btn) btn.textContent = "Refresh Live RSS";
      }
    },

    init() {
      const dateInput = document.getElementById("caDateInput");
      if (dateInput) dateInput.value = utils.date.formatDateISO(new Date());
      this.render();

      document.getElementById("caSearchInput")?.addEventListener("input", utils.debounce(() => this.render(), 150));
      document.getElementById("caCategoryFilter")?.addEventListener("change", () => this.render());
      document.getElementById("caBookmarkFilter")?.addEventListener("click", (e) => {
        e.currentTarget.classList.toggle("is-active");
        this.render();
      });
      document.getElementById("caUnreadFilter")?.addEventListener("click", (e) => {
        e.currentTarget.classList.toggle("is-active");
        this.render();
      });

      document.getElementById("caRefreshFeedBtn")?.addEventListener("click", () => this.loadLiveFeed());
      document.getElementById("caLiveFeedGrid")?.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-rss-save]");
        if (saveBtn) {
          const f = liveFeed[Number(saveBtn.dataset.rssSave)];
          if (!f || !f.title) return;
          const item = {
            id: utils.uid("ca"),
            date: utils.date.formatDateISO(new Date()),
            category: "National",
            headline: f.title,
            keyFact: `Source: ${f.source || "Official RSS"}`,
            importance: "Medium",
            language: "English",
            sourceUrl: f.link || "",
            read: false,
            revised: false,
          };
          const list = this.getItems();
          list.push(item);
          storage.setJSON(STORAGE_KEYS.currentAffairs, list);
          JobPrep.emit("data:changed");
          JobPrep.components.showToast("Saved RSS headline to your Current Affairs log!", "success");
          JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
          return;
        }
        const srsBtn = e.target.closest("[data-rss-srs]");
        if (srsBtn) {
          const f = liveFeed[Number(srsBtn.dataset.rssSrs)];
          if (!f || !f.title || !JobPrep.modules.revision) return;
          const res = JobPrep.modules.revision.addCard({
            front: f.title,
            back: `Official update (${f.source || "RSS"}): review details at ${f.link || "source portal"}`,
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
        const item = {
          id: utils.uid("ca"),
          date: document.getElementById("caDateInput").value || utils.date.formatDateISO(new Date()),
          category: document.getElementById("caCategorySelect").value,
          headline: document.getElementById("caHeadlineInput").value.trim(),
          keyFact: document.getElementById("caFactInput").value.trim(),
          importance: document.getElementById("caImportanceSelect").value,
          language: "English",
          sourceUrl: document.getElementById("caSourceInput").value.trim(),
          read: false,
          revised: false,
        };
        if (!item.headline) return;
        const list = this.getItems();
        list.push(item);
        storage.setJSON(STORAGE_KEYS.currentAffairs, list);
        e.target.reset();
        document.getElementById("caDateInput").value = utils.date.formatDateISO(new Date());
        JobPrep.emit("data:changed");
        JobPrep.components.showToast("Current affair saved!", "success");
        JobPrep.integrations.googleSheets.post({ type: "ca", item }).catch(() => {});
      });

      document.getElementById("caCardsGrid")?.addEventListener("click", (e) => {
        const bm = e.target.closest("[data-ca-bm]");
        if (bm) { this.toggleBookmark(bm.dataset.caBm); return; }
        const rd = e.target.closest("[data-ca-read]");
        if (rd) { this.toggleField(rd.dataset.caRead, "read"); return; }
        const rv = e.target.closest("[data-ca-rev]");
        if (rv) { this.toggleField(rv.dataset.caRev, "revised"); return; }
        const del = e.target.closest("[data-ca-del]");
        if (del) {
          const id = del.dataset.caDel;
          storage.setJSON(STORAGE_KEYS.currentAffairs, this.getItems().filter((i) => i.id !== id));
          JobPrep.emit("data:changed");
          JobPrep.components.showToast("Current affair deleted.", "info");
          JobPrep.integrations.googleSheets.post({ type: "ca_delete", id }).catch(() => {});
        }
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.currentAffairs = currentAffairs;
})();
