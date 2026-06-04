/**
 * script.js — Life Dashboard
 * Self-contained: Header/Clock/Greeting, Focus Timer, Quick Links, To-Do Dashboard
 * All data persisted under localStorage key "life_dashboard"
 */

'use strict';

// ══════════════════════════════════════════════════════════════
// 1. CONSTANTS & STORAGE
// ══════════════════════════════════════════════════════════════

const STORAGE_KEY = 'life_dashboard';

/** Load the full app state from localStorage. Returns a default object if absent/corrupt. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    // Basic schema validation
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.tasks) ||
      !Array.isArray(parsed.quickLinks)
    ) {
      return defaultState();
    }
    return parsed;
  } catch (_) {
    return defaultState();
  }
}

/** Persist the full app state to localStorage. Returns { success, error? }. */
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { success: true };
  } catch (err) {
    return { success: false, error: err };
  }
}

function defaultState() {
  return {
    userName: '',
    categories: [
      { id: 'cat-work',     name: 'Work' },
      { id: 'cat-personal', name: 'Personal' },
      { id: 'cat-health',   name: 'Health' },
      { id: 'cat-learning', name: 'Learning' },
    ],
    tasks: [],
    quickLinks: [],
    filterConfig: { status: 'All', priority: 'All', sortBy: 'createdAt' },
  };
}

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ── App State (in-memory) ──────────────────────────────────────
let AppState = loadState();

// ══════════════════════════════════════════════════════════════
// 2. NOTIFICATIONS
// ══════════════════════════════════════════════════════════════

const notificationArea = document.getElementById('notification-area');

/**
 * @param {string} msg
 * @param {'info'|'success'|'warning'|'error'|'loading'} type
 * @param {number|null} duration  ms; null = manual dismiss; 0 = use default per type
 */
function showNotification(msg, type = 'info', duration = 0) {
  const el = document.createElement('div');
  el.className = `notification ${type}`;
  el.setAttribute('role', 'alert');

  const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌', loading: '⏳' };
  const defaults = { info: 3000, success: 3000, warning: null, error: null, loading: null };
  const ms = duration > 0 ? duration : defaults[type];

  el.innerHTML = `
    <span class="notif-icon" aria-hidden="true">${icons[type] || ''}</span>
    <span class="notif-msg">${msg}</span>
    <button class="notification-close" aria-label="Dismiss notification">×</button>
  `;

  el.querySelector('.notification-close').addEventListener('click', () => el.remove());
  notificationArea.appendChild(el);

  if (ms !== null) setTimeout(() => el.remove(), ms);
  return el;
}

// ══════════════════════════════════════════════════════════════
// 3. MODAL / CONFIRM PROMPT
// ══════════════════════════════════════════════════════════════

const modalOverlay  = document.getElementById('modal-overlay');
const modalContent  = document.getElementById('modal-content');

function showModal(html) {
  modalContent.innerHTML = html;
  modalOverlay.hidden = false;
  // Focus first focusable element
  const first = modalContent.querySelector('button, input, select, textarea');
  if (first) first.focus();
}

function closeModal() {
  modalOverlay.hidden = true;
  modalContent.innerHTML = '';
}

function showConfirmPrompt(message, onConfirm, onCancel) {
  showModal(`
    <p class="modal-title">Confirm</p>
    <p class="modal-message">${message}</p>
    <div class="modal-actions">
      <button class="btn btn-ghost btn-sm" id="modal-cancel">Cancel</button>
      <button class="btn btn-danger btn-sm" id="modal-confirm">Confirm</button>
    </div>
  `);
  document.getElementById('modal-confirm').addEventListener('click', () => { closeModal(); onConfirm(); });
  document.getElementById('modal-cancel').addEventListener('click',  () => { closeModal(); if (onCancel) onCancel(); });
}

// Close modal on overlay click
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
// Close modal on Escape
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalOverlay.hidden) closeModal(); });

