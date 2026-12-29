(() => {
  "use strict";

  /* -------------------------------------------------------------------------- */
  /*  Daily Life Current Affairs Module (v4)                                    */
  /*   - Log daily news, schemes, banking/economy, sports, awards & railways    */
  /*   - Auto-syncs in real time to the "CurrentAffairs" tab in Google Sheets   */
  /*   - Two-way Pull CA & Batch Sync All                                       */
  /*   - Search, Category, Date/Priority/Unrevised filters                      */
  /*   - Built-in Flashcard Self-Quiz + 1–3–7–21 SRS integration                */
  /*   - Weekly CA Digest copy & CSV export                                     */
  /* -------------------------------------------------------------------------- */

  const CA_KEY = "examTracker_currentAffairs_v4";

  function initCA() {
    const bridge = window.ExamTrackerBridge;
    if (!bridge) return;
    const { storage, getScriptUrl, fetchJson, showToast, formatDateISO, addSyncLog } = bridge;

    let items = storage.getJSON(CA_KEY, []);
    if (!Array.isArray(items)) items = [];

    let quizPool = [];
    let quizIdx = 0;

    const el = {
      tabCACount: document.getElementById("tabCACount"),
      caLogForm: document.getElementById("caLogForm"),
      caDateInput: document.getElementById("caDateInput"),
      caCategorySelect: document.getElementById("caCategorySelect"),
      caHeadlineInput: document.getElementById("caHeadlineInput"),
      caKeyFactInput: document.getElementById("caKeyFactInput"),
      caImportanceSelect: document.getElementById("caImportanceSelect"),
      caSourceUrlInput: document.getElementById("caSourceUrlInput"),
      caAddToSrsCheck: document.getElementById("caAddToSrsCheck"),
      pullCABtn: document.getElementById("pullCABtn"),
      syncAllCABtn: document.getElementById("syncAllCABtn"),
      caSheetSyncBadge: document.getElementById("caSheetSyncBadge"),

      caStatToday: document.getElementById("caStatToday"),
      caStatTotal: document.getElementById("caStatTotal"),
      caStatHigh: document.getElementById("caStatHigh"),
      caStatRevised: document.getElementById("caStatRevised"),

      caStartQuizBtn: document.getElementById("caStartQuizBtn"),
      caQuizBox: document.getElementById("caQuizBox"),
      caQuizIdleState: document.getElementById("caQuizIdleState"),
      caQuizCategory: document.getElementById("caQuizCategory"),
      caQuizProgress: document.getElementById("caQuizProgress"),
      caQuizQuestion: document.getElementById("caQuizQuestion"),
      caQuizAnswer: document.getElementById("caQuizAnswer"),
      caQuizRevealBtn: document.getElementById("caQuizRevealBtn"),
      caQuizNextRow: document.getElementById("caQuizNextRow"),
      caQuizCloseBtn: document.getElementById("caQuizCloseBtn"),
      caQuizNextBtn: document.getElementById("caQuizNextBtn"),

      copyWeeklyCABtn: document.getElementById("copyWeeklyCABtn"),
      exportCACsvBtn: document.getElementById("exportCACsvBtn"),

      caSearchInput: document.getElementById("caSearchInput"),
      caFilterCategory: document.getElementById("caFilterCategory"),
      caFilterPeriod: document.getElementById("caFilterPeriod"),
      caList: document.getElementById("caList"),
      caEmptyState: document.getElementById("caEmptyState"),

      caRefreshFeedBtn: document.getElementById("caRefreshFeedBtn"),
      caFeedGrid: document.getElementById("caFeedGrid"),
      caFeedStatus: document.getElementById("caFeedStatus"),
      caFeedMeta: document.getElementById("caFeedMeta"),
    };

    let feedItems = [];
    let feedSourceFilter = "all";

    if (!el.caLogForm) return;
    el.caDateInput.value = formatDateISO(new Date());

    function saveLocal() {
      storage.setJSON(CA_KEY, items);
    }

    function setBadge(cls, text) {
      el.caSheetSyncBadge.className = `badge ${cls}`;
      el.caSheetSyncBadge.textContent = text;
    }

    async function pushCAItem(item) {
      const url = getScriptUrl();
      if (!url) {
        setBadge("badge-amber", "Local Only");
        return false;
      }
      if (!navigator.onLine) {
        setBadge("badge-amber", "Offline");
        return false;
      }
      setBadge("badge-sky", "Syncing…");
      try {
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "ca", item }),
        });
        const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
        setBadge("badge-emerald", `Synced ${t}`);
        addSyncLog("ok", `CA synced: ${item.category}`);
        return true;
      } catch {
        setBadge("badge-rose", "Sync Failed");
        return false;
      }
    }

    function isWithinLast7Days(dateISO) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const [y, m, d] = String(dateISO || "").split("-").map(Number);
      if (!y || !m || !d) return false;
      const target = new Date(y, m - 1, d);
      const diff = (today - target) / 86400000;
      return diff >= 0 && diff <= 6;
    }

    function getFilteredItems() {
      const q = (el.caSearchInput.value || "").trim().toLowerCase();
      const cat = el.caFilterCategory.value;
      const period = el.caFilterPeriod.value;
      const todayISO = formatDateISO(new Date());

      return items
        .filter((item) => {
          if (cat !== "all" && item.category !== cat) return false;
          if (period === "today" && item.date !== todayISO) return false;
          if (period === "week" && !isWithinLast7Days(item.date)) return false;
          if (period === "high" && item.importance !== "High") return false;
          if (period === "unrevised" && item.revised) return false;
          if (q) {
            const hay = `${item.headline} ${item.keyFact} ${item.category} ${item.date}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => (a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)));
    }

    function renderStats() {
      const todayISO = formatDateISO(new Date());
      const todayCount = items.filter((i) => i.date === todayISO).length;
      const total = items.length;
      const high = items.filter((i) => i.importance === "High").length;
      const revised = items.filter((i) => i.revised).length;
      const pct = total > 0 ? Math.round((revised / total) * 100) : 0;

      el.tabCACount.textContent = String(todayCount);
      el.caStatToday.textContent = String(todayCount);
      el.caStatTotal.textContent = String(total);
      el.caStatHigh.textContent = String(high);
      el.caStatRevised.textContent = `${pct}%`;
    }

    function renderList() {
      renderStats();
      const list = getFilteredItems();
      el.caList.innerHTML = "";
      el.caEmptyState.classList.toggle("hidden", list.length > 0);

      list.forEach((item) => {
        const li = document.createElement("li");
        li.className = "ca-item";
        if (item.importance === "High") li.classList.add("is-high");
        if (item.revised) li.classList.add("is-revised");

        const top = document.createElement("div");
        top.className = "ca-item-top";

        const badges = document.createElement("div");
        badges.className = "ca-badges";

        const dBadge = document.createElement("span");
        dBadge.className = "badge badge-slate";
        dBadge.textContent = item.date;

        const cBadge = document.createElement("span");
        cBadge.className = "badge badge-sky";
        cBadge.textContent = item.category;

        const iBadge = document.createElement("span");
        iBadge.className = `badge ${item.importance === "High" ? "badge-rose" : (item.importance === "Medium" ? "badge-amber" : "badge-slate")}`;
        iBadge.textContent = item.importance === "High" ? "★ High" : item.importance;

        badges.append(dBadge, cBadge, iBadge);

        if (item.revised) {
          const rBadge = document.createElement("span");
          rBadge.className = "badge badge-emerald";
          rBadge.textContent = "✓ Revised";
          badges.appendChild(rBadge);
        }

        top.appendChild(badges);

        const head = document.createElement("h3");
        head.className = "ca-headline";
        head.textContent = item.headline;

        li.append(top, head);

        if (item.keyFact) {
          const fact = document.createElement("p");
          fact.className = "ca-keyfact";
          fact.textContent = item.keyFact;
          li.appendChild(fact);
        }

        const footer = document.createElement("div");
        footer.className = "ca-item-footer";

        const srcWrap = document.createElement("div");
        if (item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl)) {
          const a = document.createElement("a");
          a.className = "ca-source-link";
          a.href = item.sourceUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = "Open Source ↗";
          srcWrap.appendChild(a);
        }

        const actions = document.createElement("div");
        actions.className = "ca-actions";

        const revBtn = document.createElement("button");
        revBtn.type = "button";
        revBtn.className = item.revised ? "btn btn-emerald btn-sm" : "btn btn-secondary btn-sm";
        revBtn.textContent = item.revised ? "Revised ✓" : "Mark Revised";
        revBtn.addEventListener("click", () => {
          item.revised = !item.revised;
          saveLocal();
          renderList();
          pushCAItem(item);
        });

        const srsBtn = document.createElement("button");
        srsBtn.type = "button";
        srsBtn.className = "btn btn-ghost btn-sm";
        srsBtn.textContent = "+ SRS";
        srsBtn.title = "Send to 1–3–7–21 Revision Queue";
        srsBtn.addEventListener("click", () => {
          if (typeof bridge.addSrsCard === "function") {
            bridge.addSrsCard(item.headline, item.keyFact || "Revise key detail", "Current Affairs");
            showToast("Added to 1–3–7–21 Revision Queue!");
          }
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-ghost btn-sm";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          items = items.filter((x) => x.id !== item.id);
          saveLocal();
          renderList();
          const url = getScriptUrl();
          if (url && navigator.onLine) {
            fetch(url, {
              method: "POST",
              mode: "no-cors",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ type: "ca_delete", id: item.id }),
            }).then(() => addSyncLog("ok", "CA deleted on Sheet")).catch(() => {});
          }
          showToast("Current Affair deleted (syncing to Sheet)");
        });

        actions.append(revBtn, srsBtn, delBtn);
        footer.append(srcWrap, actions);
        li.appendChild(footer);
        el.caList.appendChild(li);
      });
    }

    function showQuizQuestion() {
      if (quizPool.length === 0) return;
      const item = quizPool[quizIdx];
      el.caQuizIdleState.classList.add("hidden");
      el.caQuizBox.classList.remove("hidden");
      el.caQuizCategory.textContent = `${item.category} • ${item.date}`;
      el.caQuizProgress.textContent = `${quizIdx + 1} / ${quizPool.length}`;
      el.caQuizQuestion.textContent = item.headline;
      el.caQuizAnswer.textContent = item.keyFact || "(No extra key fact saved — recall minister/date/amount/HQ!)";
      el.caQuizAnswer.classList.add("hidden");
      el.caQuizRevealBtn.classList.remove("hidden");
      el.caQuizNextRow.classList.add("hidden");
    }

    el.caLogForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const headline = el.caHeadlineInput.value.trim();
      if (!headline) return;

      const item = {
        id: `ca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: el.caDateInput.value || formatDateISO(new Date()),
        category: el.caCategorySelect.value,
        headline,
        keyFact: el.caKeyFactInput.value.trim(),
        importance: el.caImportanceSelect.value,
        sourceUrl: el.caSourceUrlInput.value.trim(),
        revised: false,
      };

      items.unshift(item);
      saveLocal();

      if (el.caAddToSrsCheck.checked && typeof bridge.addSrsCard === "function") {
        bridge.addSrsCard(item.headline, item.keyFact || `Review ${item.category} news (${item.date})`, "Current Affairs");
      }

      el.caHeadlineInput.value = "";
      el.caKeyFactInput.value = "";
      el.caSourceUrlInput.value = "";
      renderList();
      showToast("Current Affair saved & syncing to Google Sheet!");
      await pushCAItem(item);
    });

    el.syncAllCABtn.addEventListener("click", async () => {
      const url = getScriptUrl();
      if (!url) {
        showToast("Set SHEET_CONFIG.scriptUrl in app.js first");
        return;
      }
      if (items.length === 0) {
        showToast("No Current Affairs saved yet");
        return;
      }
      setBadge("badge-sky", "Syncing all…");
      try {
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "ca_batch", items }),
        });
        const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
        setBadge("badge-emerald", `Synced ${items.length} (${t})`);
        addSyncLog("ok", `Batch synced ${items.length} CA items`);
        showToast(`Synced ${items.length} Current Affairs to Google Sheets!`);
      } catch {
        setBadge("badge-rose", "Sync Failed");
        showToast("Batch CA sync failed");
      }
    });

    el.pullCABtn.addEventListener("click", async () => {
      const url = getScriptUrl();
      if (!url) {
        showToast("Set SHEET_CONFIG.scriptUrl in app.js first");
        return;
      }
      setBadge("badge-sky", "Pulling…");
      try {
        const res = await fetchJson(url, { action: "ca" });
        if (res && res.status === "ok" && Array.isArray(res.items)) {
          items = res.items;
          saveLocal();
          renderList();
          setBadge("badge-emerald", `Pulled ${items.length}`);
          addSyncLog("ok", `Pulled ${items.length} CA items`);
          showToast(`Pulled ${items.length} Current Affairs from Sheet!`);
        } else {
          setBadge("badge-amber", "Upgrade Code.gs");
          showToast("Deploy Code.gs v4 to enable Pull CA");
        }
      } catch {
        setBadge("badge-rose", "Pull Failed");
        showToast("Could not pull Current Affairs from Sheet");
      }
    });

    el.caStartQuizBtn.addEventListener("click", () => {
      const pool = getFilteredItems();
      if (pool.length === 0) {
        showToast("Add some Current Affairs first to start a quiz!");
        return;
      }
      quizPool = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
      quizIdx = 0;
      showQuizQuestion();
    });

    el.caQuizRevealBtn.addEventListener("click", () => {
      el.caQuizAnswer.classList.remove("hidden");
      el.caQuizRevealBtn.classList.add("hidden");
      el.caQuizNextRow.classList.remove("hidden");
    });

    el.caQuizNextBtn.addEventListener("click", () => {
      quizIdx++;
      if (quizIdx >= quizPool.length) {
        el.caQuizBox.classList.add("hidden");
        el.caQuizIdleState.classList.remove("hidden");
        showToast("Quick CA Quiz completed!");
        return;
      }
      showQuizQuestion();
    });

    el.caQuizCloseBtn.addEventListener("click", () => {
      el.caQuizBox.classList.add("hidden");
      el.caQuizIdleState.classList.remove("hidden");
    });

    el.copyWeeklyCABtn.addEventListener("click", async () => {
      const weekItems = items.filter((i) => isWithinLast7Days(i.date));
      if (weekItems.length === 0) {
        showToast("No Current Affairs from the last 7 days.");
        return;
      }
      const text = weekItems
        .map((i, idx) => `${idx + 1}. [${i.date} | ${i.category}] ${i.headline}${i.keyFact ? `\n   → ${i.keyFact}` : ""}`)
        .join("\n");
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied ${weekItems.length} weekly CA notes!`);
      } catch {
        showToast("Clipboard blocked by browser.");
      }
    });

    el.exportCACsvBtn.addEventListener("click", () => {
      const header = ["Date", "Category", "Importance", "Headline", "Key Fact", "Source URL", "Revised"];
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = [header.join(",")];
      items.forEach((i) => {
        rows.push([i.date, i.category, i.importance, i.headline, i.keyFact, i.sourceUrl, i.revised ? "Yes" : "No"].map(esc).join(","));
      });
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `current-affairs-${formatDateISO(new Date())}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Current Affairs CSV exported!");
    });

    /* ----------------- Live Auto-Fetched Daily RSS Feed -------------------- */
    function renderFeed() {
      if (!el.caFeedGrid) return;
      el.caFeedGrid.innerHTML = "";
      document.querySelectorAll(".ca-feed-filter").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.feedSource === feedSourceFilter);
      });

      const list = feedSourceFilter === "all"
        ? feedItems
        : feedItems.filter((f) => f.source === feedSourceFilter);

      if (list.length === 0) {
        el.caFeedStatus.classList.remove("hidden");
        return;
      }
      el.caFeedStatus.classList.add("hidden");

      const savedTitles = new Set(items.map((x) => String(x.headline || "").trim().toLowerCase()));

      list.forEach((entry) => {
        const card = document.createElement("div");
        card.className = "ca-feed-item";

        const badges = document.createElement("div");
        badges.className = "ca-badges";
        const sBadge = document.createElement("span");
        sBadge.className = "badge badge-sky";
        sBadge.textContent = entry.source || "RSS";
        const dBadge = document.createElement("span");
        dBadge.className = "badge badge-slate";
        dBadge.textContent = entry.date || "";
        badges.append(sBadge, dBadge);

        const h = document.createElement("h3");
        h.className = "ca-feed-headline";
        h.textContent = entry.headline;

        const sum = document.createElement("p");
        sum.className = "ca-feed-summary";
        sum.textContent = entry.keyFact || "";

        const foot = document.createElement("div");
        foot.className = "ca-feed-actions";

        const readA = document.createElement("a");
        readA.className = "ca-source-link";
        if (entry.sourceUrl && /^https?:\/\//i.test(entry.sourceUrl)) {
          readA.href = entry.sourceUrl;
          readA.target = "_blank";
          readA.rel = "noopener noreferrer";
        }
        readA.textContent = "Read ↗";

        const alreadySaved = savedTitles.has(String(entry.headline || "").trim().toLowerCase());
        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = alreadySaved ? "btn btn-emerald btn-sm" : "btn btn-secondary btn-sm";
        saveBtn.textContent = alreadySaved ? "Saved ✓" : "+ Save to My CA";
        saveBtn.disabled = alreadySaved;
        saveBtn.addEventListener("click", async () => {
          const newItem = {
            id: `ca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            date: entry.date || formatDateISO(new Date()),
            category: entry.category || "National News",
            headline: entry.headline,
            keyFact: entry.keyFact || "",
            sourceUrl: entry.sourceUrl || "",
            importance: "High",
            revised: false,
          };
          items.unshift(newItem);
          saveLocal();
          if (typeof bridge.addSrsCard === "function") {
            bridge.addSrsCard(newItem.headline, newItem.keyFact || newItem.sourceUrl, "Current Affairs");
          }
          renderList();
          renderFeed();
          showToast("Saved to My CA + 1–3–7–21 Queue + Sheet!");
          await pushCAItem(newItem);
        });

        foot.append(readA, saveBtn);
        card.append(badges, h, sum, foot);
        el.caFeedGrid.appendChild(card);
      });
    }

    async function loadLiveFeed(force = false) {
      const url = getScriptUrl();
      if (!url) {
        el.caFeedStatus.textContent = "Paste your deployed Code.gs v5 /exec URL inside SHEET_CONFIG.scriptUrl in app.js to enable live PIB / RBI / AIR Current Affairs feed.";
        el.caFeedStatus.classList.remove("hidden");
        return;
      }
      el.caRefreshFeedBtn.disabled = true;
      el.caRefreshFeedBtn.textContent = "Loading…";
      el.caFeedStatus.textContent = "Fetching live headlines from PIB India, RBI Releases & AIR National…";
      el.caFeedStatus.classList.remove("hidden");

      try {
        const res = await fetchJson(url, { action: "ca_feed", refresh: force ? "1" : "0" });
        if (res && res.status === "ok" && Array.isArray(res.items)) {
          feedItems = res.items;
          const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
          el.caFeedMeta.textContent = `Loaded ${feedItems.length} live headlines at ${ts} (PIB • RBI • AIR)`;
          renderFeed();
          if (force) showToast(`Loaded ${feedItems.length} live CA headlines!`);
        } else {
          el.caFeedStatus.textContent = "Upgrade Code.gs to v5 and redeploy to activate the live RSS Current Affairs feed.";
        }
      } catch {
        el.caFeedStatus.textContent = "Could not load live RSS feed right now. Check connection and Code.gs v5 deployment.";
      } finally {
        el.caRefreshFeedBtn.disabled = false;
        el.caRefreshFeedBtn.textContent = "Refresh Live News";
      }
    }

    if (el.caRefreshFeedBtn) {
      el.caRefreshFeedBtn.addEventListener("click", () => loadLiveFeed(true));
    }
    document.querySelectorAll(".ca-feed-filter").forEach((b) => {
      b.addEventListener("click", () => {
        feedSourceFilter = b.dataset.feedSource || "all";
        renderFeed();
      });
    });

    el.caSearchInput.addEventListener("input", renderList);
    el.caFilterCategory.addEventListener("change", renderList);
    el.caFilterPeriod.addEventListener("change", renderList);

    window.ExamTrackerCA = {
      render: () => {
        renderList();
        if (feedItems.length === 0 && getScriptUrl()) loadLiveFeed(false);
        else renderFeed();
      },
    };
    setBadge(getScriptUrl() ? "badge-emerald" : "badge-slate", getScriptUrl() ? "Live Sync Ready" : "Local Only");
    renderList();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCA);
  } else {
    initCA();
  }
})();
