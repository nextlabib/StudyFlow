/* StudyFlow App Controller — View Routing, Settings, Shortcuts & Data Backup */
(function () {
  "use strict";

  const VIEW_META = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Track your daily momentum and upcoming deadlines.",
    },
    tasks: {
      title: "Tasks",
      subtitle: "Organize assignments with priorities, filters, and due dates.",
    },
    timer: {
      title: "Focus Timer",
      subtitle: "Stay locked in with Pomodoro blocks and live session logging.",
    },
    flashcards: {
      title: "Flashcards",
      subtitle: "Review key concepts with active recall and confidence ratings.",
    },
    analytics: {
      title: "Analytics",
      subtitle: "Spot study trends across subjects, weeks, and streaks.",
    },
    settings: {
      title: "Settings",
      subtitle: "Customize goals, timer durations, theme, and local backups.",
    },
  };

  let state = null;
  let currentView = "dashboard";

  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    if (state) state.settings.theme = t;
  }

  function updateNavBadges() {
    const pendingTasks = state.tasks.filter((t) => !t.completed).length;
    const dueCards = state.flashcards.filter(
      (c) => c.status !== "mastered" || !c.nextReview || c.nextReview <= StudyFlow.utils.todayISO()
    ).length;
    const streak = StudyFlow.utils.calculateStreak(state.sessions);

    const taskBadge = document.getElementById("navTaskBadge");
    if (taskBadge) {
      taskBadge.textContent = String(pendingTasks);
      taskBadge.hidden = pendingTasks === 0;
    }

    const cardBadge = document.getElementById("navCardBadge");
    if (cardBadge) {
      cardBadge.textContent = String(dueCards);
      cardBadge.hidden = dueCards === 0;
    }

    const streakVal = document.getElementById("sidebarStreakValue");
    if (streakVal) {
      streakVal.textContent = `${streak} ${streak === 1 ? "day" : "days"}`;
    }
  }

  function renderSettings(container) {
    const { showToast, downloadFile, exportTasksCSV, todayISO } = StudyFlow.utils;
    const s = state.settings;

    container.innerHTML = `
      <div class="settings-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Study Goals &amp; Timer</h3>
              <p class="card-subtitle">Tune your daily target and Pomodoro durations</p>
            </div>
          </div>
          <form id="settingsForm" class="form-grid">
            <div class="form-group">
              <label for="setDailyGoal">Daily focus goal (minutes)</label>
              <input class="input" id="setDailyGoal" type="number" min="15" max="720" step="5" value="${Number(s.dailyGoalMinutes) || 120}" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="setFocusMins">Focus block (min)</label>
                <input class="input" id="setFocusMins" type="number" min="1" max="120" value="${Number(s.focusMinutes) || 25}" required />
              </div>
              <div class="form-group">
                <label for="setShortBreak">Short break (min)</label>
                <input class="input" id="setShortBreak" type="number" min="1" max="45" value="${Number(s.shortBreakMinutes) || 5}" required />
              </div>
            </div>
            <div class="form-group">
              <label for="setLongBreak">Long break (min)</label>
              <input class="input" id="setLongBreak" type="number" min="1" max="60" value="${Number(s.longBreakMinutes) || 15}" required />
            </div>
            <div>
              <button class="btn btn-primary" type="submit">Save Preferences</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Appearance &amp; Feedback</h3>
              <p class="card-subtitle">Personalize how StudyFlow looks and sounds</p>
            </div>
          </div>

          <div class="setting-toggle-row">
            <div>
              <strong>Theme Mode</strong>
              <span>Currently using ${s.theme === "dark" ? "Dark" : "Light"} theme</span>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" id="settingsThemeBtn">
              Switch to ${s.theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>

          <div class="setting-toggle-row">
            <div>
              <strong>Completion Chime</strong>
              <span>Play a gentle sound when a timer finishes</span>
            </div>
            <button class="btn ${s.soundEnabled ? "btn-soft" : "btn-secondary"} btn-sm" type="button" id="settingsSoundBtn">
              ${s.soundEnabled ? "Sound On" : "Muted"}
            </button>
          </div>

          <div class="setting-toggle-row">
            <div>
              <strong>Keyboard Shortcuts</strong>
              <span>1–6 switch views · N new task · T theme · / search</span>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" id="testChimeBtn">Test Chime</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Backup &amp; Export</h3>
              <p class="card-subtitle">Everything stays private in your browser's localStorage</p>
            </div>
          </div>
          <div class="button-row">
            <button class="btn btn-secondary" type="button" id="exportJsonBtn">Export JSON Backup</button>
            <button class="btn btn-secondary" type="button" id="exportCsvBtn">Export Tasks (CSV)</button>
            <label class="btn btn-soft" style="cursor:pointer">
              Import JSON
              <input type="file" id="importJsonInput" accept="application/json" hidden />
            </label>
          </div>
          <p class="muted" style="font-size:12px;margin-top:12px">
            Stored locally: ${state.subjects.length} subjects · ${state.tasks.length} tasks · ${state.flashcards.length} flashcards · ${state.sessions.length} sessions.
          </p>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Reset Workspace</h3>
              <p class="card-subtitle">Restore sample data or start completely fresh</p>
            </div>
          </div>
          <div class="button-row">
            <button class="btn btn-secondary" type="button" id="loadDemoBtn">Load Demo Data</button>
            <button class="btn btn-danger" type="button" id="clearAllBtn">Clear All Data</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.settings.dailyGoalMinutes = Math.max(15, Math.min(720, Number(container.querySelector("#setDailyGoal").value) || 120));
      state.settings.focusMinutes = Math.max(1, Math.min(120, Number(container.querySelector("#setFocusMins").value) || 25));
      state.settings.shortBreakMinutes = Math.max(1, Math.min(45, Number(container.querySelector("#setShortBreak").value) || 5));
      state.settings.longBreakMinutes = Math.max(1, Math.min(60, Number(container.querySelector("#setLongBreak").value) || 15));
      persist();
      StudyFlow.timer.syncSettings();
      showToast("Preferences saved", "success");
    });

    container.querySelector("#settingsThemeBtn").addEventListener("click", () => {
      toggleTheme();
      renderSettings(container);
    });

    container.querySelector("#settingsSoundBtn").addEventListener("click", () => {
      state.settings.soundEnabled = !state.settings.soundEnabled;
      persist();
      renderSettings(container);
    });

    container.querySelector("#testChimeBtn").addEventListener("click", () => {
      StudyFlow.utils.playChime();
    });

    container.querySelector("#exportJsonBtn").addEventListener("click", () => {
      downloadFile(
        `studyflow-backup-${todayISO()}.json`,
        JSON.stringify(state, null, 2),
        "application/json"
      );
      showToast("JSON backup downloaded", "success");
    });

    container.querySelector("#exportCsvBtn").addEventListener("click", () => {
      exportTasksCSV(state);
      showToast("Tasks CSV exported", "success");
    });

    container.querySelector("#importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!StudyFlow.storage.validateState(parsed)) {
            showToast("Invalid StudyFlow backup file", "error");
            return;
          }
          state = parsed;
          applyTheme(state.settings.theme);
          persist();
          StudyFlow.timer.syncSettings();
          showToast("Backup imported successfully!", "success");
          renderCurrent();
        } catch {
          showToast("Could not parse JSON file", "error");
        }
      };
      reader.readAsText(file);
    });

    container.querySelector("#loadDemoBtn").addEventListener("click", () => {
      if (!window.confirm("Replace current data with StudyFlow demo data?")) return;
      const theme = state.settings.theme;
      state = StudyFlow.storage.createSeedState();
      state.settings.theme = theme;
      persist();
      StudyFlow.timer.syncSettings();
      showToast("Demo data loaded", "success");
      renderCurrent();
    });

    container.querySelector("#clearAllBtn").addEventListener("click", () => {
      if (!window.confirm("Permanently delete all subjects, tasks, flashcards, and sessions?")) return;
      const theme = state.settings.theme;
      state = StudyFlow.storage.createEmptyState();
      state.settings.theme = theme;
      persist();
      StudyFlow.timer.syncSettings();
      showToast("Workspace cleared");
      renderCurrent();
    });
  }

  function renderCurrent() {
    updateNavBadges();
    const container = document.getElementById(`view-${currentView}`);
    if (!container) return;

    if (currentView === "dashboard") StudyFlow.dashboard.render(container, state);
    else if (currentView === "tasks") StudyFlow.tasks.render(container, state);
    else if (currentView === "timer") StudyFlow.timer.render(container, state);
    else if (currentView === "flashcards") StudyFlow.flashcards.render(container, state);
    else if (currentView === "analytics") StudyFlow.analytics.render(container, state);
    else if (currentView === "settings") renderSettings(container);
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) return;
    currentView = viewName;

    document.querySelectorAll(".view").forEach((el) => {
      el.classList.toggle("active", el.id === `view-${viewName}`);
    });
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    const titleEl = document.getElementById("pageTitle");
    const subEl = document.getElementById("pageSubtitle");
    if (titleEl) titleEl.textContent = VIEW_META[viewName].title;
    if (subEl) subEl.textContent = VIEW_META[viewName].subtitle;

    renderCurrent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleTheme() {
    const next = state.settings.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    persist();
  }

  function persist() {
    StudyFlow.storage.saveState(state);
    updateNavBadges();
  }

  function getState() {
    return state;
  }

  function bindGlobalEvents() {
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.getElementById("themeToggleBtn")?.addEventListener("click", toggleTheme);
    document.getElementById("mobileSettingsBtn")?.addEventListener("click", () => switchView("settings"));
    document.getElementById("quickAddTaskBtn")?.addEventListener("click", () => StudyFlow.tasks.openTaskModal());

    document.getElementById("modalCloseBtn")?.addEventListener("click", StudyFlow.utils.closeModal);
    document.getElementById("modalBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") StudyFlow.utils.closeModal();
    });

    document.addEventListener("keydown", (e) => {
      const tag = e.target.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target.isContentEditable;

      if (e.key === "Escape") {
        StudyFlow.utils.closeModal();
        return;
      }

      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

      const modalOpen = !document.getElementById("modalBackdrop")?.hidden;
      if (modalOpen) return;

      if (e.key === "1") switchView("dashboard");
      else if (e.key === "2") switchView("tasks");
      else if (e.key === "3") switchView("timer");
      else if (e.key === "4") switchView("flashcards");
      else if (e.key === "5") switchView("analytics");
      else if (e.key === "6") switchView("settings");
      else if (e.key.toLowerCase() === "n") StudyFlow.tasks.openTaskModal();
      else if (e.key.toLowerCase() === "t") {
        toggleTheme();
        if (currentView === "settings") renderCurrent();
      } else if (e.key === "/") {
        e.preventDefault();
        switchView("tasks");
        setTimeout(() => StudyFlow.tasks.focusSearch(), 40);
      } else if (e.key === " ") {
        if (tag === "BUTTON" || tag === "A") return;
        if (currentView === "timer") {
          e.preventDefault();
          StudyFlow.timer.toggleRun();
        } else if (currentView === "flashcards") {
          e.preventDefault();
          StudyFlow.flashcards.flipActiveCard();
        }
      }
    });
  }

  function init() {
    state = StudyFlow.storage.loadState();
    applyTheme(state.settings.theme);
    StudyFlow.timer.syncSettings();
    bindGlobalEvents();
    switchView("dashboard");
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.app = { init, getState, persist, switchView, renderCurrent, updateNavBadges };

  document.addEventListener("DOMContentLoaded", init);
})();