// ══════════════════════════════════════════════════════════════
// 4. HEADER — CLOCK, DATE, GREETING, NAME
// ══════════════════════════════════════════════════════════════

const liveClock    = document.getElementById('live-clock');
const greetingText = document.getElementById('greeting-text');
const greetingName = document.getElementById('greeting-name');
const currentDate  = document.getElementById('current-date');
const btnEditName  = document.getElementById('btn-edit-name');

function getGreeting(hour) {
  if (hour >= 5  && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

function updateClock() {
  const now  = new Date();
  const h    = String(now.getHours()).padStart(2, '0');
  const m    = String(now.getMinutes()).padStart(2, '0');
  const s    = String(now.getSeconds()).padStart(2, '0');
  liveClock.textContent    = `${h}:${m}:${s}`;
  greetingText.textContent = getGreeting(now.getHours());

  const dateStr = now.toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  currentDate.textContent = dateStr;
}

function renderGreetingName() {
  const name = AppState.userName ? AppState.userName : 'Friend';
  greetingName.textContent = name;
}

function openNameEditor() {
  showModal(`
    <p class="modal-title">What's your name?</p>
    <div class="name-edit-row" style="margin-bottom:1rem">
      <input type="text" id="name-input" value="${escapeHtml(AppState.userName || '')}"
             placeholder="Your name" maxlength="50" aria-label="Your name" />
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost btn-sm" id="modal-cancel">Cancel</button>
      <button class="btn btn-primary btn-sm" id="modal-save-name">Save</button>
    </div>
  `);
  const nameInput = document.getElementById('name-input');
  nameInput.focus();
  nameInput.select();

  document.getElementById('modal-save-name').addEventListener('click', () => {
    const newName = nameInput.value.trim();
    const snapshot = { ...AppState };
    AppState.userName = newName;
    const result = saveState(AppState);
    if (!result.success) {
      AppState = { ...snapshot };
      showNotification('Failed to save name.', 'error');
    }
    renderGreetingName();
    closeModal();
  });
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
}

btnEditName.addEventListener('click', openNameEditor);

// Start the clock
updateClock();
setInterval(updateClock, 1000);
renderGreetingName();

// ══════════════════════════════════════════════════════════════
// 4b. THEME TOGGLE (Light / Dark)
// ══════════════════════════════════════════════════════════════

const THEME_KEY = 'life_dashboard_theme';
const btnThemeToggle = document.getElementById('btn-theme-toggle');

/** Apply the given theme to the document and update the button label. */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'light') {
    btnThemeToggle.textContent  = '☀️';
    btnThemeToggle.setAttribute('aria-label', 'Switch to dark mode');
    btnThemeToggle.title = 'Switch to dark mode';
  } else {
    btnThemeToggle.textContent  = '🌙';
    btnThemeToggle.setAttribute('aria-label', 'Switch to light mode');
    btnThemeToggle.title = 'Switch to light mode';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (_) {
    // Non-critical — ignore storage errors for theme preference
  }
}

// Load saved preference on startup (default: dark)
const savedTheme = (() => {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch (_) { return 'dark'; }
})();
applyTheme(savedTheme);

btnThemeToggle.addEventListener('click', toggleTheme);

// ══════════════════════════════════════════════════════════════
// 5. FOCUS TIMER
// ══════════════════════════════════════════════════════════════

const TIMER_MINUTES    = 25;
const TIMER_SECONDS    = TIMER_MINUTES * 60;

let timerTotal    = TIMER_SECONDS;
let timerLeft     = TIMER_SECONDS;
let timerInterval = null;
let timerRunning  = false;

const timerDisplay = document.getElementById('timer-display');
const btnStart     = document.getElementById('btn-timer-start');
const btnStop      = document.getElementById('btn-timer-stop');
const btnReset     = document.getElementById('btn-timer-reset');
const timerStatus  = document.getElementById('timer-status');

function formatTimer(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderTimer() {
  timerDisplay.textContent = formatTimer(timerLeft);
  timerDisplay.setAttribute('aria-label', `Timer: ${formatTimer(timerLeft)} remaining`);

  // Colour cue: red when under 5 minutes
  if (timerLeft <= 300 && timerRunning) {
    timerDisplay.style.color = 'var(--clr-error)';
  } else {
    timerDisplay.style.color = '';
  }
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerStatus.textContent = '';
  btnStart.disabled = true;
  btnStop.disabled  = false;

  timerInterval = setInterval(() => {
    timerLeft -= 1;
    renderTimer();
    if (timerLeft <= 0) {
      clearInterval(timerInterval);
      timerRunning   = false;
      timerLeft      = 0;
      btnStart.disabled = false;
      btnStop.disabled  = true;
      timerStatus.textContent = '🎉 Session complete!';
      timerDisplay.style.color = 'var(--clr-success)';
      showNotification('Focus session complete! Take a break.', 'success', 5000);
    }
  }, 1000);
}

function stopTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning      = false;
  btnStart.disabled = false;
  btnStop.disabled  = true;
  timerStatus.textContent = 'Paused';
}

function resetTimer() {
  clearInterval(timerInterval);
  timerRunning      = false;
  timerLeft         = TIMER_SECONDS;
  btnStart.disabled = false;
  btnStop.disabled  = true;
  timerStatus.textContent = '';
  timerDisplay.style.color = '';
  renderTimer();
}

btnStart.addEventListener('click', startTimer);
btnStop.addEventListener('click',  stopTimer);
btnReset.addEventListener('click', resetTimer);

renderTimer();

// ══════════════════════════════════════════════════════════════
// 6. QUICK LINKS
// ══════════════════════════════════════════════════════════════

const addLinkForm    = document.getElementById('add-link-form');
const linkNameInput  = document.getElementById('link-name-input');
const linkUrlInput   = document.getElementById('link-url-input');
const linkNameError  = document.getElementById('link-name-error');
const linkUrlError   = document.getElementById('link-url-error');
const quickLinksList = document.getElementById('quick-links-list');

function renderQuickLinks() {
  quickLinksList.innerHTML = '';
  if (AppState.quickLinks.length === 0) {
    quickLinksList.innerHTML = '<li class="no-matching-tasks">No links saved yet.</li>';
    return;
  }
  AppState.quickLinks.forEach((link) => {
    const li = document.createElement('li');
    li.className = 'quick-link-item';
    li.dataset.id = link.id;
    li.innerHTML = `
      <a href="${escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer"
         title="${escapeAttr(link.url)}">${escapeHtml(link.name)}</a>
      <button class="quick-link-delete" data-id="${escapeAttr(link.id)}"
              aria-label="Delete link ${escapeHtml(link.name)}">✕</button>
    `;
    quickLinksList.appendChild(li);
  });
}

function validateUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url.startsWith('http') ? url : 'https://' + url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (_) { return false; }
}

addLinkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  let valid = true;

  const name = linkNameInput.value.trim();
  const rawUrl = linkUrlInput.value.trim();
  const url = rawUrl.startsWith('http') ? rawUrl : 'https://' + rawUrl;

  // Validate name
  if (!name) {
    linkNameError.textContent = 'Link name is required.';
    linkNameError.hidden = false;
    valid = false;
  } else {
    linkNameError.hidden = true;
  }

  // Validate URL
  if (!validateUrl(rawUrl)) {
    linkUrlError.textContent = 'Please enter a valid URL.';
    linkUrlError.hidden = false;
    valid = false;
  } else {
    linkUrlError.hidden = true;
  }

  if (!valid) return;

  const snapshot = JSON.parse(JSON.stringify(AppState));
  const newLink = { id: generateId(), name, url };
  AppState.quickLinks.push(newLink);

  const result = saveState(AppState);
  if (!result.success) {
    AppState = snapshot;
    showNotification('Failed to save link.', 'error');
    return;
  }

  linkNameInput.value = '';
  linkUrlInput.value  = '';
  renderQuickLinks();
});

quickLinksList.addEventListener('click', (e) => {
  const btn = e.target.closest('.quick-link-delete');
  if (!btn) return;
  const id = btn.dataset.id;
  const link = AppState.quickLinks.find(l => l.id === id);
  if (!link) return;

  showConfirmPrompt(
    `Delete "<strong>${escapeHtml(link.name)}</strong>"?`,
    () => {
      const snapshot = JSON.parse(JSON.stringify(AppState));
      AppState.quickLinks = AppState.quickLinks.filter(l => l.id !== id);
      const result = saveState(AppState);
      if (!result.success) {
        AppState = snapshot;
        showNotification('Failed to delete link.', 'error');
        renderQuickLinks();
        return;
      }
      renderQuickLinks();
    }
  );
});

