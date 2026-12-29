# StudyFlow

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0f766e?style=flat-square&logo=github)](https://nextlabib.github.io/StudyFlow/)
[![License: MIT](https://img.shields.io/badge/License-MIT-4338ca?style=flat-square)](LICENSE)

> **Live App:** [https://nextlabib.github.io/StudyFlow/](https://nextlabib.github.io/StudyFlow/)

A clean, zero-dependency **Student Study Planner, Pomodoro Focus Timer, Flashcard Deck & Progress Analytics** workspace built with pure **HTML5, CSS3, and Vanilla JavaScript**.

Works straight from the browser (`index.html`), persists everything privately in `localStorage`, and deploys effortlessly to **GitHub Pages**.

---

## Features

- **Overview Dashboard**: Live KPI cards (Today's Focus, Tasks Completed, Study Streak, Cards Mastered), Daily Goal progress bar, priority Up Next queue, and `+15m Quick Log`.
- **Subject Manager**: Create, edit, and delete color-coded courses linked across tasks, focus sessions, and flashcards.
- **Task Manager**: Full CRUD with priority tags (`high` / `medium` / `low`), due dates, overdue detection, live search, status filter tabs, subject filtering, sorting, and one-click jump into the Focus Timer.
- **Pomodoro Focus Timer**: Circular SVG progress ring with Focus, Short Break, and Long Break modes, task linking, live countdown in the browser tab title, optional Web Audio completion chime, and automatic session history logging.
- **Interactive Flashcards**: Deck filtering (All / Due / by subject), 3D flip animation, active recall rating (`Again`, `Good`, `Easy`) with next-review scheduling, and card management.
- **Study Analytics**: Pure SVG 7-day focus minutes bar chart with goal reference line, subject time distribution donut chart, weekly highlights, and a 28-day consistency heatmap.
- **Themes, Shortcuts & Backup**: Light & Dark mode, customizable durations/daily goal, keyboard shortcuts, JSON backup/restore, CSV task export, and demo data reset.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `1` – `6` | Switch views (Dashboard → Settings) |
| `N` | Open New Task modal |
| `T` | Toggle Light / Dark theme |
| `/` | Jump to Tasks and focus search |
| `Space` | Start/Pause timer (in Timer) or flip card (in Flashcards) |
| `Esc` | Close active modal |

---

## Project Structure

```text
studyflow/
├── assets/
│   └── favicon.svg
├── css/
│   ├── tokens.css        # Design tokens & light/dark theme palettes
│   ├── base.css          # Reset, typography & responsive app shell
│   └── components.css    # Cards, forms, modals, timer ring, flashcards & charts
├── js/
│   ├── storage.js        # localStorage persistence & realistic seed data
│   ├── utils.js          # Escaping, dates, toasts, modals, CSV export & chimes
│   ├── dashboard.js      # KPIs, goal banner & subject manager
│   ├── tasks.js          # Task CRUD, search, filters & sorting
│   ├── timer.js          # Pomodoro countdown engine & session log
│   ├── flashcards.js     # 3D flip cards & confidence review tracking
│   ├── analytics.js      # SVG bar chart, donut chart & 28-day heatmap
│   └── app.js            # View router, shortcuts, settings & JSON backup
├── index.html
├── LICENSE
└── README.md
```

---

## Running Locally

No build tools or `npm install` needed:

1. Clone or download this repository.
2. Open `index.html` directly in any modern browser (or use VS Code Live Server).

---

## Deploying to GitHub Pages

1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose `main` and `/ (root)`, then click **Save**.
5. Your live StudyFlow app will be published at `https://<your-username>.github.io/<repo-name>/`.

---

## Author

Developed by **[AL LABIB](https://github.com/nextlabib)**.

---

## License

Licensed under the [MIT License](LICENSE).
