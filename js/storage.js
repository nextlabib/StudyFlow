/* StudyFlow Storage Layer — localStorage Persistence & Realistic Seed Data */
(function () {
  "use strict";

  const STORAGE_KEY = "studyflow_state_v1";

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function offsetDate(days) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }

  function createSeedState() {
    const subjects = [
      { id: "sub_dsa", name: "Data Structures", color: "#0f766e" },
      { id: "sub_web", name: "Web Engineering", color: "#4338ca" },
      { id: "sub_math", name: "Discrete Math", color: "#b45309" },
      { id: "sub_db", name: "Database Systems", color: "#be123c" },
    ];

    const tasks = [
      {
        id: "tsk_1",
        title: "Solve 5 binary tree traversal problems",
        notes: "Focus on iterative inorder and level-order BFS patterns.",
        subjectId: "sub_dsa",
        priority: "high",
        dueDate: offsetDate(0),
        completed: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "tsk_2",
        title: "Finish responsive CSS grid lab",
        notes: "Verify layout at 375px mobile and 1280px desktop breakpoints.",
        subjectId: "sub_web",
        priority: "medium",
        dueDate: offsetDate(0),
        completed: true,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
      {
        id: "tsk_3",
        title: "Review graph coloring & pigeonhole proofs",
        notes: "Highlight edge cases from lecture slides 8–12.",
        subjectId: "sub_math",
        priority: "high",
        dueDate: offsetDate(-1),
        completed: false,
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      },
      {
        id: "tsk_4",
        title: "Practice SQL joins and window functions",
        notes: "Write queries using RANK() and partitioned aggregates.",
        subjectId: "sub_db",
        priority: "medium",
        dueDate: offsetDate(1),
        completed: false,
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      },
      {
        id: "tsk_5",
        title: "Read chapter on REST API caching headers",
        notes: "Compare ETag, Cache-Control, and stale-while-revalidate.",
        subjectId: "sub_web",
        priority: "low",
        dueDate: offsetDate(3),
        completed: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "tsk_6",
        title: "Normalize sample e-commerce schema to 3NF",
        notes: "Document functional dependencies for orders and line items.",
        subjectId: "sub_db",
        priority: "medium",
        dueDate: offsetDate(0),
        completed: true,
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
    ];

    const flashcards = [
      {
        id: "fc_1",
        subjectId: "sub_dsa",
        question: "What is the time complexity of searching in a balanced BST?",
        answer: "O(log n), because each comparison discards roughly half of the remaining subtree.",
        status: "mastered",
        reviews: 4,
        nextReview: offsetDate(2),
      },
      {
        id: "fc_2",
        subjectId: "sub_dsa",
        question: "When should you prefer BFS over DFS on an unweighted graph?",
        answer: "When finding the shortest path (minimum number of edges) from a source node.",
        status: "learning",
        reviews: 2,
        nextReview: offsetDate(0),
      },
      {
        id: "fc_3",
        subjectId: "sub_web",
        question: "What does the defer attribute do on a <script> tag?",
        answer: "Downloads the script in parallel with HTML parsing and executes it in order after parsing completes.",
        status: "mastered",
        reviews: 5,
        nextReview: offsetDate(3),
      },
      {
        id: "fc_4",
        subjectId: "sub_web",
        question: "Difference between localStorage and sessionStorage?",
        answer: "localStorage persists across browser restarts; sessionStorage clears when the tab closes.",
        status: "learning",
        reviews: 1,
        nextReview: offsetDate(0),
      },
      {
        id: "fc_5",
        subjectId: "sub_db",
        question: "What are the four ACID properties of a database transaction?",
        answer: "Atomicity, Consistency, Isolation, and Durability.",
        status: "learning",
        reviews: 2,
        nextReview: offsetDate(0),
      },
      {
        id: "fc_6",
        subjectId: "sub_math",
        question: "State the Pigeonhole Principle.",
        answer: "If n items are placed into m containers and n > m, at least one container holds more than one item.",
        status: "mastered",
        reviews: 3,
        nextReview: offsetDate(1),
      },
    ];

    const sessionTemplates = [
      { daysAgo: 0, minutes: 25, subjectId: "sub_dsa", label: "Binary tree traversals" },
      { daysAgo: 0, minutes: 25, subjectId: "sub_web", label: "CSS Grid lab polish" },
      { daysAgo: 1, minutes: 50, subjectId: "sub_db", label: "SQL window functions" },
      { daysAgo: 1, minutes: 25, subjectId: "sub_math", label: "Graph proofs" },
      { daysAgo: 2, minutes: 75, subjectId: "sub_dsa", label: "Recursion practice" },
      { daysAgo: 3, minutes: 45, subjectId: "sub_web", label: "DOM events review" },
      { daysAgo: 4, minutes: 60, subjectId: "sub_math", label: "Induction exercises" },
      { daysAgo: 5, minutes: 25, subjectId: "sub_db", label: "ER diagram notes" },
      { daysAgo: 6, minutes: 50, subjectId: "sub_dsa", label: "Stacks & queues" },
      { daysAgo: 8, minutes: 40, subjectId: "sub_web", label: "Semantic HTML audit" },
      { daysAgo: 10, minutes: 55, subjectId: "sub_db", label: "Indexing chapter" },
      { daysAgo: 12, minutes: 30, subjectId: "sub_math", label: "Set theory drills" },
      { daysAgo: 14, minutes: 70, subjectId: "sub_dsa", label: "Sorting complexity" },
      { daysAgo: 16, minutes: 45, subjectId: "sub_web", label: "Fetch API lab" },
      { daysAgo: 19, minutes: 35, subjectId: "sub_db", label: "Normalization drill" },
      { daysAgo: 22, minutes: 60, subjectId: "sub_math", label: "Combinatorics set" },
    ];

    const sessions = sessionTemplates.map((s, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - s.daysAgo);
      d.setHours(9 + (idx % 9), (idx * 17) % 60, 0, 0);
      return {
        id: `ses_${idx + 1}`,
        date: toISODate(d),
        completedAt: d.toISOString(),
        minutes: s.minutes,
        subjectId: s.subjectId,
        label: s.label,
      };
    });

    return {
      version: 1,
      settings: {
        theme: "light",
        dailyGoalMinutes: 120,
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        soundEnabled: true,
      },
      subjects,
      tasks,
      flashcards,
      sessions,
    };
  }

  function createEmptyState() {
    return {
      version: 1,
      settings: {
        theme: "light",
        dailyGoalMinutes: 120,
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        soundEnabled: true,
      },
      subjects: [],
      tasks: [],
      flashcards: [],
      sessions: [],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        saveState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      return validateState(parsed) ? parsed : createSeedState();
    } catch (err) {
      console.warn("StudyFlow: failed to load state, using seed data.", err);
      return createSeedState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn("StudyFlow: failed to persist state.", err);
      return false;
    }
  }

  function validateState(data) {
    return (
      data &&
      typeof data === "object" &&
      data.settings &&
      typeof data.settings === "object" &&
      Array.isArray(data.subjects) &&
      Array.isArray(data.tasks) &&
      Array.isArray(data.flashcards) &&
      Array.isArray(data.sessions)
    );
  }

  window.StudyFlow = window.StudyFlow || {};
  window.StudyFlow.storage = {
    STORAGE_KEY,
    toISODate,
    offsetDate,
    loadState,
    saveState,
    createSeedState,
    createEmptyState,
    validateState,
  };
})();