// ══════════════════════════════════════════════════════════════
// 7. PROGRESS TRACKER
// ══════════════════════════════════════════════════════════════

function calcProgress(tasks) {
  if (tasks.length === 0) return null;
  return Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100);
}

function calcProgressForCategory(tasks, categoryId) {
  const ct = tasks.filter(t => t.categoryId === categoryId);
  if (ct.length === 0) return null;
  return Math.round((ct.filter(t => t.completed).length / ct.length) * 100);
}

// ══════════════════════════════════════════════════════════════
// 8. FILTER ENGINE
// ══════════════════════════════════════════════════════════════

const PRIORITY_WEIGHT = { High: 0, Medium: 1, Low: 2 };

function applyFilter(tasks, filterConfig) {
  let result = tasks.filter((task) => {
    if (filterConfig.status === 'Active'    && task.completed !== false) return false;
    if (filterConfig.status === 'Completed' && task.completed !== true)  return false;
    if (filterConfig.priority !== 'All' && task.priority !== filterConfig.priority) return false;
    return true;
  });

  result = [...result];

  if (filterConfig.sortBy === 'dueDate') {
    result.sort((a, b) => {
      const aN = !a.dueDate, bN = !b.dueDate;
      if (aN && bN) return 0;
      if (aN) return 1;
      if (bN) return -1;
      return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0;
    });
  } else if (filterConfig.sortBy === 'priority') {
    result.sort((a, b) => (PRIORITY_WEIGHT[a.priority] ?? 3) - (PRIORITY_WEIGHT[b.priority] ?? 3));
  } else {
    // createdAt descending
    result.sort((a, b) => a.createdAt > b.createdAt ? -1 : a.createdAt < b.createdAt ? 1 : 0);
  }

  return result;
}

// ══════════════════════════════════════════════════════════════
// 9. OVERALL PROGRESS SUMMARY
// ══════════════════════════════════════════════════════════════

function renderOverallProgress() {
  const pct = calcProgress(AppState.tasks);
  const countEl    = document.getElementById('overall-task-count');
  const textEl     = document.getElementById('overall-progress-text');
  const barWrap    = document.getElementById('overall-progress-bar-wrap');
  const barFill    = document.getElementById('overall-progress-bar');
  const noTasks    = document.getElementById('overall-no-tasks');

  countEl.textContent = `${AppState.tasks.length} task${AppState.tasks.length !== 1 ? 's' : ''}`;

  if (pct === null) {
    textEl.textContent = '–';
    barWrap.hidden   = true;
    noTasks.hidden   = false;
    barWrap.setAttribute('aria-valuenow', '0');
  } else {
    textEl.textContent = `${pct}% complete`;
    barWrap.hidden   = false;
    noTasks.hidden   = true;
    barFill.style.width = `${pct}%`;
    barWrap.setAttribute('aria-valuenow', pct);
  }
}

// ══════════════════════════════════════════════════════════════
// 10. CATEGORY PANELS RENDERER
// ══════════════════════════════════════════════════════════════

