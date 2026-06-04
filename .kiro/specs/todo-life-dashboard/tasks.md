# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a single-page, client-side web application using pure HTML, CSS, and Vanilla JavaScript. The implementation follows a module-pattern architecture with a central AppState singleton, write-ahead-with-rollback persistence, and fast-check property-based tests loaded via CDN. Tasks are ordered to build foundational modules first, then layer UI and integration on top.

## Tasks

- [x] 1. Set up project structure and core data models
  - Create the directory layout: `js/`, `css/`, `test/`
  - Create `index.html` with semantic structure: header/summary section, category grid container, notification area, and `<script type="module" src="js/app.js">`
  - Create `js/state.js` exporting the `AppState` singleton with shape `{ categories, tasks, filterConfig, uiFlags }`
  - Define and export the default categories array (`cat-work`, `cat-personal`, `cat-health`, `cat-learning`) inside `state.js`
  - Define `FilterConfig` defaults (`status: 'All'`, `priority: 'All'`, `sortBy: 'createdAt'`)
  - _Requirements: 5.1, 7.1, 8.3_

- [x] 2. Implement LocalStorage_Manager
  - [x] 2.1 Implement `LocalStorage_Manager` in `js/storage.js`
    - Implement `load()`: reads `todo_life_dashboard`, parses JSON, validates schema (`.categories` array + `.tasks` array); returns `null` on parse error or schema mismatch
    - Implement `save(state)`: serializes and writes; wraps in `try/catch`; returns `{ success, error? }`
    - Implement `initialize(defaultCategories)`: writes an empty-task, default-category envelope; returns `{ success, error? }`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ]* 2.2 Write property test for LocalStorage round-trip (Property 5)
    - Create `test/storage.test.html` loading fast-check via CDN
    - **Property 5: LocalStorage round-trip preserves data fidelity**
    - **Validates: Requirements 8.1, 8.3**
    - Use `taskArbitrary` and `categoryArbitrary` generators; mock `localStorage` to avoid real side effects; assert `load()` after `save()` returns structurally equivalent data

  - [ ]* 2.3 Write unit tests for `LocalStorage_Manager`
    - Verify corrupted JSON → `load()` returns `null`
    - Verify missing schema keys → `load()` returns `null`
    - Verify `save()` returns `{ success: false }` when `localStorage` throws QuotaExceededError
    - _Requirements: 8.4, 8.5_

- [x] 3. Implement Task_Manager
  - [x] 3.1 Implement `Task_Manager` in `js/taskManager.js`
    - Implement `createTask(params)`: validates title (1–100 non-whitespace characters); generates UUID; sets `completed: false`, `createdAt`; pushes to `AppState.tasks`; returns new `Task` or `null` on validation failure
    - Implement `updateTask(id, params)`: finds task by id, validates new title; updates fields; returns updated `Task` or `null`
    - Implement `deleteTask(id)`: removes task from `AppState.tasks`; returns `boolean`
    - Implement `toggleComplete(id)`: flips `completed`; returns updated `Task` or `null`
    - Implement `getTasksByCategory(categoryId)`: returns filtered array
    - Implement `deleteTasksByCategory(categoryId)`: removes all matching; returns count
    - Implement `deleteCompletedTasks(categoryId?)`: removes all completed in scope; returns count
    - _Requirements: 1.1, 1.2, 1.7, 2.1, 3.2, 3.3, 4.3, 10.3_

  - [ ]* 3.2 Write property test for whitespace title rejection (Property 2)
    - **Property 2: Empty/whitespace task title rejection**
    - **Validates: Requirements 1.2, 3.2**
    - Use `fc.stringMatching(/^\s+$/)` and `fc.constant('')`; assert `createTask` and `updateTask` return `null` and `AppState.tasks` is unchanged

  - [ ]* 3.3 Write property test for toggle involution (Property 3)
    - **Property 3: Completion toggle is an involution**
    - **Validates: Requirements 2.1**
    - Seed `AppState.tasks` with an arbitrary task; call `toggleComplete` twice; assert `completed` equals original value

  - [ ]* 3.4 Write property test for clear-completed idempotency (Property 9)
    - **Property 9: Clear completed is idempotent**
    - **Validates: Requirements 10.3**
    - For any task list, assert `deleteCompletedTasks()` called twice yields same result as once

  - [ ]* 3.5 Write property test for category deletion cascade (Property 10)
    - **Property 10: Category deletion cascades to tasks**
    - **Validates: Requirements 5.8, 5.9**
    - For any category with arbitrary tasks, after `deleteTasksByCategory(id)` assert no remaining task has that `categoryId`

