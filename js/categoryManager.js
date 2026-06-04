/**
 * categoryManager.js — Category_Manager module
 *
 * Handles CRUD operations for categories.
 * Mutates AppState.categories directly; persistence is handled by the caller (app.js).
 *
 * Requirements: 5.2, 5.3, 5.8
 */

import { AppState } from './state.js';

export const Category_Manager = {

  /**
   * Validates a category name.
   *
   * Requirement 5.2: name must be 1–50 characters (after trimming).
   * Requirement 5.3: empty or > 50 character names are invalid.
   *
   * @param {string} name
   * @returns {{ valid: true } | { valid: false, error: string }}
   */
  validateName(name) {
    const trimmed = (name ?? '').trim();

    if (trimmed.length === 0) {
      return { valid: false, error: 'Category name cannot be empty.' };
    }

    if (trimmed.length > 50) {
      return { valid: false, error: 'Category name cannot exceed 50 characters.' };
    }

    return { valid: true };
  },

  /**
   * Creates a new category and adds it to AppState.categories.
   *
   * Requirement 5.2: unique ID, user-provided name of 1–50 characters.
   *
   * @param {string} name
   * @returns {import('./state.js').Category | null} The new Category, or null if validation fails.
   */
  createCategory(name) {
    const validation = this.validateName(name);
    if (!validation.valid) {
      return null;
    }

    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `cat-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const category = {
      id,
      name: name.trim(),
    };

    AppState.categories.push(category);
    return category;
  },

  /**
   * Deletes the category with the given id from AppState.categories.
   *
   * Requirement 5.8: removes the category from the category list.
   *
   * @param {string} id
   * @returns {boolean} true if found and removed, false otherwise.
   */
  deleteCategory(id) {
    const index = AppState.categories.findIndex(cat => cat.id === id);
    if (index === -1) {
      return false;
    }

    AppState.categories.splice(index, 1);
    return true;
  },

  /**
   * Returns a shallow copy of all categories.
   *
   * @returns {import('./state.js').Category[]}
   */
  getAll() {
    return AppState.categories.slice();
  },
};