function renderDashboard() {
  renderOverallProgress();

  const grid = document.getElementById('category-grid');
  grid.innerHTML = '';

  AppState.categories.forEach((cat) => {
    const allCatTasks = AppState.tasks.filter(t => t.categoryId === cat.id);
    const filtered    = applyFilter(allCatTasks, AppState.filterConfig);
    const pct         = calcProgressForCategory(AppState.tasks, cat.id);

    const panel = buildCategoryPanel(cat, filtered, allCatTasks.length, pct);
    grid.appendChild(panel);
  });
}

function buildCategoryPanel(category, filteredTasks, totalInCat, pct) {
  const panel = document.createElement('section');
  panel.className  = 'category-panel';
  panel.dataset.id = category.id;
  panel.setAttribute('aria-label', `Category: ${category.name}`);

  // Header
  const progressHtml = pct === null
    ? `<span class="category-progress-text">No tasks</span>`
    : `<span class="category-progress-text">${pct}%</span>`;

  const progressBarHtml = pct === null ? '' : `
    <div class="progress-bar-wrap" role="progressbar"
         aria-label="${escapeAttr(category.name)} completion"
         aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>
  `;

  // Task list
  let taskListHtml = '';
  if (filteredTasks.length === 0 && totalInCat > 0) {
    taskListHtml = `<p class="no-matching-tasks">No matching tasks</p>`;
  } else if (filteredTasks.length === 0) {
    taskListHtml = `<p class="no-matching-tasks">No tasks yet</p>`;
  } else {
    taskListHtml = `<ul class="task-list" aria-label="Tasks in ${escapeAttr(category.name)}">
      ${filteredTasks.map(buildTaskItem).join('')}
    </ul>`;
  }

  panel.innerHTML = `
    <div class="category-header">
      <h3 class="category-title">${escapeHtml(category.name)}</h3>
      <div class="category-actions">
        ${progressHtml}
        <button class="btn btn-ghost btn-sm btn-clear-cat"
                data-cat-id="${escapeAttr(category.id)}"
                aria-label="Clear completed tasks in ${escapeAttr(category.name)}">
          Clear Done
        </button>
        <button class="btn btn-danger btn-sm btn-delete-cat"
                data-cat-id="${escapeAttr(category.id)}"
                aria-label="Delete category ${escapeAttr(category.name)}">
          ✕
        </button>
      </div>
    </div>
    ${progressBarHtml}
    <form class="add-task-form" data-cat-id="${escapeAttr(category.id)}" novalidate>
      <div class="add-task-row">
        <input type="text" class="task-title-input" placeholder="New task…" maxlength="100"
               aria-label="New task title for ${escapeAttr(category.name)}"
               aria-describedby="task-title-error-${escapeAttr(category.id)}" />
        <button type="submit" class="btn btn-primary btn-sm" aria-label="Add task">Add</button>
      </div>
      <div class="add-task-meta">
        <select class="task-priority-select" aria-label="Priority">
          <option value="Medium" selected>Medium</option>
          <option value="High">High</option>
          <option value="Low">Low</option>
        </select>
        <input type="date" class="task-due-input" aria-label="Due date" />
      </div>
      <span id="task-title-error-${escapeAttr(category.id)}" class="field-error"
            role="alert" aria-live="polite" hidden></span>
    </form>
    ${taskListHtml}
  `;

  return panel;
}

function buildTaskItem(task) {
  const dueTxt = task.dueDate
    ? `<span class="task-due">📅 ${task.dueDate}</span>`
    : '';
  const priorityClass = task.priority.toLowerCase();

  return `
    <li class="task-item${task.completed ? ' completed' : ''}" data-task-id="${escapeAttr(task.id)}">
      <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}
             aria-label="Mark task '${escapeAttr(task.title)}' as ${task.completed ? 'incomplete' : 'complete'}"/>
      <div class="task-body">
        <span class="task-title">${escapeHtml(task.title)}</span>
        <div class="task-meta">
          <span class="priority-badge ${priorityClass}" aria-label="Priority: ${task.priority}">
            ${task.priority}
          </span>
          ${dueTxt}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-task-action edit" data-task-id="${escapeAttr(task.id)}"
                aria-label="Edit task '${escapeAttr(task.title)}'">✏️</button>
        <button class="btn-task-action delete" data-task-id="${escapeAttr(task.id)}"
                aria-label="Delete task '${escapeAttr(task.title)}'">🗑️</button>
      </div>
    </li>
  `;
}

