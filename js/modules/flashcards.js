/**
 * js/modules/flashcards.js — Interactive 3D Flashcards with Full Create/Edit/Delete
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  const { storage, STORAGE_KEYS } = JobPrep;

  let deckIdx = 0;
  let subjectFilter = "all";
  let difficultyFilter = "all";
  let editingCardId = null;

  const flashcards = {
    getAllCards() {
      return (storage.getJSON(STORAGE_KEYS.srs, []) || []).filter(Boolean);
    },

    getDeck() {
      return this.getAllCards().filter((c) => {
        if (c.mastered) return false;
        if (subjectFilter !== "all" && c.subject !== subjectFilter) return false;
        if (difficultyFilter !== "all" && (c.difficulty || "Medium") !== difficultyFilter) return false;
        return true;
      });
    },

    openModalForCard(card = null) {
      editingCardId = card ? card.id : null;
      document.getElementById("fcModalTitle").textContent = card ? "Edit Flashcard" : "Create Flashcard";
      document.getElementById("fcFrontInput").value = card ? card.front : "";
      document.getElementById("fcBackInput").value = card ? card.back : "";
      document.getElementById("fcSubjectInput").value = card ? (card.subject || "Quant") : "Quant";
      document.getElementById("fcDifficultyInput").value = card ? (card.difficulty || "Medium") : "Medium";
      JobPrep.components.openModal("flashcardModal");
    },

    render() {
      const all = this.getAllCards();
      const masteredCount = all.filter((c) => c.mastered).length;
      const pct = all.length ? Math.round((masteredCount / all.length) * 100) : 0;

      const progLabel = document.getElementById("fcProgressLabel");
      const progBar = document.getElementById("fcProgressBar");
      if (progLabel) progLabel.textContent = `${masteredCount} of ${all.length} mastered (${pct}%)`;
      if (progBar) progBar.style.width = `${pct}%`;

      const deck = this.getDeck();
      const stage = document.getElementById("flashcardStage");
      const counter = document.getElementById("flashcardCounter");
      const frontText = document.getElementById("flashcardFrontText");
      const backText = document.getElementById("flashcardBackText");
      const subjBadge = document.getElementById("flashcardSubjectBadge");
      const diffBadge = document.getElementById("flashcardDiffBadge");
      const statusBadge = document.getElementById("flashcardStatusBadge");

      if (!stage) return;
      stage.classList.remove("is-flipped");

      if (deck.length === 0) {
        if (counter) counter.textContent = "0 / 0";
        if (frontText) frontText.textContent = "No flashcards match this filter. Click + New Flashcard to create one!";
        if (backText) backText.textContent = "Your answers, shortcuts, and rules appear on this side.";
        if (subjBadge) subjBadge.textContent = "Empty";
        if (diffBadge) diffBadge.textContent = "—";
        if (statusBadge) statusBadge.textContent = "0 active";
        return;
      }

      if (deckIdx >= deck.length) deckIdx = 0;
      if (deckIdx < 0) deckIdx = deck.length - 1;
      const card = deck[deckIdx];

      if (counter) counter.textContent = `${deckIdx + 1} / ${deck.length}`;
      if (frontText) frontText.textContent = card.front;
      if (backText) backText.textContent = card.back;
      if (subjBadge) subjBadge.textContent = card.subject || "General";
      if (diffBadge) diffBadge.textContent = card.difficulty || "Medium";
      const days = [1, 3, 7, 21][card.stageIndex || 0] || 1;
      if (statusBadge) statusBadge.textContent = `Stage: Day ${days}`;
    },

    init() {
      this.render();

      const stage = document.getElementById("flashcardStage");
      stage?.addEventListener("click", () => stage.classList.toggle("is-flipped"));
      stage?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          stage.classList.toggle("is-flipped");
        }
      });

      document.getElementById("fcNewBtn")?.addEventListener("click", () => this.openModalForCard(null));
      document.getElementById("fcEditBtn")?.addEventListener("click", () => {
        const card = this.getDeck()[deckIdx];
        if (!card) { JobPrep.components.showToast("No active flashcard to edit.", "info"); return; }
        this.openModalForCard(card);
      });
      document.getElementById("fcDeleteBtn")?.addEventListener("click", () => {
        const card = this.getDeck()[deckIdx];
        if (!card) return;
        JobPrep.modules.revision?.deleteCard(card.id);
        JobPrep.components.showToast("Flashcard deleted.", "info");
      });

      document.getElementById("flashcardForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const front = document.getElementById("fcFrontInput").value.trim();
        const back = document.getElementById("fcBackInput").value.trim();
        const subject = document.getElementById("fcSubjectInput").value;
        const difficulty = document.getElementById("fcDifficultyInput").value;
        if (!front || !back) return;

        if (editingCardId) {
          JobPrep.modules.revision?.updateCard(editingCardId, { front, back, subject, difficulty });
          JobPrep.components.showToast("Flashcard updated!", "success");
        } else {
          const res = JobPrep.modules.revision?.addCard({ front, back, subject, difficulty });
          if (res && !res.ok) return;
          JobPrep.components.showToast("Flashcard created & queued for Day 1!", "success");
        }
        editingCardId = null;
        e.target.reset();
        JobPrep.components.closeModal("flashcardModal");
      });

      document.getElementById("fcFlipBtn")?.addEventListener("click", () => stage?.classList.toggle("is-flipped"));
      document.getElementById("fcSpeakBtn")?.addEventListener("click", () => {
        const card = this.getDeck()[deckIdx];
        if (!card || !("speechSynthesis" in window)) {
          JobPrep.components.showToast("Voice read-aloud is unavailable here.", "warn");
          return;
        }
        window.speechSynthesis.cancel();
        const showingBack = stage?.classList.contains("is-flipped");
        const u = new SpeechSynthesisUtterance(showingBack ? card.back : card.front);
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      });
      document.getElementById("fcPrevBtn")?.addEventListener("click", () => { deckIdx -= 1; this.render(); });
      document.getElementById("fcNextBtn")?.addEventListener("click", () => { deckIdx += 1; this.render(); });

      document.getElementById("fcAgainBtn")?.addEventListener("click", () => {
        const card = this.getDeck()[deckIdx];
        if (card) JobPrep.modules.revision?.gradeCard(card.id, false);
        deckIdx += 1;
        this.render();
      });

      document.getElementById("fcGoodBtn")?.addEventListener("click", () => {
        const card = this.getDeck()[deckIdx];
        if (card) JobPrep.modules.revision?.gradeCard(card.id, true);
        this.render();
      });

      document.getElementById("fcSubjectFilter")?.addEventListener("change", (e) => {
        subjectFilter = e.target.value;
        deckIdx = 0;
        this.render();
      });

      document.getElementById("fcDifficultyFilter")?.addEventListener("change", (e) => {
        difficultyFilter = e.target.value;
        deckIdx = 0;
        this.render();
      });

      document.addEventListener("keydown", (e) => {
        const sec = document.getElementById("section-flashcards");
        if (!sec || !sec.classList.contains("is-active")) return;
        const tag = (document.activeElement?.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (e.key === "ArrowRight") {
          document.getElementById("fcNextBtn")?.click();
        } else if (e.key === "ArrowLeft") {
          document.getElementById("fcPrevBtn")?.click();
        } else if (e.key === "1") {
          document.getElementById("fcAgainBtn")?.click();
        } else if (e.key === "2") {
          document.getElementById("fcGoodBtn")?.click();
        } else if (e.key.toLowerCase() === "f") {
          document.getElementById("fcFlipBtn")?.click();
        }
      });

      document.getElementById("fcExportBtn")?.addEventListener("click", () => {
        const list = storage.getJSON(STORAGE_KEYS.srs, []) || [];
        if (!list.length) {
          JobPrep.components.showToast("No flashcards to export.", "warn");
          return;
        }
        JobPrep.utils.downloadFile("job-prep-flashcards.json", JSON.stringify({ exportedAt: new Date().toISOString(), cards: list }, null, 2), "application/json");
      });

      document.getElementById("fcImportInput")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JobPrep.utils.stripDangerousKeys(JSON.parse(String(reader.result || "{}")));
            const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.cards) ? parsed.cards : []);
            let added = 0;
            arr.forEach((c) => {
              if (!c || !c.front) return;
              const res = JobPrep.modules.revision?.addCard({ front: String(c.front), back: String(c.back || ""), subject: c.subject || "General Awareness", difficulty: c.difficulty || "Medium" });
              if (res && res.ok) added += 1;
            });
            JobPrep.components.showToast(`Imported ${added} flashcard(s)!`, "success");
          } catch {
            JobPrep.components.showToast("Invalid flashcard JSON file.", "error");
          }
        };
        reader.readAsText(file);
        e.target.value = "";
      });
    },
  };

  JobPrep.modules = JobPrep.modules || {};
  JobPrep.modules.flashcards = flashcards;
})();
