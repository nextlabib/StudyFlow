/* StudyFlow Focus Timer — Pomodoro Engine, Circular SVG Ring & Session Log */
(function () {
  "use strict";

  const RADIUS = 108;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const BASE_TITLE = "StudyFlow — Study Planner & Focus Workspace";

  const timerState = {
    mode: "focus", // focus | short | long
    remainingSec: 25 * 60,
    totalSec: 25 * 60,
    running: false,
    intervalId: null,
    linkedTaskId: "",
  };

  function getModeDuration(state, mode) {
    const s = state.settings;
    if (mode === "short") return Math.max(1, Number(s.shortBreakMinutes) || 5) * 60;
    if (mode === "long") return Math.max(1, Number(s.longBreakMinutes) || 15) * 60;
    return Math.max(1, Number(s.focusMinutes) || 25) * 60;
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function updateDocumentTitle() {
    if (!timerState.running) {
      document.title = BASE_TITLE;
      return;
    }
    const label = timerState.mode === "focus" ? "Focus" : "Break";
    document.title = `${formatClock(timerState.remainingSec)} · ${label} — StudyFlow`;
  }

  function syncVisuals() {
    const displayEl = document.getElementById("timerDisplay");
    const statusEl = document.getElementById("timerStatus");
    const ringEl = document.getElementById("timerRingProgress");
    const startBtn = document.getElementById("timerStartBtn");

    if (displayEl) displayEl.textContent = formatClock(timerState.remainingSec);
    if (statusEl) {
      const modeName =
        timerState.mode === "focus"
          ? "Deep Focus"
          : timerState.mode === "short"
          ? "Short Break"
          : "Long Break";
      statusEl.textContent = timerState.running ? `${modeName} · Running` : modeName;
    }
    if (ringEl) {
      const ratio = timerState.totalSec > 0 ? timerState.remainingSec / timerState.totalSec : 0;
      const offset = CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)));
      ringEl.style.strokeDashoffset = String(offset);
      ringEl.classList.toggle("break-mode", timerState.mode !== "focus");
    }
    if (startBtn) {
      startBtn.textContent = timerState.running ? "Pause" : timerState.remainingSec < timerState.totalSec ? "Resume" : "Start";
    }
    updateDocumentTitle();
  }

  function stopInterval() {
    if (timerState.intervalId) {
      clearInterval(timerState.intervalId);
      timerState.intervalId = null;
    }
    timerState.running = false;
  }

  function logSession(minutes) {
    const state = StudyFlow.app.getState();
    const task = state.tasks.find((t) => t.id === timerState.linkedTaskId);
    state.sessions.unshift({
      id: StudyFlow.utils.uid("ses"),
      date: StudyFlow.utils.todayISO(),
      completedAt: new Date().toISOString(),
      minutes,
      subjectId: task?.subjectId || state.subjects[0]?.id || "",
      label: task ? task.title : "Focus session",
    });
    StudyFlow.app.persist();
  }

  function completeCycle(completedNormally = true) {
    stopInterval();
    const state = StudyFlow.app.getState();
    if (timerState.mode === "focus") {
      const mins = Math.max(1, Math.round(timerState.totalSec / 60));
      logSession(mins);
      if (state.settings.soundEnabled) StudyFlow.utils.playChime();
      StudyFlow.utils.showToast(
        completedNormally ? `Great work! Logged ${mins}m focus session.` : `Session saved (${mins}m).`,
        "success"
      );
      setMode("short");
    } else {
      if (state.settings.soundEnabled) StudyFlow.utils.playChime();
      StudyFlow.utils.showToast("Break finished — ready for another focus block!");
      setMode("focus");
    }
    StudyFlow.app.renderCurrent();
  }

  function setMode(mode) {
    stopInterval();
    const state = StudyFlow.app.getState();
    timerState.mode = mode;
    timerState.totalSec = getModeDuration(state, mode);
    timerState.remainingSec = timerState.totalSec;
    syncVisuals();
  }

  function toggleRun() {
    if (timerState.running) {
      stopInterval();
      syncVisuals();
      return;
    }
    timerState.running = true;
    timerState.intervalId = setInterval(() => {
      timerState.remainingSec -= 1;
      if (timerState.remainingSec <= 0) {
        completeCycle(true);
      } else {
        syncVisuals();
      }
    }, 1000);
    syncVisuals();
  }

  function reset() {
    stopInterval();
    const state = StudyFlow.app.getState();
    timerState.totalSec = getModeDuration(state, timerState.mode);
    timerState.remainingSec = timerState.totalSec;
    syncVisuals();
  }

  function setLinkedTask(taskId) {
    timerState.linkedTaskId = taskId || "";
  }

  function syncSettings() {
    if (!timerState.running) {
      const state = StudyFlow.app.getState();
      timerState.totalSec = getModeDuration(state, timerState.mode);
      timerState.remainingSec = timerState.totalSec;
      syncVisuals();
    }
  }

  function render(container, state) {
    const { escapeHTML, getSubject, formatDisplayDate, formatMinutes } = StudyFlow.utils;
    const pendingTasks = state.tasks.filter((t) => !t.completed);
    const today = StudyFlow.utils.todayISO();
    const todaySessions = state.sessions.filter((s) => s.date === today);
    const todayTotal = todaySessions.reduce((sum, s) => sum + s.minutes, 0);

    if (!timerState.running && timerState.remainingSec === timerState.totalSec) {
      timerState.totalSec = getModeDuration(state, timerState.mode);
      timerState.remainingSec = timerState.totalSec;
    }

    container.innerHTML = `
      <div class="timer-layout">
        <div class="card timer-card">
          <div class="mode-pills" role="tablist" aria-label="Timer mode">
            <button type="button" class="mode-pill ${timerState.mode === "focus" ? "active" : ""}" data-mode="focus">Focus (${state.settings.focusMinutes}m)</button>
            <button type="button" class="mode-pill ${timerState.mode === "short" ? "active" : ""}" data-mode="short">Short Break (${state.settings.shortBreakMinutes}m)</button>
            <button type="button" class="mode-pill ${timerState.mode === "long" ? "active" : ""}" data-mode="long">Long Break (${state.settings.longBreakMinutes}m)</button>
          </div>

          <div class="timer-ring-wrap">
            <svg class="timer-ring-svg" viewBox="0 0 248 248" aria-hidden="true">
              <circle class="timer-ring-track" cx="124" cy="124" r="${RADIUS}" />
              <circle
                id="timerRingProgress"
                class="timer-ring-progress ${timerState.mode !== "focus" ? "break-mode" : ""}"
                cx="124" cy="124" r="${RADIUS}"
                stroke-dasharray="${CIRCUMFERENCE}"
                stroke-dashoffset="0"
              />
            </svg>
            <div class="timer-center">
              <div class="timer-display" id="timerDisplay">${formatClock(timerState.remainingSec)}</div>
              <div class="timer-status" id="timerStatus">Deep Focus</div>
            </div>
          </div>

          <div class="timer-task-picker">
            <label for="timerTaskSelect" class="sr-only">Link task</label>
            <select class="select" id="timerTaskSelect">
              <option value="">General focus session</option>
              ${pendingTasks
                .map(
                  (t) =>
                    `<option value="${escapeHTML(t.id)}" ${timerState.linkedTaskId === t.id ? "selected" : ""}>${escapeHTML(t.title)}</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="timer-controls">
            <button class="btn btn-secondary btn-lg" type="button" id="timerResetBtn">Reset</button>
            <button class="btn btn-primary btn-lg" type="button" id="timerStartBtn" style="min-width:130px">Start</button>
            <button class="btn btn-soft btn-lg" type="button" id="timerCompleteBtn" title="Finish and log now">Complete</button>
          </div>

          <p class="timer-hint">Press <kbd class="nav-kbd" style="margin:0">Space</kbd> to start/pause · Tab title updates live while running.</p>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Sessions</h3>
              <p class="card-subtitle">${formatMinutes(todayTotal)} focused today (${todaySessions.length} ${todaySessions.length === 1 ? "session" : "sessions"})</p>
            </div>
          </div>

          ${
            state.sessions.length === 0
              ? `<div class="empty-state">
                  <h3>No focus sessions yet</h3>
                  <p>Complete a Pomodoro cycle to start tracking your study momentum.</p>
                </div>`
              : `<div class="session-list">
                  ${state.sessions
                    .slice(0, 12)
                    .map((ses) => {
                      const sub = getSubject(state, ses.subjectId);
                      return `
                        <div class="session-item">
                          <div class="session-info">
                            <strong>${escapeHTML(ses.label || "Focus session")}</strong>
                            <span>${sub ? escapeHTML(sub.name) : "General"} · ${escapeHTML(formatDisplayDate(ses.date))}</span>
                          </div>
                          <span class="session-mins">${ses.minutes}m</span>
                        </div>
                      `;
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `;

    syncVisuals();

    container.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setMode(btn.dataset.mode);
        render(container, state);
      });
    });

    container.querySelector("#timerTaskSelect").addEventListener("change", (e) => {
      setLinkedTask(e.target.value);
    });

    container.querySelector("#timerStartBtn").addEventListener("click", toggleRun);
    container.querySelector("#timerResetBtn").addEventListener("click", reset);
    container.querySelector("#timerCompleteBtn").addEventListener("click", () => completeCycle(false));
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.timer = { render, toggleRun, setLinkedTask, syncSettings };
})();