- [x] 4. Implement Category_Manager
  - [x] 4.1 Implement `Category_Manager` in `js/categoryManager.js`
    - Implement `validateName(name)`: returns `{ valid, error? }`; rejects empty or > 50 chars
    - Implement `createCategory(name)`: validates; generates UUID; pushes to `AppState.categories`; returns new `Category` or `null`
    - Implement `deleteCategory(id)`: removes from `AppState.categories`; returns `boolean`
    - Implement `getAll()`: returns `AppState.categories` slice
    - _Requirements: 5.2, 5.3, 5.8_

  - [ ]* 4.2 Write unit tests for `Category_Manager.validateName`
    - Empty string → invalid; 1-char string → valid; 50-char string → valid; 51-char string → invalid
    - _Requirements: 5.3_

- [ ] 5. Implement Filter_Engine and Progress_Tracker
  - [x] 5.1 Implement `Filter_Engine` in `js/filterEngine.js`
    - Implement `defaultConfig()`: returns default `FilterConfig`
    - Implement `apply(tasks, filterConfig)`: applies status AND priority filters, then sorts by `sortBy` (dueDate asc, priority High→Med→Low, createdAt newest-first); returns new array; never mutates input
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 5.2 Write property test for filter AND logic (Property 6)
    - **Property 6: Filter AND logic — only matching tasks are shown**
    - **Validates: Requirements 7.2**
    - For any task array and any `FilterConfig`, every task in result satisfies both status and priority criteria simultaneously

  - [ ]* 5.3 Write property test for sort stability — priority order (Property 7)
    - **Property 7: Sort stability — priority order is preserved**
    - **Validates: Requirements 7.3**
    - For any task array sorted by priority, assert all High tasks precede all Medium tasks, and all Medium precede all Low

  - [x] 5.4 Implement `Progress_Tracker` in `js/progressTracker.js`
    - Implement `overall(tasks)`: returns `Math.round((completed / total) * 100)` or `null` when `total === 0`
    - Implement `forCategory(tasks, categoryId)`: filters by category then applies same formula; returns `null` when category has no tasks
    - _Requirements: 6.1, 6.3_

  - [ ]* 5.5 Write property test for progress percentage formula (Property 8)
    - **Property 8: Progress percentage formula invariant**
    - **Validates: Requirements 6.1, 6.3**
    - For any non-empty task array, assert `overall(tasks) === Math.round((completedCount / total) * 100)` and result is an integer in [0, 100]

