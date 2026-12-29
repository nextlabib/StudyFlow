/* StudyFlow Task Manager — Full CRUD, Search, Filtering & Sorting */
(function () {
  "use strict";

  const ui = {
    status: "all", // all | pending | completed | overdue
    subjectId: "all",
    sortBy: "due", // due | priority | newest
    query: "",
  };

  function openTaskModal(task = null) {
    const { escapeHTML, todayISO, uid, openModal, closeModal, showToast } = StudyFlow.utils;
    const state = StudyFlow.app.getState();
    const isEdit = Boolean(task);

    openModal({
      title: isEdit ? "Edit Task" : "New Task",
      bodyHTML: `
        <form id="taskForm" class="form-grid">
          <div class="form-group">
            <label for="taskTitleInput">Task title</label>
            <input class="input" id="taskTitleInput" type="text" required maxlength="100"
              placeholder="e.g., Prepare OS deadlock summary" value="${isEdit ? escapeHTML(task.title) : ""}" />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="taskSubjectInput">Subject</label>
              <select class="select" id="taskSubjectInput">
                <option value="">General</option>
                ${state.subjects
                  .map(
                    (s) =>
                      `<option value="${escapeHTML(s.id)}" ${isEdit && task.subjectId === s.id ? "selected" : ""}>${escapeHTML(s.name)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="taskPriorityInput">Priority</label>
              <select class="select" id="taskPriorityInput">
                <option value="high" ${isEdit && task.priority === "high" ? "selected" : ""}>High</option>
                <option value="medium" ${!isEdit || task.priority === "medium" ? "selected" : ""}>Medium</option>
                <option value="low" ${isEdit && task.priority === "low" ? "selected" : ""}>Low</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="taskDueInput">Due date</label>
            <input class="input" id="taskDueInput" type="date" value="${isEdit ? escapeHTML(task.dueDate || "") : todayISO()}" />
          </div>
          <div class="form-group">
            <label for="taskNotesInput">Notes (optional)</label>
            <textarea class="textarea" id="taskNotesInput" maxlength="400" placeholder="Add references, page numbers, or steps...">${isEdit ? escapeHTML(task.notes || "") : ""}</textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Add Task"}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("[data-close-modal]").addEventListener("click", closeModal);
        body.querySelector("#taskForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const title = body.querySelector("#taskTitleInput").value.trim();
          if (!title) return;
          const payload = {
            title,
            subjectId: body.querySelector("#taskSubjectInput").value,
            priority: body.querySelector("#taskPriorityInput").value,
            dueDate: body.querySelector("#taskDueInput").value,
            notes: body.querySelector("#taskNotesInput").value.trim(),
          };
          if (isEdit) {
            Object.assign(task, payload);
            showToast("Task updated", "success");
          } else {
            state.tasks.unshift({
              id: uid("tsk"),
              ...payload,
              completed: false,
              createdAt: new Date().toISOString(),
            });
            showToast("Task added", "success");
          }
          StudyFlow.app.persist();
          closeModal();
          StudyFlow.app.renderCurrent();
        });
      },
    });
  }

  function getFilteredTasks(state) {
    const { isOverdue } = StudyFlow.utils;
    const q = ui.query.trim().toLowerCase();

    let list = state.tasks.filter((task) => {
      if (ui.status === "pending" && task.completed) return false;
      if (ui.status === "completed" && !task.completed) return false;
      if (ui.status === "overdue" && !isOverdue(task)) return false;
      if (ui.subjectId !== "all" && task.subjectId !== ui.subjectId) return false;
      if (q) {
        const hay = `${task.title} ${task.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (ui.sortBy === "priority") {
        const rank = { high: 0, medium: 1, low: 2 };
        return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2);
      }
      if (ui.sortBy === "newest") {
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      }
      const dueA = a.dueDate || "9999-12-31";
      const dueB = b.dueDate || "9999-12-31";
      return dueA.localeCompare(dueB);
    });

    return list;
  }

  function renderTaskListHTML(tasks, state) {
    const { escapeHTML, getSubject, isOverdue, formatDisplayDate } = StudyFlow.utils;

    if (tasks.length === 0) {
      return `
        <div class="card empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
          <h3>No matching tasks</h3>
          <p>Try adjusting your search or filters, or create a new task.</p>
          <button class="btn btn-primary btn-sm" type="button" id="emptyNewTaskBtn">+ New Task</button>
        </div>
      `;
    }

    return `
      <div class="task-list">
        ${tasks
          .map((task) => {
            const sub = getSubject(state, task.subjectId);
            const overdue = isOverdue(task);
            return `
              <article class="task-item ${task.completed ? "completed" : ""}">
                <button class="task-check" type="button" data-toggle="${escapeHTML(task.id)}" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                </button>
                <div class="task-body">
                  <div class="task-title">${escapeHTML(task.title)}</div>
                  ${task.notes ? `<div class="task-notes">${escapeHTML(task.notes)}</div>` : ""}
                  <div class="task-meta">
                    ${
                      sub
                        ? `<span class="pill pill-subject"><span class="subject-dot" style="background:${escapeHTML(sub.color)};width:7px;height:7px"></span>${escapeHTML(sub.name)}</span>`
                        : `<span class="pill pill-subject">General</span>`
                    }
                    <span class="pill pill-${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
                    <span class="${overdue ? "pill pill-overdue" : "task-due"}">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                      ${overdue ? "Overdue · " : ""}${escapeHTML(formatDisplayDate(task.dueDate))}
                    </span>
                  </div>
                </div>
                <div class="task-actions">
                  <button class="icon-btn ghost" type="button" data-focus="${escapeHTML(task.id)}" aria-label="Focus on task" title="Start focus timer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/></svg>
                  </button>
                  <button class="icon-btn ghost" type="button" data-edit="${escapeHTML(task.id)}" aria-label="Edit task" title="Edit">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                  <button class="icon-btn ghost danger" type="button" data-delete="${escapeHTML(task.id)}" aria-label="Delete task" title="Delete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function bindListEvents(listRoot, state) {
    const { showToast } = StudyFlow.utils;
    listRoot.querySelector("#emptyNewTaskBtn")?.addEventListener("click", () => openTaskModal());

    listRoot.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.toggle);
        if (!task) return;
        task.completed = !task.completed;
        StudyFlow.app.persist();
        showToast(task.completed ? "Task completed!" : "Task marked pending", "success");
        StudyFlow.app.renderCurrent();
      });
    });

    listRoot.querySelectorAll("[data-focus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        StudyFlow.timer.setLinkedTask(btn.dataset.focus);
        StudyFlow.app.switchView("timer");
      });
    });

    listRoot.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.edit);
        if (task) openTaskModal(task);
      });
    });

    listRoot.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delete;
        state.tasks = state.tasks.filter((t) => t.id !== id);
        StudyFlow.app.persist();
        showToast("Task deleted");
        StudyFlow.app.renderCurrent();
      });
    });
  }

  function render(container, state) {
    const { escapeHTML, isOverdue } = StudyFlow.utils;
    const overdueCount = state.tasks.filter(isOverdue).length;
    const pendingCount = state.tasks.filter((t) => !t.completed).length;
    const completedCount = state.tasks.filter((t) => t.completed).length;
    const filtered = getFilteredTasks(state);

    container.innerHTML = `
      <div class="toolbar">
        <div class="filter-tabs" role="tablist" aria-label="Task status filter">
          <button type="button" class="filter-tab ${ui.status === "all" ? "active" : ""}" data-status="all">All (${state.tasks.length})</button>
          <button type="button" class="filter-tab ${ui.status === "pending" ? "active" : ""}" data-status="pending">Pending (${pendingCount})</button>
          <button type="button" class="filter-tab ${ui.status === "completed" ? "active" : ""}" data-status="completed">Done (${completedCount})</button>
          <button type="button" class="filter-tab ${ui.status === "overdue" ? "active" : ""}" data-status="overdue">Overdue (${overdueCount})</button>
        </div>

        <div class="toolbar-controls">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input class="input" id="taskSearchInput" type="search" placeholder="Search tasks... (/)" value="${escapeHTML(ui.query)}" />
          </div>

          <select class="select select-compact" id="taskSubjectFilter" aria-label="Filter by subject">
            <option value="all">All subjects</option>
            ${state.subjects
              .map(
                (s) =>
                  `<option value="${escapeHTML(s.id)}" ${ui.subjectId === s.id ? "selected" : ""}>${escapeHTML(s.name)}</option>`
              )
              .join("")}
          </select>

          <select class="select select-compact" id="taskSortSelect" aria-label="Sort tasks">
            <option value="due" ${ui.sortBy === "due" ? "selected" : ""}>Sort: Due date</option>
            <option value="priority" ${ui.sortBy === "priority" ? "selected" : ""}>Sort: Priority</option>
            <option value="newest" ${ui.sortBy === "newest" ? "selected" : ""}>Sort: Newest</option>
          </select>
        </div>
      </div>

      <div id="taskListRoot">${renderTaskListHTML(filtered, state)}</div>
    `;

    const listRoot = container.querySelector("#taskListRoot");
    bindListEvents(listRoot, state);

    container.querySelectorAll("[data-status]").forEach((tab) => {
      tab.addEventListener("click", () => {
        ui.status = tab.dataset.status;
        render(container, state);
      });
    });

    container.querySelector("#taskSearchInput").addEventListener("input", (e) => {
      ui.query = e.target.value;
      listRoot.innerHTML = renderTaskListHTML(getFilteredTasks(state), state);
      bindListEvents(listRoot, state);
    });

    container.querySelector("#taskSubjectFilter").addEventListener("change", (e) => {
      ui.subjectId = e.target.value;
      render(container, state);
    });

    container.querySelector("#taskSortSelect").addEventListener("change", (e) => {
      ui.sortBy = e.target.value;
      render(container, state);
    });
  }

  function focusSearch() {
    document.getElementById("taskSearchInput")?.focus();
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.tasks = { render, openTaskModal, focusSearch };
})();
