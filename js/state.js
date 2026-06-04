/**
 * state.js — AppState singleton (single source of truth)
 *
 * All modules read from and write to AppState.
 * LocalStorage_Manager syncs it to/from localStorage.
 * UI_Renderer re-renders from it after every mutation.
 */

// ─── Default Categories ────────────────────────────────────────────────────
// Requirement 5.1: four default life-area categories shown on first launch.
// Requirement 8.2: used when initialising localStorage for the first time.

/** @type {Category[]} */
export const defaultCategories = [
  { id: 'cat-work',     name: 'Work' },
  { id: 'cat-personal', name: 'Personal' },
  { id: 'cat-health',   name: 'Health' },
  { id: 'cat-learning', name: 'Learning' },
];

// ─── Default FilterConfig ──────────────────────────────────────────────────
// Requirement 7.1: defaults — All statuses, All priorities, sort by createdAt.

/** @type {FilterConfig} */
const defaultFilterConfig = {
  status:   'All',        // 'All' | 'Active' | 'Completed'
  priority: 'All',        // 'All' | 'Low' | 'Medium' | 'High'
  sortBy:   'createdAt',  // 'dueDate' | 'priority' | 'createdAt'
};

// ─── AppState Singleton ────────────────────────────────────────────────────
// Requirement 8.3: all data stored under the shape below; mirrors the
// localStorage envelope plus runtime-only uiFlags.

/**
 * @typedef {Object} Task
 * @property {string}  id
 * @property {string}  title
 * @property {string}  categoryId
 * @property {'Low'|'Medium'|'High'} priority
 * @property {string|null} dueDate
 * @property {boolean} completed
 * @property {string}  createdAt
 */

/**
 * @typedef {Object} Category
 * @property {string} id
 * @property {string} name
 */

/**
 * @typedef {Object} FilterConfig
 * @property {'All'|'Active'|'Completed'} status
 * @property {'All'|'Low'|'Medium'|'High'} priority
 * @property {'dueDate'|'priority'|'createdAt'} sortBy
 */

/**
 * AppState — the single in-memory source of truth for the whole application.
 *
 * Shape:
 * {
 *   categories:   Category[],
 *   tasks:        Task[],
 *   filterConfig: FilterConfig,
 *   uiFlags: {
 *     isLoading:     boolean,
 *     editingTaskId: string | null
 *   }
 * }
 */
export const AppState = {
  /** @type {Category[]} */
  categories: [],

  /** @type {Task[]} */
  tasks: [],

  /** @type {FilterConfig} */
  filterConfig: { ...defaultFilterConfig },

  uiFlags: {
    isLoading:     false,
    editingTaskId: null,
  },
};
