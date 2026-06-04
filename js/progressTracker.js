/**
 * progressTracker.js — Progress_Tracker module
 *
 * Pure functions for computing task completion percentages.
 * No side effects, no AppState import — tasks array is passed in as a parameter.
 *
 * Requirements 6.1, 6.3
 */

export const Progress_Tracker = {
  /**
   * Computes overall completion percentage across all tasks.
   *
   * Requirement 6.1: (completedCount / total) × 100, rounded to nearest integer.
   * Requirement 6.2: Returns null when tasks is empty so the renderer can show
   *                  "No tasks yet" and hide the progress bar.
   *
   * @param {import('./state.js').Task[]} tasks - Full task array.
   * @returns {number|null} Integer 0–100, or null if tasks.length === 0.
   */
  overall(tasks) {
    if (tasks.length === 0) return null;

    const completedCount = tasks.filter(t => t.completed).length;
    return Math.round((completedCount / tasks.length) * 100);
  },

  /**
   * Computes completion percentage for a single category.
   *
   * Requirement 6.3: same formula as overall(), applied only to tasks whose
   *                  categoryId matches the given categoryId.
   * Requirement 6.6: Returns null when the filtered count is 0 so the renderer
   *                  can show "No tasks yet" and hide the category progress bar.
   *
   * @param {import('./state.js').Task[]} tasks      - Full task array (will be filtered).
   * @param {string}                     categoryId - The category to compute progress for.
   * @returns {number|null} Integer 0–100, or null if no tasks belong to this category.
   */
  forCategory(tasks, categoryId) {
    const categoryTasks = tasks.filter(t => t.categoryId === categoryId);
    if (categoryTasks.length === 0) return null;

    const completedCount = categoryTasks.filter(t => t.completed).length;
    return Math.round((completedCount / categoryTasks.length) * 100);
  },
};
