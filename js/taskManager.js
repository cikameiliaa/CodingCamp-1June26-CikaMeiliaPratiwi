/**
 * taskManager.js — Task_Manager module
 *
 * Responsible for all in-memory CRUD operations on AppState.tasks.
 * Each method mutates AppState synchronously and returns the result.
 * Persistence (LocalStorage_Manager.save) is called by the caller (app.js),
 * not here — keeping this module pure and testable.
 *
 * Requirements: 1.1, 1.2, 1.7, 2.1, 3.2, 3.3, 4.3, 10.3
 */

import { AppState } from './state.js';

// ─── Internal helpers ────────────────────────────────────────────────────────

/**
 * Generates a unique ID using crypto.randomUUID() when available,
 * falling back to a timestamp + random string combination.
 * @returns {string}
 */
function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/**
 * Validates a task title: must be 1–100 characters after trimming.
 * Rejects empty strings and whitespace-only strings.
 * Requirement 1.2, 3.2
 *
 * @param {string} title
 * @returns {boolean}
 */
function isValidTitle(title) {
  if (typeof title !== 'string') return false;
  const trimmed = title.trim();
  return trimmed.length >= 1 && trimmed.length <= 100;
}

/** Valid priority values per Requirement 1.7 */
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);

// ─── Task_Manager ────────────────────────────────────────────────────────────

export const Task_Manager = {

  /**
   * Creates a new task and appends it to AppState.tasks.
   *
   * @param {{ title: string, categoryId: string, priority: 'Low'|'Medium'|'High', dueDate?: string|null }} params
   * @returns {import('./state.js').Task|null} The new Task object, or null on validation failure.
   *
   * Requirement 1.1: unique ID, title 1–100 chars, category, priority, optional due date,
   *                  completed defaults to false.
   * Requirement 1.2: reject empty / whitespace-only titles.
   * Requirement 1.7: only Low, Medium, High accepted.
   */
  createTask(params) {
    const { title, categoryId, priority, dueDate = null } = params ?? {};

    // Validate title (Req 1.2)
    if (!isValidTitle(title)) return null;

    // Validate priority (Req 1.7)
    if (!VALID_PRIORITIES.has(priority)) return null;

    // categoryId is required
    if (!categoryId) return null;

    /** @type {import('./state.js').Task} */
    const newTask = {
      id:         generateId(),
      title:      title.trim(),
      categoryId,
      priority,
      dueDate:    dueDate ?? null,
      completed:  false,             // Req 1.1: default false
      createdAt:  new Date().toISOString(),
    };

    AppState.tasks.push(newTask);
    return newTask;
  },

  /**
   * Updates an existing task's fields.
   * Only fields present in params are updated; omitted fields are unchanged.
   *
   * @param {string} id
   * @param {{ title?: string, categoryId?: string, priority?: 'Low'|'Medium'|'High', dueDate?: string|null }} params
   * @returns {import('./state.js').Task|null} Updated Task, or null if not found / validation failure.
   *
   * Requirement 3.2: reject empty / whitespace-only new titles.
   * Requirement 3.3: update title, priority, category, dueDate.
   */
  updateTask(id, params) {
    const taskIndex = AppState.tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return null;

    const task = AppState.tasks[taskIndex];
    const updates = params ?? {};

    // Validate new title if provided (Req 3.2)
    if ('title' in updates) {
      if (!isValidTitle(updates.title)) return null;
    }

    // Validate new priority if provided (Req 1.7)
    if ('priority' in updates) {
      if (!VALID_PRIORITIES.has(updates.priority)) return null;
    }

    // Apply only the fields that were passed in
    if ('title' in updates)      task.title      = updates.title.trim();
    if ('categoryId' in updates) task.categoryId = updates.categoryId;
    if ('priority' in updates)   task.priority   = updates.priority;
    if ('dueDate' in updates)    task.dueDate    = updates.dueDate ?? null;

    return task;
  },

  /**
   * Removes a task from AppState.tasks by id.
   *
   * @param {string} id
   * @returns {boolean} true if the task was found and removed, false otherwise.
   *
   * Requirement 4.3: remove the task from the task list.
   */
  deleteTask(id) {
    const index = AppState.tasks.findIndex(t => t.id === id);
    if (index === -1) return false;

    AppState.tasks.splice(index, 1);
    return true;
  },

  /**
   * Toggles the completed boolean on a task.
   *
   * @param {string} id
   * @returns {import('./state.js').Task|null} Updated Task, or null if not found.
   *
   * Requirement 2.1: toggle completion status between true and false.
   * Property 3: toggle is an involution — calling twice restores original state.
   */
  toggleComplete(id) {
    const task = AppState.tasks.find(t => t.id === id);
    if (!task) return null;

    task.completed = !task.completed;
    return task;
  },

  /**
   * Returns all tasks belonging to a specific category.
   *
   * @param {string} categoryId
   * @returns {import('./state.js').Task[]}
   */
  getTasksByCategory(categoryId) {
    return AppState.tasks.filter(t => t.categoryId === categoryId);
  },

  /**
   * Removes all tasks whose categoryId matches the given value.
   * Used during category deletion (cascade).
   *
   * @param {string} categoryId
   * @returns {number} Count of tasks removed.
   *
   * Requirement 5.9: remove all tasks matching the deleted category's ID.
   * Property 10: after deleteTasksByCategory(id), no remaining task has that categoryId.
   */
  deleteTasksByCategory(categoryId) {
    const before = AppState.tasks.length;
    AppState.tasks = AppState.tasks.filter(t => t.categoryId !== categoryId);
    return before - AppState.tasks.length;
  },

  /**
   * Removes completed tasks, optionally scoped to a single category.
   * When categoryId is omitted, removes all completed tasks across every category.
   *
   * @param {string} [categoryId] — optional scope; if provided, only that category is affected.
   * @returns {number} Count of tasks removed.
   *
   * Requirement 10.3: remove all completed tasks in targeted scope (category or all).
   * Property 9: calling this twice in succession yields the same result as calling it once
   *             (second call finds nothing to remove).
   */
  deleteCompletedTasks(categoryId) {
    const before = AppState.tasks.length;

    if (categoryId !== undefined) {
      // Scoped to one category
      AppState.tasks = AppState.tasks.filter(
        t => !(t.categoryId === categoryId && t.completed)
      );
    } else {
      // Global — remove every completed task
      AppState.tasks = AppState.tasks.filter(t => !t.completed);
    }

    return before - AppState.tasks.length;
  },
};