- [~] 6. Checkpoint — core logic verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement UI_Renderer
  - [~] 7.1 Implement base rendering functions in `js/renderer.js`
    - Implement `renderTask(task)`: builds task `<li>` with checkbox, title, priority badge, due date, edit and delete buttons; applies `.completed` CSS class (strikethrough + opacity ≤ 50%) when `task.completed === true`; uses ARIA labels on icon-only buttons
    - Implement `renderProgressBar(pct)`: builds `<div role="progressbar">` with `aria-valuenow/min/max`; renders "No tasks yet" placeholder when `pct === null`
    - Implement `renderCategoryPanel(category, tasks, progress)`: builds panel with header, "Clear Completed" button, progress bar, and task list; shows "No matching tasks" when filtered task list is empty but category is not
    - _Requirements: 2.4, 2.5, 4.1, 5.6, 6.2, 6.4, 6.6, 7.6_

  - [ ]* 7.2 Write property test for completion status drives visual style (Property 4)
    - **Property 4: Completion status drives visual style**
    - **Validates: Requirements 2.4, 2.5**
    - For any arbitrary task, assert `renderTask` produces an element with `.completed` class and opacity ≤ 50% when `completed === true`, and no such styling when `completed === false`

  - [~] 7.3 Implement notification and prompt functions in `js/renderer.js`
    - Implement `showNotification(msg, type, duration?)`: inserts notification element; `error` stays until dismissed; `warning` persists ≥ 5 s and is user-dismissible; `info` auto-dismisses after 3 s; `loading` stays until resolved
    - Implement `showConfirmPrompt(msg, onConfirm, onCancel)`: renders `role="dialog"` `aria-modal="true"` overlay with confirm/cancel buttons
    - Implement `showEditForm(task, onSubmit, onCancel)`: renders inline form pre-populated with task fields; validates title on submit
    - _Requirements: 1.4, 1.5, 3.1, 4.1, 5.7, 8.4, 10.1, 10.4_

  - [~] 7.4 Implement `renderDashboard(state)` in `js/renderer.js`
    - Full re-render of the summary section (overall progress bar or "No tasks yet") and all category panels using `Filter_Engine.apply` and `Progress_Tracker`
    - Implement the Dashboard summary "Clear All Completed" button
    - _Requirements: 6.2, 6.5, 10.2_

  - [ ]* 7.5 Write unit tests for `UI_Renderer`
    - `renderTask` completed → has `.completed` class; incomplete → does not
    - `renderProgressBar(0)` → empty bar; `renderProgressBar(100)` → full bar; `renderProgressBar(null)` → "No tasks yet" text
    - `showConfirmPrompt` renders `role="dialog"` element
    - _Requirements: 2.4, 2.5, 6.2, 6.6_

- [ ] 8. Implement CSS styles
  - [~] 8.1 Implement base styles and responsive grid in `css/style.css`
    - Dashboard grid: ≥ 2 columns on viewports > 768 px; single-column stacked on ≤ 768 px via CSS media queries (no JS)
    - `.completed` rule: `text-decoration: line-through; opacity: 0.5`
    - Priority badge color-coding (must not rely on color alone — include icon or label)
    - Notification styles for `error`, `warning`, `info`, `loading` types
    - _Requirements: 2.4, 2.5, 9.1, 9.2, 9.3_

  - [~] 8.2 Implement mobile touch target and overflow rules in `css/style.css`
    - Inside `@media (max-width: 768px)`: all buttons, checkboxes, inputs set to `min-width: 44px; min-height: 44px`
    - Ensure no horizontal overflow: `overflow-x: hidden` on container, no fixed-width elements wider than viewport
    - _Requirements: 9.4, 9.5_

