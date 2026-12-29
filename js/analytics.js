/* StudyFlow Analytics — SVG 7-Day Focus Bar Chart, Subject Donut & 28-Day Heatmap */
(function () {
  "use strict";

  function buildWeeklyBarSVG(days, goalMinutes) {
    const W = 540;
    const H = 225;
    const padL = 40;
    const padR = 16;
    const padT = 20;
    const padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const maxVal = Math.max(goalMinutes, ...days.map((d) => d.minutes), 60);
    const niceMax = Math.ceil(maxVal / 30) * 30;

    const goalY = padT + chartH - (goalMinutes / niceMax) * chartH;
    const slotW = chartW / days.length;
    const barW = Math.min(42, slotW * 0.58);

    const gridLines = [0, 0.5, 1]
      .map((frac) => {
        const val = Math.round(niceMax * frac);
        const y = padT + chartH - frac * chartH;
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${frac === 0 ? "" : "3 4"}" />
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)" font-family="var(--font-mono)">${val}</text>
        `;
      })
      .join("");

    const bars = days
      .map((d, i) => {
        const h = Math.max(d.minutes > 0 ? 4 : 0, (d.minutes / niceMax) * chartH);
        const x = padL + i * slotW + (slotW - barW) / 2;
        const y = padT + chartH - h;
        const fill = d.isToday ? "var(--accent)" : d.minutes >= goalMinutes ? "var(--success)" : "color-mix(in srgb, var(--accent) 55%, var(--border))";
        return `
          <g>
            <title>${d.fullLabel}: ${d.minutes} min</title>
            <rect class="bar-rect" x="${x}" y="${y}" width="${barW}" height="${h}" rx="7" fill="${fill}" />
            ${d.minutes > 0 ? `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-secondary)" font-family="var(--font-mono)">${d.minutes}m</text>` : ""}
            <text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" font-size="11.5" font-weight="${d.isToday ? "700" : "500"}" fill="${d.isToday ? "var(--text)" : "var(--text-muted)"}">${d.label}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg class="bar-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="7-day focus minutes bar chart">
        ${gridLines}
        <line x1="${padL}" y1="${goalY}" x2="${W - padR}" y2="${goalY}" stroke="var(--warning)" stroke-width="1.5" stroke-dasharray="5 4" />
        <text x="${W - padR}" y="${Math.max(12, goalY - 5)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--warning)">Goal ${goalMinutes}m</text>
        ${bars}
      </svg>
    `;
  }

  function buildDonutSVG(items, total) {
    const { escapeHTML, formatMinutes } = StudyFlow.utils;
    const r = 60;
    const c = 2 * Math.PI * r;
    if (total === 0 || items.length === 0) {
      return `
        <svg class="donut-svg" viewBox="0 0 160 160" role="img" aria-label="No subject data yet">
          <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="20" />
          <text x="80" y="85" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-muted)">0m</text>
        </svg>
      `;
    }

    let offset = 0;
    const segments = items
      .map((item) => {
        const len = (item.minutes / total) * c;
        const dash = `${len} ${c - len}`;
        const seg = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${escapeHTML(item.color)}" stroke-width="20"
          stroke-dasharray="${dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)">
          <title>${escapeHTML(item.name)}: ${item.minutes}m (${item.pct}%)</title>
        </circle>`;
        offset += len;
        return seg;
      })
      .join("");

    return `
      <svg class="donut-svg" viewBox="0 0 160 160" role="img" aria-label="Study time breakdown by subject">
        ${segments}
        <text x="80" y="77" text-anchor="middle" font-size="18" font-weight="800" fill="var(--text)" font-family="var(--font-mono)">${formatMinutes(total)}</text>
        <text x="80" y="95" text-anchor="middle" font-size="11" fill="var(--text-muted)">Total focus</text>
      </svg>
    `;
  }

  function render(container, state) {
    const { escapeHTML, formatMinutes, calculateStreak, todayISO } = StudyFlow.utils;
    const { offsetDate } = StudyFlow.storage;
    const goalMinutes = Math.max(15, Number(state.settings.dailyGoalMinutes) || 120);

    // 7-day focus array
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const iso = offsetDate(-i);
      const parts = iso.split("-").map(Number);
      const dt = new Date(parts[0], parts[1] - 1, parts[2]);
      const mins = state.sessions
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.minutes, 0);
      days.push({
        iso,
        label: i === 0 ? "Today" : dt.toLocaleDateString(undefined, { weekday: "short" }),
        fullLabel: dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
        minutes: mins,
        isToday: i === 0,
      });
    }

    const weekTotal = days.reduce((sum, d) => sum + d.minutes, 0);
    const weekAvg = Math.round(weekTotal / 7);
    const bestDay = [...days].sort((a, b) => b.minutes - a.minutes)[0];
    const completedTasks = state.tasks.filter((t) => t.completed).length;
    const completionRate = state.tasks.length > 0 ? Math.round((completedTasks / state.tasks.length) * 100) : 0;
    const streak = calculateStreak(state.sessions);

    // Subject breakdown
    const subjectTotals = new Map();
    state.sessions.forEach((ses) => {
      const key = ses.subjectId || "__general";
      subjectTotals.set(key, (subjectTotals.get(key) || 0) + ses.minutes);
    });
    const totalAllMinutes = state.sessions.reduce((sum, s) => sum + s.minutes, 0);

    const breakdown = Array.from(subjectTotals.entries())
      .map(([id, minutes]) => {
        const sub = state.subjects.find((s) => s.id === id);
        return {
          name: sub ? sub.name : "General",
          color: sub ? sub.color : "#64748b",
          minutes,
          pct: totalAllMinutes > 0 ? Math.round((minutes / totalAllMinutes) * 100) : 0,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    // 28-day heatmap
    const heatCells = [];
    for (let i = 27; i >= 0; i--) {
      const iso = offsetDate(-i);
      const mins = state.sessions
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.minutes, 0);
      let lvl = 0;
      if (mins >= 90) lvl = 4;
      else if (mins >= 60) lvl = 3;
      else if (mins >= 30) lvl = 2;
      else if (mins > 0) lvl = 1;
      heatCells.push({
        iso,
        mins,
        lvl,
        isToday: iso === todayISO(),
      });
    }

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Last 7 Days</span></div>
          <div class="kpi-value">${formatMinutes(weekTotal)}</div>
          <div class="kpi-meta">Avg ${formatMinutes(weekAvg)} / day</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Best Day</span></div>
          <div class="kpi-value">${formatMinutes(bestDay.minutes)}</div>
          <div class="kpi-meta">${escapeHTML(bestDay.fullLabel)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Task Completion</span></div>
          <div class="kpi-value">${completionRate}%</div>
          <div class="kpi-meta">${completedTasks} of ${state.tasks.length} tasks done</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Current Streak</span></div>
          <div class="kpi-value">${streak} ${streak === 1 ? "day" : "days"}</div>
          <div class="kpi-meta">${totalAllMinutes > 0 ? `${formatMinutes(totalAllMinutes)} lifetime focus` : "Log a session to begin"}</div>
        </div>
      </div>

      <div class="analytics-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Weekly Focus Trend</h3>
              <p class="card-subtitle">Daily minutes vs. your ${goalMinutes}m target</p>
            </div>
          </div>
          <div class="chart-wrap">${buildWeeklyBarSVG(days, goalMinutes)}</div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Time by Subject</h3>
              <p class="card-subtitle">All-time logged distribution</p>
            </div>
          </div>
          <div class="donut-layout">
            ${buildDonutSVG(breakdown, totalAllMinutes)}
            <div class="legend-list">
              ${
                breakdown.length === 0
                  ? `<p class="muted" style="font-size:13px">No focus sessions logged yet.</p>`
                  : breakdown
                      .map(
                        (item) => `
                        <div class="legend-item">
                          <div class="legend-left">
                            <span class="subject-dot" style="background:${escapeHTML(item.color)}"></span>
                            <span class="legend-name">${escapeHTML(item.name)}</span>
                          </div>
                          <span class="legend-val">${item.pct}% · ${formatMinutes(item.minutes)}</span>
                        </div>
                      `
                      )
                      .join("")
              }
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">28-Day Consistency Heatmap</h3>
            <p class="card-subtitle">Hover any square to inspect daily study minutes</p>
          </div>
        </div>
        <div class="heatmap-grid">
          ${heatCells
            .map(
              (cell) => `
              <div class="heatmap-cell ${cell.lvl ? `lvl-${cell.lvl}` : ""}"
                title="${escapeHTML(cell.iso)}: ${cell.mins} min${cell.isToday ? " (Today)" : ""}"
                style="${cell.isToday ? "outline:2px solid var(--accent);outline-offset:1px;" : ""}">
              </div>
            `
            )
            .join("")}
        </div>
        <div class="heatmap-legend">
          <span>Less</span>
          <span class="heatmap-swatch" style="background:var(--bg-subtle);border:1px solid var(--border)"></span>
          <span class="heatmap-swatch heatmap-cell lvl-1"></span>
          <span class="heatmap-swatch heatmap-cell lvl-2"></span>
          <span class="heatmap-swatch heatmap-cell lvl-3"></span>
          <span class="heatmap-swatch heatmap-cell lvl-4"></span>
          <span>More</span>
        </div>
      </div>
    `;
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.analytics = { render };
})();
