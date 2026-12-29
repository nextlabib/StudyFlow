/* StudyFlow Shared UI Utilities — Escaping, Dates, Toasts, Modals, CSV, Audio */
(function () {
  "use strict";

  const SUBJECT_COLORS = [
    "#0f766e",
    "#4338ca",
    "#b45309",
    "#be123c",
    "#0369a1",
    "#6d28d9",
    "#15803d",
    "#c2410c",
  ];

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function todayISO() {
    return StudyFlow.storage.toISODate(new Date());
  }

  function formatDisplayDate(iso) {
    if (!iso) return "No due date";
    const today = todayISO();
    if (iso === today) return "Today";
    if (iso === StudyFlow.storage.offsetDate(1)) return "Tomorrow";
    if (iso === StudyFlow.storage.offsetDate(-1)) return "Yesterday";
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3) return iso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatGreeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  }

  function formatFullToday() {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }

  function formatMinutes(total) {
    const mins = Math.max(0, Math.round(total));
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }

  function getSubject(state, subjectId) {
    return state.subjects.find((s) => s.id === subjectId) || null;
  }

  function isOverdue(task) {
    return !task.completed && Boolean(task.dueDate) && task.dueDate < todayISO();
  }

  function calculateStreak(sessions) {
    const activeDays = new Set(sessions.map((s) => s.date));
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);

    // Allow streak to continue if user hasn't studied yet today but studied yesterday
    if (!activeDays.has(StudyFlow.storage.toISODate(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (activeDays.has(StudyFlow.storage.toISODate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function showToast(message, type = "default") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast ${type !== "default" ? `toast-${type}` : ""}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "opacity 180ms ease, transform 180ms ease";
      setTimeout(() => el.remove(), 200);
    }, 2800);
  }

  function openModal({ title, bodyHTML, onMount }) {
    const backdrop = document.getElementById("modalBackdrop");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    if (!backdrop || !titleEl || !bodyEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHTML;
    backdrop.hidden = false;

    if (typeof onMount === "function") {
      onMount(bodyEl);
    }

    const firstInput = bodyEl.querySelector("input, textarea, select, button");
    if (firstInput) setTimeout(() => firstInput.focus(), 40);
  }

  function closeModal() {
    const backdrop = document.getElementById("modalBackdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function downloadFile(filename, content, mimeType = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function csvCell(value) {
    const s = String(value ?? "").replace(/"/g, '""');
    return `"${s}"`;
  }

  function exportTasksCSV(state) {
    const header = ["Title", "Subject", "Priority", "Due Date", "Status", "Notes"];
    const rows = state.tasks.map((t) => {
      const sub = getSubject(state, t.subjectId);
      return [
        t.title,
        sub ? sub.name : "General",
        t.priority,
        t.dueDate || "",
        t.completed ? "Completed" : isOverdue(t) ? "Overdue" : "Pending",
        t.notes || "",
      ]
        .map(csvCell)
        .join(",");
    });
    const csv = [header.join(","), ...rows].join("\r\n");
    downloadFile(`studyflow-tasks-${todayISO()}.csv`, csv, "text/csv;charset=utf-8");
  }

  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
      setTimeout(() => ctx.close(), 1200);
    } catch {
      // Ignore audio failures when autoplay is restricted
    }
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.utils = {
    SUBJECT_COLORS,
    uid,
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
    openModal,
    closeModal,
    downloadFile,
    exportTasksCSV,
    playChime,
  };
})();