// ══════════════════════════════════════════════════════════════
// 11. EVENT DELEGATION — CATEGORY GRID
// ══════════════════════════════════════════════════════════════

const categoryGrid = document.getElementById('category-grid');

// Add task form submit
categoryGrid.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target.closest('.add-task-form');
  if (!form) return;

  const catId     = form.dataset.catId;
  const titleInput = form.querySelector('.task-title-input');
  const prioSelect = form.querySelector('.task-priority-select');
  const dueInput   = form.querySelector('.task-due-input');
  const errSpan    = form.querySelector('.field-error');

  const title    = titleInput.value.trim();
  const priority = prioSelect.value;
  const dueDate  = dueInput.value || null;

  if (!title) {
    errSpan.textContent = 'Task title cannot be empty.';
    errSpan.hidden = false;
    titleInput.focus();
    return;
  }
  if (title.length > 100) {
    errSpan.textContent = 'Title must be 100 characters or fewer.';
    errSpan.hidden = false;
    titleInput.focus();
    return;
  }
  errSpan.hidden = true;

  const snapshot = JSON.parse(JSON.stringify(AppState));

  const newTask = {
    id: generateId(),
    title,
    categoryId: catId,
    priority,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  AppState.tasks.push(newTask);

  const result = saveState(AppState);
  if (!result.success) {
    AppState = snapshot;
    showNotification('Failed to save task — changes reverted.', 'error');
    renderDashboard();
    return;
  }

  titleInput.value = '';
  dueInput.value   = '';
  renderDashboard();
});

// Task checkbox toggle
categoryGrid.addEventListener('change', (e) => {
  if (!e.target.classList.contains('task-checkbox')) return;

  const li = e.target.closest('[data-task-id]');
  if (!li) return;
  const taskId = li.dataset.taskId;

  const snapshot = JSON.parse(JSON.stringify(AppState));
  const task = AppState.tasks.find(t => t.id === taskId);
  if (!task) return;

  task.completed = !task.completed;

  const result = saveState(AppState);
  if (!result.success) {
    AppState = snapshot;
    showNotification('Failed to save — change reverted.', 'error');
    renderDashboard();
    return;
  }
  renderDashboard();
});

