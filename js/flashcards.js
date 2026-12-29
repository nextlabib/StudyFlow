/* StudyFlow Flashcards — Interactive 3D Flip Deck & Spaced Confidence Rating */
(function () {
  "use strict";

  const ui = {
    subjectFilter: "all", // all | due | <subjectId>
    index: 0,
    flipped: false,
  };

  function getFilteredCards(state) {
    const today = StudyFlow.utils.todayISO();
    if (ui.subjectFilter === "due") {
      return state.flashcards.filter((c) => c.status !== "mastered" || !c.nextReview || c.nextReview <= today);
    }
    if (ui.subjectFilter === "all") return state.flashcards;
    return state.flashcards.filter((c) => c.subjectId === ui.subjectFilter);
  }

  function openCardModal(card = null) {
    const { escapeHTML, uid, todayISO, openModal, closeModal, showToast } = StudyFlow.utils;
    const state = StudyFlow.app.getState();
    const isEdit = Boolean(card);

    openModal({
      title: isEdit ? "Edit Flashcard" : "Create Flashcard",
      bodyHTML: `
        <form id="cardForm" class="form-grid">
          <div class="form-group">
            <label for="cardSubjectInput">Subject deck</label>
            <select class="select" id="cardSubjectInput">
              <option value="">General</option>
              ${state.subjects
                .map(
                  (s) =>
                    `<option value="${escapeHTML(s.id)}" ${isEdit && card.subjectId === s.id ? "selected" : ""}>${escapeHTML(s.name)}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="cardQuestionInput">Question (Front)</label>
            <textarea class="textarea" id="cardQuestionInput" required maxlength="320" placeholder="What concept or question do you want to recall?">${isEdit ? escapeHTML(card.question) : ""}</textarea>
          </div>
          <div class="form-group">
            <label for="cardAnswerInput">Answer (Back)</label>
            <textarea class="textarea" id="cardAnswerInput" required maxlength="500" placeholder="Write a concise, clear explanation...">${isEdit ? escapeHTML(card.answer) : ""}</textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Add Flashcard"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-close-modal]").addEventListener("click", closeModal);
        body.querySelector("#cardForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const question = body.querySelector("#cardQuestionInput").value.trim();
          const answer = body.querySelector("#cardAnswerInput").value.trim();
          if (!question || !answer) return;
          const subjectId = body.querySelector("#cardSubjectInput").value;
          if (isEdit) {
            card.question = question;
            card.answer = answer;
            card.subjectId = subjectId;
            showToast("Flashcard updated", "success");
          } else {
            state.flashcards.unshift({
              id: uid("fc"),
              subjectId,
              question,
              answer,
              status: "learning",
              reviews: 0,
              nextReview: todayISO(),
            });
            ui.index = 0;
            ui.flipped = false;
            showToast("Flashcard added", "success");
          }
          StudyFlow.app.persist();
          closeModal();
          StudyFlow.app.renderCurrent();
        });
      },
    });
  }

  function rateCard(card, rating, container, state) {
    const { offsetDate } = StudyFlow.storage;
    card.reviews = (card.reviews || 0) + 1;

    if (rating === "again") {
      card.status = "learning";
      card.nextReview = offsetDate(0);
    } else if (rating === "good") {
      card.status = "mastered";
      card.nextReview = offsetDate(2);
    } else {
      card.status = "mastered";
      card.nextReview = offsetDate(5);
    }

    StudyFlow.app.persist();
    const cards = getFilteredCards(state);
    ui.flipped = false;
    if (cards.length > 0) {
      ui.index = (ui.index + 1) % cards.length;
    } else {
      ui.index = 0;
    }
    StudyFlow.utils.showToast(
      rating === "again" ? "Marked for repeat review" : rating === "easy" ? "Mastered! Next review in 5 days." : "Nice recall! Next review in 2 days.",
      rating === "again" ? "default" : "success"
    );
    StudyFlow.app.updateNavBadges();
    render(container, state);
  }

  function flipActiveCard() {
    const el = document.getElementById("activeFlipCard");
    if (!el) return;
    ui.flipped = !ui.flipped;
    el.classList.toggle("is-flipped", ui.flipped);
  }

  function render(container, state) {
    const { escapeHTML, getSubject, todayISO, showToast } = StudyFlow.utils;
    const dueCount = state.flashcards.filter(
      (c) => c.status !== "mastered" || !c.nextReview || c.nextReview <= todayISO()
    ).length;
    const cards = getFilteredCards(state);

    if (ui.index >= cards.length) ui.index = 0;
    const active = cards[ui.index] || null;
    const activeSub = active ? getSubject(state, active.subjectId) : null;

    container.innerHTML = `
      <div class="toolbar">
        <div class="filter-tabs" role="tablist" aria-label="Flashcard deck filter">
          <button type="button" class="filter-tab ${ui.subjectFilter === "all" ? "active" : ""}" data-deck="all">All (${state.flashcards.length})</button>
          <button type="button" class="filter-tab ${ui.subjectFilter === "due" ? "active" : ""}" data-deck="due">Due (${dueCount})</button>
          ${state.subjects
            .map((s) => {
              const count = state.flashcards.filter((c) => c.subjectId === s.id).length;
              return `<button type="button" class="filter-tab ${ui.subjectFilter === s.id ? "active" : ""}" data-deck="${escapeHTML(s.id)}">${escapeHTML(s.name)} (${count})</button>`;
            })
            .join("")}
        </div>

        <button class="btn btn-primary btn-sm" type="button" id="addCardBtn">+ New Card</button>
      </div>

      ${
        !active
          ? `<div class="card empty-state">
              <div class="empty-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 5V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/></svg>
              </div>
              <h3>No flashcards in this deck</h3>
              <p>Create bite-sized Q&amp;A cards for active recall practice.</p>
              <button class="btn btn-primary btn-sm" type="button" id="emptyAddCardBtn">Create First Card</button>
            </div>`
          : `
            <div class="flashcard-stage">
              <div class="flashcard-progress">
                <span>Card ${ui.index + 1} of ${cards.length}</span>
                <span>${active.status === "mastered" ? "Mastered" : "Learning"} · ${active.reviews || 0} reviews</span>
              </div>

              <div class="flip-scene" id="flipScene" role="button" tabindex="0" aria-label="Flip flashcard">
                <div class="flip-card ${ui.flipped ? "is-flipped" : ""}" id="activeFlipCard">
                  <div class="flip-face flip-front">
                    <div class="flip-top">
                      <span class="flip-label">Question</span>
                      ${activeSub ? `<span class="pill pill-subject"><span class="subject-dot" style="background:${escapeHTML(activeSub.color)};width:7px;height:7px"></span>${escapeHTML(activeSub.name)}</span>` : ""}
                    </div>
                    <div class="flip-content">${escapeHTML(active.question)}</div>
                    <div class="flip-foot">Click card or press Space to reveal answer</div>
                  </div>
                  <div class="flip-face flip-back">
                    <div class="flip-top">
                      <span class="flip-label" style="color:var(--accent)">Answer</span>
                      ${activeSub ? `<span class="pill pill-subject">${escapeHTML(activeSub.name)}</span>` : ""}
                    </div>
                    <div class="flip-content">${escapeHTML(active.answer)}</div>
                    <div class="flip-foot">Rate how well you remembered it below</div>
                  </div>
                </div>
              </div>

              <div class="flashcard-actions">
                <button class="btn btn-secondary btn-sm" type="button" id="prevCardBtn" aria-label="Previous card">← Prev</button>
                <button class="btn btn-danger btn-sm" type="button" data-rate="again">Again</button>
                <button class="btn btn-soft btn-sm" type="button" data-rate="good">Good</button>
                <button class="btn btn-primary btn-sm" type="button" data-rate="easy">Easy</button>
                <button class="btn btn-secondary btn-sm" type="button" id="nextCardBtn" aria-label="Next card">Next →</button>
              </div>
            </div>

            <div class="deck-grid">
              ${cards
                .map((c, idx) => {
                  const sub = getSubject(state, c.subjectId);
                  return `
                    <div class="mini-card" style="${idx === ui.index ? "border-color:var(--accent);" : ""}">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                        <span class="pill ${c.status === "mastered" ? "pill-low" : "pill-medium"}">${c.status === "mastered" ? "Mastered" : "Review"}</span>
                        <span class="muted" style="font-size:11.5px">${sub ? escapeHTML(sub.name) : "General"}</span>
                      </div>
                      <div class="mini-card-q">${escapeHTML(c.question)}</div>
                      <div class="mini-card-a">${escapeHTML(c.answer)}</div>
                      <div class="mini-card-foot">
                        <button class="btn btn-secondary btn-sm" type="button" data-jump="${idx}">Study</button>
                        <div style="display:flex;gap:2px">
                          <button class="icon-btn ghost" type="button" data-edit-card="${escapeHTML(c.id)}" aria-label="Edit card">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                          </button>
                          <button class="icon-btn ghost danger" type="button" data-delete-card="${escapeHTML(c.id)}" aria-label="Delete card">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          `
      }
    `;

    container.querySelector("#addCardBtn")?.addEventListener("click", () => openCardModal());
    container.querySelector("#emptyAddCardBtn")?.addEventListener("click", () => openCardModal());

    container.querySelectorAll("[data-deck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.subjectFilter = btn.dataset.deck;
        ui.index = 0;
        ui.flipped = false;
        render(container, state);
      });
    });

    const scene = container.querySelector("#flipScene");
    if (scene) {
      scene.addEventListener("click", flipActiveCard);
      scene.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flipActiveCard();
        }
      });
    }

    container.querySelector("#prevCardBtn")?.addEventListener("click", () => {
      ui.index = (ui.index - 1 + cards.length) % cards.length;
      ui.flipped = false;
      render(container, state);
    });

    container.querySelector("#nextCardBtn")?.addEventListener("click", () => {
      ui.index = (ui.index + 1) % cards.length;
      ui.flipped = false;
      render(container, state);
    });

    container.querySelectorAll("[data-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (active) rateCard(active, btn.dataset.rate, container, state);
      });
    });

    container.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.index = Number(btn.dataset.jump) || 0;
        ui.flipped = false;
        render(container, state);
      });
    });

    container.querySelectorAll("[data-edit-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = state.flashcards.find((c) => c.id === btn.dataset.editCard);
        if (card) openCardModal(card);
      });
    });

    container.querySelectorAll("[data-delete-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.deleteCard;
        state.flashcards = state.flashcards.filter((c) => c.id !== id);
        StudyFlow.app.persist();
        showToast("Flashcard deleted");
        StudyFlow.app.renderCurrent();
      });
    });
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.flashcards = { render, openCardModal, flipActiveCard };
})();
