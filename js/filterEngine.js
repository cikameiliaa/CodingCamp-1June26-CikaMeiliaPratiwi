/**
 * filterEngine.js — Filter_Engine module
 *
 * Pure functions only — no side effects, no AppState dependency.
 * Takes a task array and a FilterConfig; returns a new filtered+sorted array.
 *
 * Requirements: 7.1, 7.2, 7.3
 */

// Priority sort weights: High → 0 (first), Medium → 1, Low → 2
const PRIORITY_WEIGHT = {
  High:   0,
  Medium: 1,
  Low:    2,
};

export const Filter_Engine = {
  /**
   * Returns a fresh FilterConfig with default values.
   * Requirement 7.1: default to All statuses, All priorities, sort by createdAt.
   *
   * @returns {FilterConfig}
   */
  defaultConfig() {
    return {
      status:   'All',       // 'All' | 'Active' | 'Completed'
      priority: 'All',       // 'All' | 'Low' | 'Medium' | 'High'
      sortBy:   'createdAt', // 'dueDate' | 'priority' | 'createdAt'
    };
  },

  /**
   * Applies filtering and sorting to a task array based on the given config.
   * Never mutates the input array — always returns a new array.
   *
   * Requirement 7.2: filter by status AND priority (AND logic).
   * Requirement 7.3: sort by dueDate (asc, nulls last), priority (High→Low),
   *                   or createdAt (desc, newest first).
   *
   * @param {Task[]} tasks
   * @param {FilterConfig} filterConfig
   * @returns {Task[]}
   */
  apply(tasks, filterConfig) {
    // ── 1. Filter ──────────────────────────────────────────────────────────

    let result = tasks.filter((task) => {
      // Status filter
      if (filterConfig.status === 'Active' && task.completed !== false) {
        return false;
      }
      if (filterConfig.status === 'Completed' && task.completed !== true) {
        return false;
      }

      // Priority filter
      if (filterConfig.priority !== 'All' && task.priority !== filterConfig.priority) {
        return false;
      }

      return true;
    });

    // ── 2. Sort ────────────────────────────────────────────────────────────

    result = [...result]; // shallow copy so we don't mutate the filtered reference

    switch (filterConfig.sortBy) {
      case 'dueDate': {
        // Ascending; null/undefined due dates go last
        result.sort((a, b) => {
          const aNull = a.dueDate == null || a.dueDate === '';
          const bNull = b.dueDate == null || b.dueDate === '';
          if (aNull && bNull) return 0;
          if (aNull) return 1;   // a goes after b
          if (bNull) return -1;  // b goes after a
          // Both are non-null ISO date strings — lexicographic sort works for ISO 8601
          if (a.dueDate < b.dueDate) return -1;
          if (a.dueDate > b.dueDate) return 1;
          return 0;
        });
        break;
      }

      case 'priority': {
        // High(0) → Medium(1) → Low(2) ascending
        result.sort((a, b) => {
          const wa = PRIORITY_WEIGHT[a.priority] ?? 3;
          const wb = PRIORITY_WEIGHT[b.priority] ?? 3;
          return wa - wb;
        });
        break;
      }

      case 'createdAt':
      default: {
        // Descending — newest first (larger ISO string = more recent)
        result.sort((a, b) => {
          if (a.createdAt > b.createdAt) return -1;
          if (a.createdAt < b.createdAt) return 1;
          return 0;
        });
        break;
      }
    }

    return result;
  },
};
