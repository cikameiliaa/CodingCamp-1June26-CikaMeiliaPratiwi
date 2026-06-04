/**
 * storage.js — LocalStorage_Manager module
 *
 * Responsible for reading and writing all application data to the browser's
 * localStorage API under the single key "todo_life_dashboard".
 *
 * Design contract:
 *   - Never throws; every method wraps operations in try/catch.
 *   - Returns plain result objects: the loaded data or null, and
 *     { success: true } / { success: false, error } for writes.
 *   - Schema validation on load: the parsed value must have both a
 *     `.categories` array and a `.tasks` array; anything else returns null.
 *
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */

/** @type {string} The single localStorage key used by the entire app. */
const STORAGE_KEY = 'todo_life_dashboard';

/**
 * Validates that a parsed value conforms to the expected storage envelope
 * schema: an object with a `categories` array and a `tasks` array.
 *
 * @param {unknown} parsed
 * @returns {boolean}
 */
function isValidSchema(parsed) {
  return (
    parsed !== null &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    Array.isArray(parsed.categories) &&
    Array.isArray(parsed.tasks)
  );
}

/**
 * LocalStorage_Manager — handles all localStorage reads and writes.
 */
export const LocalStorage_Manager = {

  /**
   * Reads `todo_life_dashboard` from localStorage, parses the JSON, and
   * validates the schema.
   *
   * @returns {{ categories: Category[], tasks: Task[] } | null}
   *   The stored data on success, or `null` if the key is absent, the JSON
   *   is unparseable, or the schema is invalid (missing arrays).
   *
   * Requirement 8.1 — provides persisted data to the rest of the app on load.
   * Requirement 8.4 — returns null on corruption so the caller can reinitialise.
   */
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      // Key not present → nothing stored yet
      if (raw === null) {
        return null;
      }

      const parsed = JSON.parse(raw);

      // Schema validation: must have .categories[] and .tasks[]
      if (!isValidSchema(parsed)) {
        return null;
      }

      return { categories: parsed.categories, tasks: parsed.tasks };
    } catch (_err) {
      // JSON.parse threw (corrupted data) or localStorage access failed
      return null;
    }
  },

  /**
   * Serialises `{ categories, tasks }` from the given state object and writes
   * it to localStorage under `todo_life_dashboard`.
   *
   * @param {{ categories: Category[], tasks: Task[] }} state
   *   Only `state.categories` and `state.tasks` are persisted; any other
   *   runtime-only fields (uiFlags, filterConfig) are intentionally excluded.
   * @returns {{ success: true } | { success: false, error: Error }}
   *
   * Requirement 8.3 — stores all data under the single fixed key.
   * Requirement 8.5 — returns failure result on QuotaExceededError or other
   *   write failures without throwing.
   */
  save(state) {
    try {
      const envelope = {
        categories: state.categories,
        tasks: state.tasks,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  },

  /**
   * Writes an empty-task, default-category envelope to localStorage.
   * Used on first launch (Requirement 8.2) and after corruption recovery
   * (Requirement 8.4).
   *
   * @param {Category[]} defaultCategories
   *   The seeded categories to store (e.g. Work, Personal, Health, Learning).
   * @returns {{ success: true } | { success: false, error: Error }}
   *
   * Requirement 8.2 — if initialisation fails, storage is left unchanged and
   *   the caller renders the dashboard without default categories.
   */
  initialize(defaultCategories) {
    try {
      const envelope = {
        categories: defaultCategories,
        tasks: [],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  },
};