// Edit / Delete task buttons
categoryGrid.addEventListener('click', (e) => {
  const editBtn   = e.target.closest('.btn-task-action.edit');
  const deleteBtn = e.target.closest('.btn-task-action.delete');
  const clearBtn  = e.target.closest('.btn-clear-cat');
  const deleteCat = e.target.closest('.btn-delete-cat');

  // ── Edit task ────────────────────────────────────────────────
  if (editBtn) {
    const taskId = editBtn.dataset.taskId;
    const task   = AppState.tasks.find(t => t.id === taskId);
    if (!task) return;

    const catOptions = AppState.categories.map(c =>
      `<option value="${escapeAttr(c.id)}" ${c.id === task.categoryId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
    ).join('');

    showModal(`
      <p class="modal-title">Edit Task</p>
      <div class="edit-task-form">
        <div class="form-row">
          <label for="edit-title">Title</label>
          <input type="text" id="edit-title" value="${escapeAttr(task.title)}" maxlength="100"
                 aria-describedby="edit-title-error" />
          <span id="edit-title-error" class="field-error" role="alert" aria-live="polite" hidden></span>
        </div>
        <div class="form-row">
          <label for="edit-category">Category</label>
          <select id="edit-category">${catOptions}</select>
        </div>
        <div class="form-row">
          <label for="edit-priority">Priority</label>
          <select id="edit-priority">
            <option value="High"   ${task.priority === 'High'   ? 'selected' : ''}>High</option>
            <option value="Medium" ${task.priority === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Low"    ${task.priority === 'Low'    ? 'selected' : ''}>Low</option>
          </select>
        </div>
        <div class="form-row">
          <label for="edit-due">Due Date</label>
          <input type="date" id="edit-due" value="${task.dueDate || ''}" />
        </div>
      </div>
      <div class="modal-actions" style="margin-top:1rem">
        <button class="btn btn-ghost btn-sm" id="modal-cancel">Cancel</button>
        <button class="btn btn-primary btn-sm" id="modal-save-task">Save</button>
      </div>
    `);

    document.getElementById('modal-cancel').addEventListener('click', closeModal);

    document.getElementById('modal-save-task').addEventListener('click', () => {
      const newTitle    = document.getElementById('edit-title').value.trim();
      const newCatId    = document.getElementById('edit-category').value;
      const newPriority = document.getElementById('edit-priority').value;
      const newDueDate  = document.getElementById('edit-due').value || null;
      const errEl       = document.getElementById('edit-title-error');

      if (!newTitle) {
        errEl.textContent = 'Title cannot be empty.';
        errEl.hidden = false;
        return;
      }
      errEl.hidden = true;

      const snapshot = JSON.parse(JSON.stringify(AppState));
      const t = AppState.tasks.find(t => t.id === taskId);
      if (!t) { closeModal(); return; }

      t.title      = newTitle;
      t.categoryId = newCatId;
      t.priority   = newPriority;
      t.dueDate    = newDueDate;

      const result = saveState(AppState);
      if (!result.success) {
        AppState = snapshot;
        showNotification('Failed to save — changes reverted.', 'error');
      }
      closeModal();
      renderDashboard();
    });
  }

  // ── Delete task ──────────────────────────────────────────────
  if (deleteBtn) {
    const taskId = deleteBtn.dataset.taskId;
    const task   = AppState.tasks.find(t => t.id === taskId);
    if (!task) return;

    showConfirmPrompt(
      `Delete task "<strong>${escapeHtml(task.title)}</strong>"? This cannot be undone.`,
      () => {
        const snapshot = JSON.parse(JSON.stringify(AppState));
        AppState.tasks = AppState.tasks.filter(t => t.id !== taskId);
        const result = saveState(AppState);
        if (!result.success) {
          AppState = snapshot;
          showNotification('Failed to delete — changes reverted.', 'error');
        }
        renderDashboard();
      }
    );
  }

  // ── Clear completed (per category) ──────────────────────────
  if (clearBtn) {
    const catId     = clearBtn.dataset.catId;
    const completed = AppState.tasks.filter(t => t.categoryId === catId && t.completed);
    if (completed.length === 0) {
      showNotification('No completed tasks in this category.', 'info');
      return;
    }
    showConfirmPrompt(
      `Clear ${completed.length} completed task${completed.length !== 1 ? 's' : ''} from this category?`,
      () => {
        const snapshot = JSON.parse(JSON.stringify(AppState));
        AppState.tasks = AppState.tasks.filter(t => !(t.categoryId === catId && t.completed));
        const result = saveState(AppState);
        if (!result.success) {
          AppState = snapshot;
          showNotification('Failed to clear — changes reverted.', 'error');
        }
        renderDashboard();
      }
    );
  }

  // ── Delete category ──────────────────────────────────────────
  if (deleteCat) {
    const catId = deleteCat.dataset.catId;
    const cat   = AppState.categories.find(c => c.id === catId);
    if (!cat) return;
    const taskCount = AppState.tasks.filter(t => t.categoryId === catId).length;

    showConfirmPrompt(
      `Delete category "<strong>${escapeHtml(cat.name)}</strong>"?
       ${taskCount > 0 ? `<br><small>⚠️ This will also permanently delete ${taskCount} task${taskCount !== 1 ? 's' : ''} in this category.</small>` : ''}`,
      () => {
        const snapshot = JSON.parse(JSON.stringify(AppState));
        AppState.categories = AppState.categories.filter(c => c.id !== catId);
        AppState.tasks      = AppState.tasks.filter(t => t.categoryId !== catId);
        const result = saveState(AppState);
        if (!result.success) {
          AppState = snapshot;
          showNotification('Failed to delete category — changes reverted.', 'error');
        }
        renderDashboard();
      }
    );
  }
});

// ══════════════════════════════════════════════════════════════
// 12. ADD CATEGORY FORM
// ══════════════════════════════════════════════════════════════

const addCategoryForm = document.getElementById('add-category-form');
const newCategoryInput = document.getElementById('new-category-name');
const newCategoryError = document.getElementById('new-category-name-error');

addCategoryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = newCategoryInput.value.trim();

  if (!name) {
    newCategoryError.textContent = 'Category name cannot be empty.';
    newCategoryError.hidden = false;
    newCategoryInput.focus();
    return;
  }
  if (name.length > 50) {
    newCategoryError.textContent = 'Name cannot exceed 50 characters.';
    newCategoryError.hidden = false;
    return;
  }
  newCategoryError.hidden = true;

  const snapshot = JSON.parse(JSON.stringify(AppState));
  const newCat = { id: generateId(), name };
  AppState.categories.push(newCat);

  const result = saveState(AppState);
  if (!result.success) {
    AppState = snapshot;
    showNotification('Failed to create category — changes reverted.', 'error');
    return;
  }
  newCategoryInput.value = '';
  renderDashboard();
});

// ══════════════════════════════════════════════════════════════
// 13. FILTER / SORT CONTROLS
// ══════════════════════════════════════════════════════════════

const filterStatus   = document.getElementById('filter-status');
const filterPriority = document.getElementById('filter-priority');
const sortBy         = document.getElementById('sort-by');

// Restore saved filter state
filterStatus.value   = AppState.filterConfig.status;
filterPriority.value = AppState.filterConfig.priority;
sortBy.value         = AppState.filterConfig.sortBy;

function onFilterChange() {
  AppState.filterConfig.status   = filterStatus.value;
  AppState.filterConfig.priority = filterPriority.value;
  AppState.filterConfig.sortBy   = sortBy.value;
  saveState(AppState); // persist filter preference (non-critical, no rollback needed)
  renderDashboard();
}

filterStatus.addEventListener('change',   onFilterChange);
filterPriority.addEventListener('change', onFilterChange);
sortBy.addEventListener('change',         onFilterChange);

// ══════════════════════════════════════════════════════════════
// 14. CLEAR ALL COMPLETED (dashboard-level)
// ══════════════════════════════════════════════════════════════

document.getElementById('btn-clear-all-completed').addEventListener('click', () => {
  const completed = AppState.tasks.filter(t => t.completed);
  if (completed.length === 0) {
    showNotification('No completed tasks to clear.', 'info');
    return;
  }
  showConfirmPrompt(
    `Clear all ${completed.length} completed task${completed.length !== 1 ? 's' : ''} across the dashboard?`,
    () => {
      const snapshot = JSON.parse(JSON.stringify(AppState));
      AppState.tasks = AppState.tasks.filter(t => !t.completed);
      const result = saveState(AppState);
      if (!result.success) {
        AppState = snapshot;
        showNotification('Failed to clear — changes reverted.', 'error');
      }
      renderDashboard();
    }
  );
});

// ══════════════════════════════════════════════════════════════
// 15. HELPERS
// ══════════════════════════════════════════════════════════════

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ══════════════════════════════════════════════════════════════
// 16. BOOT
// ══════════════════════════════════════════════════════════════

renderQuickLinks();
renderDashboard();
