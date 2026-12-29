/* StudyFlow Dashboard View — Overview KPIs, Daily Goal, Focus Queue & Subject Manager */
(function () {
  "use strict";

  function openSubjectModal(subject = null) {
    const { SUBJECT_COLORS, escapeHTML, uid, openModal, closeModal, showToast } = StudyFlow.utils;
    const isEdit = Boolean(subject);
    let selectedColor = isEdit ? subject.color : SUBJECT_COLORS[0];

    openModal({
      title: isEdit ? "Edit Subject" : "Add Subject",
      bodyHTML: `
        <form id="subjectForm" class="form-grid">
          <div class="form-group">
            <label for="subjectNameInput">Subject name</label>
            <input class="input" id="subjectNameInput" type="text" required maxlength="40"
              placeholder="e.g., Operating Systems" value="${isEdit ? escapeHTML(subject.name) : ""}" />
          </div>
          <div class="form-group">
            <label>Color tag</label>
            <div class="color-swatches" id="subjectColorSwatches">
              ${SUBJECT_COLORS.map(
                (color) => `
                <button type="button" class="color-swatch ${color === selectedColor ? "selected" : ""}"
                  data-color="${color}" style="background:${color}" aria-label="Choose color ${color}"></button>
              `
              ).join("")}
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Create Subject"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-close-modal]").addEventListener("click", closeModal);
        body.querySelectorAll(".color-swatch").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedColor = btn.dataset.color;
            body.querySelectorAll(".color-swatch").forEach((b) => b.classList.remove("selected"));
            btn.classList.add("selected");
          });
        });
        body.querySelector("#subjectForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const name = body.querySelector("#subjectNameInput").value.trim();
          if (!name) return;
          const state = StudyFlow.app.getState();
          if (isEdit) {
            const target = state.subjects.find((s) => s.id === subject.id);
            if (target) {
              target.name = name;
              target.color = selectedColor;
            }
            showToast(`Updated "${name}"`, "success");
          } else {
            state.subjects.push({ id: uid("sub"), name, color: selectedColor });
            showToast(`Added "${name}"`, "success");
          }
          StudyFlow.app.persist();
          closeModal();
          StudyFlow.app.renderCurrent();
        });
      },
    });
  }

  function render(container, state) {
    const {
      escapeHTML,
      todayISO,
      formatDisplayDate,
      formatGreeting,
      formatFullToday,
      formatMinutes,
      getSubject,
      isOverdue,
      calculateStreak,
      showToast,
    } = StudyFlow.utils;

    const today = todayISO();
    const todayMinutes = state.sessions
      .filter((s) => s.date === today)
      .reduce((sum, s) => sum + s.minutes, 0);
    const goal = Math.max(15, Number(state.settings.dailyGoalMinutes) || 120);
    const goalPct = Math.min(100, Math.round((todayMinutes / goal) * 100));

    const completedTasks = state.tasks.filter((t) => t.completed).length;
    const totalTasks = state.tasks.length;
    const pendingTasks = totalTasks - completedTasks;
    const overdueCount = state.tasks.filter(isOverdue).length;
    const masteredCards = state.flashcards.filter((c) => c.status === "mastered").length;
    const streak = calculateStreak(state.sessions);

    const focusQueue = state.tasks
      .filter((t) => !t.completed)
      .sort((a, b) => {
        const dueA = a.dueDate || "9999-12-31";
        const dueB = b.dueDate || "9999-12-31";
        if (dueA !== dueB) return dueA.localeCompare(dueB);
        const rank = { high: 0, medium: 1, low: 2 };
        return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2);
      })
      .slice(0, 5);

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Focused Today</span>
            <span class="kpi-icon teal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/></svg>
            </span>
          </div>
          <div class="kpi-value">${formatMinutes(todayMinutes)}</div>
          <div class="kpi-meta">${goalPct}% of ${formatMinutes(goal)} daily goal</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Tasks Completed</span>
            <span class="kpi-icon green">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            </span>
          </div>
          <div class="kpi-value">${completedTasks}<span class="muted" style="font-size:16px">/${totalTasks}</span></div>
          <div class="kpi-meta">${overdueCount > 0 ? `${overdueCount} overdue · ` : ""}${pendingTasks} remaining</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Study Streak</span>
            <span class="kpi-icon amber">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c.5 4-3 6-3 10a5 5 0 0 0 10 0c0-3.5-2.5-5.5-2.5-8 1.5 2 5 4.5 5 9a8 8 0 1 1-16 0c0-5 3.5-8 6.5-11Z"/></svg>
            </span>
          </div>
          <div class="kpi-value">${streak} ${streak === 1 ? "day" : "days"}</div>
          <div class="kpi-meta">${state.sessions.length} total sessions logged</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Cards Mastered</span>
            <span class="kpi-icon indigo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 5V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/></svg>
            </span>
          </div>
          <div class="kpi-value">${masteredCards}<span class="muted" style="font-size:16px">/${state.flashcards.length}</span></div>
          <div class="kpi-meta">${state.flashcards.length - masteredCards} still in review</div>
        </div>
      </div>

      <div class="goal-banner">
        <div class="goal-info">
          <div class="goal-heading">
            <h2>${formatGreeting()} — ${escapeHTML(formatFullToday())}</h2>
            <span class="goal-pct">${goalPct}%</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${goalPct}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-fill" style="width:${goalPct}%"></div>
          </div>
          <p class="goal-caption">
            ${
              todayMinutes >= goal
                ? "Daily study goal reached! Keep the momentum going or take a well-earned break."
                : `${formatMinutes(goal - todayMinutes)} left to hit your daily focus target of ${formatMinutes(goal)}.`
            }
          </p>
        </div>
        <div class="goal-actions">
          <button class="btn btn-soft" type="button" id="dashLogQuickBtn">+15m Quick Log</button>
          <button class="btn btn-primary" type="button" id="dashStartTimerBtn">Start Focus</button>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Up Next</h3>
              <p class="card-subtitle">Highest-priority pending tasks</p>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" id="dashViewAllTasksBtn">View all</button>
          </div>

          ${
            focusQueue.length === 0
              ? `<div class="empty-state">
                  <div class="empty-icon">✓</div>
                  <h3>You're all caught up!</h3>
                  <p>No pending tasks right now. Add a new goal to stay ahead.</p>
                  <button class="btn btn-primary btn-sm" type="button" id="dashEmptyAddBtn">Add Task</button>
                </div>`
              : `<div class="task-list">
                  ${focusQueue
                    .map((task) => {
                      const sub = getSubject(state, task.subjectId);
                      const overdue = isOverdue(task);
                      return `
                        <div class="task-item">
                          <button class="task-check" type="button" data-toggle-task="${escapeHTML(task.id)}" aria-label="Mark complete">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                          </button>
                          <div class="task-body">
                            <div class="task-title">${escapeHTML(task.title)}</div>
                            <div class="task-meta">
                              ${
                                sub
                                  ? `<span class="pill pill-subject"><span class="subject-dot" style="background:${escapeHTML(sub.color)};width:7px;height:7px"></span>${escapeHTML(sub.name)}</span>`
                                  : ""
                              }
                              <span class="pill pill-${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
                              <span class="${overdue ? "pill pill-overdue" : "task-due"}">${overdue ? "Overdue · " : ""}${escapeHTML(formatDisplayDate(task.dueDate))}</span>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>`
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Subjects</h3>
              <p class="card-subtitle">${state.subjects.length} active ${state.subjects.length === 1 ? "course" : "courses"}</p>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" id="addSubjectBtn">+ Subject</button>
          </div>

          ${
            state.subjects.length === 0
              ? `<div class="empty-state">
                  <h3>No subjects yet</h3>
                  <p>Group your tasks, sessions, and flashcards by course.</p>
                </div>`
              : `<div class="subject-list">
                  ${state.subjects
                    .map((sub) => {
                      const taskCount = state.tasks.filter((t) => t.subjectId === sub.id && !t.completed).length;
                      const mins = state.sessions
                        .filter((s) => s.subjectId === sub.id)
                        .reduce((sum, s) => sum + s.minutes, 0);
                      return `
                        <div class="subject-row">
                          <span class="subject-dot" style="background:${escapeHTML(sub.color)}"></span>
                          <div class="subject-meta">
                            <div class="subject-name">${escapeHTML(sub.name)}</div>
                            <div class="subject-stats">${taskCount} open · ${formatMinutes(mins)} logged</div>
                          </div>
                          <div class="subject-actions">
                            <button class="icon-btn ghost" type="button" data-edit-subject="${escapeHTML(sub.id)}" aria-label="Edit subject" title="Edit">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                            </button>
                            <button class="icon-btn ghost danger" type="button" data-delete-subject="${escapeHTML(sub.id)}" aria-label="Delete subject" title="Delete">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#dashStartTimerBtn")?.addEventListener("click", () => StudyFlow.app.switchView("timer"));
    container.querySelector("#dashViewAllTasksBtn")?.addEventListener("click", () => StudyFlow.app.switchView("tasks"));
    container.querySelector("#dashEmptyAddBtn")?.addEventListener("click", () => StudyFlow.tasks.openTaskModal());
    container.querySelector("#addSubjectBtn")?.addEventListener("click", () => openSubjectModal());

    container.querySelector("#dashLogQuickBtn")?.addEventListener("click", () => {
      state.sessions.unshift({
        id: StudyFlow.utils.uid("ses"),
        date: todayISO(),
        completedAt: new Date().toISOString(),
        minutes: 15,
        subjectId: state.subjects[0]?.id || "",
        label: "Quick study log",
      });
      StudyFlow.app.persist();
      showToast("Logged +15m of focus time", "success");
      StudyFlow.app.renderCurrent();
    });

    container.querySelectorAll("[data-toggle-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.toggleTask);
        if (!task) return;
        task.completed = !task.completed;
        StudyFlow.app.persist();
        showToast(task.completed ? "Task completed!" : "Task reopened", "success");
        StudyFlow.app.renderCurrent();
      });
    });

    container.querySelectorAll("[data-edit-subject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = state.subjects.find((s) => s.id === btn.dataset.editSubject);
        if (sub) openSubjectModal(sub);
      });
    });

    container.querySelectorAll("[data-delete-subject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.deleteSubject;
        const sub = state.subjects.find((s) => s.id === id);
        if (!sub) return;
        if (!window.confirm(`Delete subject "${sub.name}"? Tasks and cards will remain untagged.`)) return;
        state.subjects = state.subjects.filter((s) => s.id !== id);
        state.tasks.forEach((t) => {
          if (t.subjectId === id) t.subjectId = "";
        });
        state.flashcards.forEach((c) => {
          if (c.subjectId === id) c.subjectId = "";
        });
        state.sessions.forEach((s) => {
          if (s.subjectId === id) s.subjectId = "";
        });
        StudyFlow.app.persist();
        showToast(`Removed "${sub.name}"`);
        StudyFlow.app.renderCurrent();
      });
    });
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.dashboard = { render, openSubjectModal };
})();