- [ ] 9. Implement app.js — bootstrap, event delegation, and write-ahead-rollback wiring
  - [~] 9.1 Implement app bootstrap in `js/app.js`
    - On `DOMContentLoaded`: call `LocalStorage_Manager.load()`; if `null`, call `initialize(defaultCategories)` and show `warning` notification on corruption, or silently initialize on first launch; populate `AppState`; call `UI_Renderer.renderDashboard(AppState)`
    - _Requirements: 8.1, 8.2, 8.4_

  - [~] 9.2 Implement task creation flow in `js/app.js`
    - Wire add-task form submit: validate with `Task_Manager.createTask`; show inline error on `null`; on success show loading indicator, call `LocalStorage_Manager.save`; on failure rollback + error notification; on success re-render affected category panel
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [~] 9.3 Implement task completion toggle flow in `js/app.js`
    - Wire checkbox click via event delegation: snapshot state, call `Task_Manager.toggleComplete`; persist; on failure rollback + error notification; on success update progress bars within 100 ms
    - _Requirements: 2.1, 2.2, 2.3, 6.5_

  - [~] 9.4 Implement task edit flow in `js/app.js`
    - Wire edit button click: call `UI_Renderer.showEditForm`; on submit call `Task_Manager.updateTask`; persist; on failure rollback + error notification; on success move task element to correct panel if category changed, re-render
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [~] 9.5 Implement task deletion flow in `js/app.js`
    - Wire delete button click: call `UI_Renderer.showConfirmPrompt`; on confirm call `Task_Manager.deleteTask`; persist; on failure rollback + error notification; on success remove task element from DOM
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [~] 9.6 Implement category creation and deletion flows in `js/app.js`
    - Wire add-category form: validate with `Category_Manager.validateName`; on success `createCategory`; persist; on failure rollback; re-render new panel
    - Wire delete-category button: show confirmation prompt with cascade warning; on confirm `Category_Manager.deleteCategory` + `Task_Manager.deleteTasksByCategory`; persist; on failure rollback both; re-render
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11_

  - [~] 9.7 Implement filter/sort controls in `js/app.js`
    - Wire status, priority, and sort-by controls: on change update `AppState.filterConfig`; call `UI_Renderer.renderDashboard` within 200 ms; show auto-dismiss `info` notification if render exceeds 200 ms
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

  - [~] 9.8 Implement clear-completed flows in `js/app.js`
    - Wire "Clear Completed" (per-category) and "Clear All Completed" (dashboard) buttons: if no completed tasks in scope show 3-second `info` notification and skip prompt; otherwise show confirmation prompt; on confirm `Task_Manager.deleteCompletedTasks`; persist; on failure rollback; re-render
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

- [ ] 10. Checkpoint — full integration verified
  - Ensure all tests pass, ask the user if questions arise.

  - [ ]* 10.1 Write property test for task creation round-trip persistence (Property 1)
    - **Property 1: Task creation round-trip persistence**
    - **Validates: Requirements 1.1, 1.3**
    - For any valid task params, call `Task_Manager.createTask`, persist with `LocalStorage_Manager.save`, reload with `load()`, assert result includes a task with equivalent title, category, priority, and `completed === false`

  - [ ]* 10.2 Write integration tests for write-ahead rollback
    - Simulate `localStorage.setItem` throwing on task create, toggle, edit, delete, category create, category delete, and clear-completed; assert `AppState` is restored to snapshot and error notification is shown
    - _Requirements: 1.5, 2.3, 3.7, 4.5, 5.5, 5.11, 10.5_

- [~] 11. Final checkpoint — all tests and accessibility verified
  - Ensure all tests pass, ask the user if questions arise.
  - Verify accessibility checklist: all inputs have `<label>`, icon-only buttons have `aria-label`, progress bars have `role="progressbar"` with `aria-valuenow/min/max`, confirmation prompts have `role="dialog"` and `aria-modal="true"`, color is never the sole state indicator.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical milestones
- Property tests use `fast-check` loaded via CDN in a `test/` HTML harness — no build step needed
- Unit tests complement property tests; both live in `test/`
- The write-ahead-with-rollback pattern (snapshot → mutate → persist → rollback on failure) is applied uniformly across all mutation operations in `app.js`
- `localStorage.setItem` is synchronous; the 100 ms persistence requirement is met by design; the loading indicator is a UX affordance shown before the call

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "5.1", "5.4"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.2", "3.3", "3.4", "3.5", "4.2", "5.2", "5.3", "5.5"] },
    { "id": 3, "tasks": ["7.1", "7.4"] },
    { "id": 4, "tasks": ["7.2", "7.3", "8.1"] },
    { "id": 5, "tasks": ["7.5", "8.2"] },
    { "id": 6, "tasks": ["9.1"] },
    { "id": 7, "tasks": ["9.2", "9.3", "9.4", "9.5", "9.6", "9.7", "9.8"] },
    { "id": 8, "tasks": ["10.1", "10.2"] }
  ]
}
```
