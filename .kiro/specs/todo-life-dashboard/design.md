# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a single-page, client-side web application built with pure HTML, CSS, and Vanilla JavaScript — no frameworks, no build tools, no server. All application data lives in the browser's `localStorage` under the single key `todo_life_dashboard`.

The app lets users manage tasks grouped into life-area categories (Work, Personal, Health, Learning, and any user-created ones), track per-category and overall completion progress, filter/sort tasks, and bulk-clear finished work. It must work responsively on desktop and mobile.

### Key Design Goals

- **Zero dependencies** — pure HTML/CSS/JS; no npm, no bundler, no library.
- **Module pattern** — each named module from the glossary maps to a JavaScript object/module with a single, clear responsibility.
- **State-first rendering** — the UI is always rendered from an in-memory state object; localStorage is only ever read on load and written on mutation.
- **Fail-safe persistence** — every write is guarded: if it fails, the in-memory state is rolled back and the user is notified.
- **Accessibility** — semantic HTML, ARIA labels, and minimum 44×44 px touch targets on mobile.

---

## Architecture

The application follows a simple **MVC-like layered architecture**:

```
┌──────────────────────────────────────────────────────┐
│                     index.html                        │
│  (single HTML entry point, inline <script type=module>│
└─────────────────────────┬────────────────────────────┘
                          │ imports
          ┌───────────────▼──────────────────┐
          │           app.js (bootstrap)      │
          │  orchestrates modules, wires      │
          │  event listeners, initial render  │
          └──┬──────┬──────┬──────┬──────────┘
             │      │      │      │
    ┌────────▼─┐ ┌──▼───┐ ┌▼────┐ ┌▼────────────┐
    │Task_     │ │Cat_  │ │Fil- │ │Progress_    │
    │Manager   │ │Mgr   │ │ter_ │ │Tracker      │
    │          │ │      │ │Eng. │ │             │
    └────┬─────┘ └──┬───┘ └──┬──┘ └──────┬──────┘
         │          │        │            │
         └──────────┴────────┴────────────┘
                        │ read/write state
                  ┌─────▼──────┐
                  │  AppState  │  (in-memory singleton)
                  └─────┬──────┘
                        │ sync
                  ┌─────▼──────┐
                  │LocalStorage│
                  │  _Manager  │
                  └────────────┘
                        │ DOM mutations
                  ┌─────▼──────┐
                  │UI_Renderer │
                  └────────────┘
```

### Module Responsibilities

| Module | File | Responsibility |
|---|---|---|
| `LocalStorage_Manager` | `js/storage.js` | Read/write JSON to `localStorage['todo_life_dashboard']` |
| `Task_Manager` | `js/taskManager.js` | CRUD for tasks, in-memory task list |
| `Category_Manager` | `js/categoryManager.js` | CRUD for categories, in-memory category list |
| `Filter_Engine` | `js/filterEngine.js` | Filter and sort a task array given a filter config |
| `Progress_Tracker` | `js/progressTracker.js` | Compute overall and per-category percentages |
| `UI_Renderer` | `js/renderer.js` | Build/update DOM from AppState |
| `AppState` | `js/state.js` | Single source of truth (tasks[], categories[], filterConfig) |
| `app.js` | `js/app.js` | Bootstrap, event delegation, wires all modules together |

---

## Components and Interfaces

### AppState (state.js)

Singleton holding the complete runtime state. All modules read from and write to this object; `UI_Renderer` re-renders from it after every mutation.

```js
// AppState shape
{
  categories: Category[],
  tasks: Task[],
  filterConfig: FilterConfig,
  uiFlags: {
    isLoading: boolean,
    editingTaskId: string | null
  }
}
```

### LocalStorage_Manager (storage.js)

```js
LocalStorage_Manager.load()
  → { categories: Category[], tasks: Task[] } | null

LocalStorage_Manager.save(state)
  → { success: boolean, error?: Error }

LocalStorage_Manager.initialize(defaultCategories)
  → { success: boolean, error?: Error }
```

- All reads/writes use `JSON.parse` / `JSON.stringify` under `todo_life_dashboard`.
- Returns a plain result object; never throws.
- Schema validation on load: checks that parsed value has `categories` array and `tasks` array; if not, triggers reinitialization.

### Task_Manager (taskManager.js)

```js
Task_Manager.createTask(params)     → Task
Task_Manager.updateTask(id, params) → Task | null
Task_Manager.deleteTask(id)         → boolean
Task_Manager.toggleComplete(id)     → Task | null
Task_Manager.getTasksByCategory(categoryId) → Task[]
Task_Manager.deleteTasksByCategory(categoryId) → number  // returns count removed
Task_Manager.deleteCompletedTasks(categoryId?) → number  // scope: category or all
```

Each method mutates `AppState.tasks` and returns the result synchronously. Persistence is called immediately after by the caller (`app.js`), not inside the manager — this keeps the manager pure and testable.

### Category_Manager (categoryManager.js)

```js
Category_Manager.createCategory(name)  → Category
Category_Manager.deleteCategory(id)    → boolean
Category_Manager.getAll()              → Category[]
Category_Manager.validateName(name)    → { valid: boolean, error?: string }
```

Same pattern: mutates `AppState.categories`, persistence handled by caller.

### Filter_Engine (filterEngine.js)

```js
Filter_Engine.apply(tasks, filterConfig) → Task[]
Filter_Engine.defaultConfig()           → FilterConfig
```

Pure function — takes an array and a config, returns a new filtered/sorted array. No side effects.

### Progress_Tracker (progressTracker.js)

```js
Progress_Tracker.overall(tasks)                   → number  // 0–100 integer
Progress_Tracker.forCategory(tasks, categoryId)   → number  // 0–100 integer
```

Pure functions. When `tasks.length === 0` (or category task count is 0), returns `null` to signal "no tasks" rather than 0%.

### UI_Renderer (renderer.js)

```js
UI_Renderer.renderDashboard(state)          → void  // full re-render
UI_Renderer.renderCategoryPanel(category, tasks, progress) → HTMLElement
UI_Renderer.renderTask(task)                → HTMLElement
UI_Renderer.renderProgressBar(pct)          → HTMLElement
UI_Renderer.showNotification(msg, type, duration?) → void
UI_Renderer.showConfirmPrompt(msg, onConfirm, onCancel) → void
UI_Renderer.showEditForm(task, onSubmit, onCancel) → void
```

Uses DOM APIs only (`document.createElement`, `innerHTML` for templates). Event listeners are attached via event delegation in `app.js`, not in the renderer.

---

## Data Models

### Task

```js
{
  id: string,              // crypto.randomUUID() or Date.now() fallback
  title: string,           // 1–100 characters
  categoryId: string,      // foreign key → Category.id
  priority: 'Low' | 'Medium' | 'High',
  dueDate: string | null,  // ISO 8601 date string, e.g. "2025-12-31"
  completed: boolean,      // default: false
  createdAt: string        // ISO 8601 datetime, set at creation
}
```

### Category

```js
{
  id: string,     // crypto.randomUUID() or Date.now() fallback
  name: string    // 1–50 characters
}
```

### FilterConfig

```js
{
  status: 'All' | 'Active' | 'Completed',  // default: 'All'
  priority: 'All' | 'Low' | 'Medium' | 'High',  // default: 'All'
  sortBy: 'dueDate' | 'priority' | 'createdAt'   // default: 'createdAt'
}
```

### LocalStorage Envelope

```js
// Stored under key: "todo_life_dashboard"
{
  categories: Category[],
  tasks: Task[]
}
```

### Priority Sort Order

For `sortBy: 'priority'`, the sort weight is: `High = 0`, `Medium = 1`, `Low = 2` (ascending → High first).

### Default Categories (seeded on first launch)

```js
[
  { id: 'cat-work',     name: 'Work' },
  { id: 'cat-personal', name: 'Personal' },
  { id: 'cat-health',   name: 'Health' },
  { id: 'cat-learning', name: 'Learning' }
]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task creation round-trip persistence

*For any* valid task (non-empty title of 1–100 characters, valid category, valid priority), creating the task and then reading all tasks from the persisted localStorage state SHALL return a collection that includes a task with an equivalent title, category, priority, and completion status of `false`.

**Validates: Requirements 1.1, 1.3**

---

### Property 2: Empty/whitespace task title rejection

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), attempting to create a task using that string as the title SHALL be rejected — the task list SHALL remain unchanged in both length and content.

**Validates: Requirements 1.2, 3.2**

---

### Property 3: Completion toggle is an involution

*For any* task, toggling its completion status twice SHALL return the task to its original completion state. In other words, `toggle(toggle(task)).completed === task.completed`.

**Validates: Requirements 2.1**

---

### Property 4: Completion status drives visual style

*For any* task rendered by `UI_Renderer.renderTask`, if `task.completed === true` then the rendered element SHALL have strikethrough styling on the title and opacity ≤ 50%; if `task.completed === false` the element SHALL have no strikethrough and opacity of 100%.

**Validates: Requirements 2.4, 2.5**

---

### Property 5: LocalStorage round-trip preserves data fidelity

*For any* valid AppState containing arbitrary tasks and categories, serializing with `LocalStorage_Manager.save` and then loading with `LocalStorage_Manager.load` SHALL produce an object structurally equivalent to the original (same task IDs, titles, priorities, dates, completion statuses, and category IDs).

**Validates: Requirements 8.1, 8.3**

---

### Property 6: Filter AND logic — only matching tasks are shown

*For any* task list and any `FilterConfig` with both a status filter and a priority filter, every task returned by `Filter_Engine.apply` SHALL satisfy both the status criterion AND the priority criterion simultaneously; no task that fails either criterion SHALL appear in the result.

**Validates: Requirements 7.2**

---

### Property 7: Sort stability — priority order is preserved

*For any* task list sorted by `sortBy: 'priority'`, all High-priority tasks SHALL appear before all Medium-priority tasks, and all Medium-priority tasks SHALL appear before all Low-priority tasks in the returned array.

**Validates: Requirements 7.3**

---

### Property 8: Progress percentage formula invariant

*For any* non-empty task list, `Progress_Tracker.overall(tasks)` SHALL equal `Math.round((completedCount / totalCount) * 100)` where `completedCount` is the number of tasks with `completed === true` and `totalCount` is `tasks.length`. The result SHALL always be an integer in the range [0, 100].

**Validates: Requirements 6.1, 6.3**

---

### Property 9: Clear completed is idempotent

*For any* task list, calling `Task_Manager.deleteCompletedTasks()` twice in succession SHALL produce the same resulting task list as calling it once — the second call SHALL find no completed tasks to remove.

**Validates: Requirements 10.3**

---

### Property 10: Category deletion cascades to tasks

*For any* category with an arbitrary set of associated tasks, deleting that category SHALL result in a task list containing no tasks whose `categoryId` matches the deleted category's `id`.

**Validates: Requirements 5.8, 5.9**

---

## Error Handling

### Persistence Failure Strategy

Every mutation follows a **write-ahead with rollback** pattern:

```
1. Capture snapshot of current state (deep clone)
2. Mutate in-memory AppState
3. Attempt LocalStorage_Manager.save()
4. IF save fails:
   a. Restore AppState from snapshot
   b. Re-render UI from restored state
   c. Show error notification
5. ELSE re-render UI from new state
```

This pattern is used uniformly across task create, update, delete, toggle, category create, category delete, and clear-completed operations.

### Error Notification Levels

| Type | Duration | Dismissible | Example |
|---|---|---|---|
| `error` | until dismissed | yes | "Failed to save — changes were reverted" |
| `warning` | 5+ seconds | yes | "Data was corrupted and has been reset" |
| `info` | 3 seconds | auto-dismiss | "No completed tasks to clear" |
| `loading` | until resolved | no | Spinner while `save()` is pending |

### LocalStorage Corruption Recovery

On app load:
1. `LocalStorage_Manager.load()` attempts `JSON.parse`.
2. If parse fails or schema check fails (no `.categories` array / no `.tasks` array), the manager calls `initialize()` with default categories.
3. `UI_Renderer` shows a `warning` notification: "Your saved data was unreadable and has been reset to defaults."
4. App proceeds normally with default state.

### Quota Exceeded

`localStorage.setItem` can throw `DOMException` (QuotaExceededError). `LocalStorage_Manager.save()` wraps all writes in `try/catch`, returns `{ success: false, error }`, and never throws. The caller handles rollback.

### 100ms Persistence Threshold (Requirements 1.3, 2.2, etc.)

`localStorage.setItem` is synchronous in all browsers and typically completes in < 1ms for data sizes expected here (a few KB). The 100ms requirement is therefore met by design. The loading indicator (Req 1.4) is shown as a brief spinner before the save call and removed after — this is a UX affordance rather than an async wait.

---

## Testing Strategy

### Overview

Testing is split between **unit/property tests** for pure logic modules and **integration/example tests** for rendering and persistence behavior. Because this is a pure-JS no-build project, tests are written using the [**fast-check**](https://github.com/dubzzz/fast-check) property-based testing library loaded via CDN, and a minimal test harness (e.g., a small `test.html` file).

### Modules Suitable for Property-Based Testing

| Module | Rationale |
|---|---|
| `Filter_Engine` | Pure function — input space is large (any task array × any FilterConfig) |
| `Progress_Tracker` | Pure arithmetic — properties hold for all non-negative integer inputs |
| `Task_Manager` (logic only) | State mutations with clear pre/post conditions |
| `LocalStorage_Manager` (mocked storage) | Serialization round-trip; mock `localStorage` to avoid side effects |

### Unit Test Coverage (example-based)

- `UI_Renderer.renderTask`: verify that a completed task has `.completed` CSS class; that an incomplete task does not.
- `UI_Renderer.renderProgressBar`: verify that `pct = 0` renders an empty bar and `pct = 100` renders a full bar.
- `Category_Manager.validateName`: verify empty string → invalid; 50-char string → valid; 51-char string → invalid.
- `LocalStorage_Manager.load`: verify corrupted JSON returns `null`; missing schema keys return `null`.
- Default category seeding on first load.
- Confirmation prompt shown before delete/clear actions.
- `Filter_Engine.apply` with no filters returns all tasks (regression: defaults are preserved).

### Property-Based Test Configuration

- **Library**: `fast-check` (loaded via CDN, no build step)
- **Minimum iterations**: 100 per property
- **Tag format**: `// Feature: todo-life-dashboard, Property N: <property_text>`

#### Property Test Sketches

```js
// Property 2: Empty/whitespace task title rejection
// Feature: todo-life-dashboard, Property 2: whitespace task title rejection
fc.assert(fc.property(
  fc.stringMatching(/^\s+$/),  // any whitespace-only string
  (title) => {
    const before = [...AppState.tasks];
    const result = Task_Manager.createTask({ title, ... });
    expect(result).toBeNull();
    expect(AppState.tasks).toEqual(before);
  }
), { numRuns: 100 });

// Property 3: Completion toggle is an involution
// Feature: todo-life-dashboard, Property 3: toggle is involution
fc.assert(fc.property(
  fc.record({ id: fc.uuid(), title: fc.string(), completed: fc.boolean(), ... }),
  (task) => {
    const original = task.completed;
    Task_Manager.toggleComplete(task.id);
    Task_Manager.toggleComplete(task.id);
    expect(AppState.tasks.find(t => t.id === task.id).completed).toBe(original);
  }
), { numRuns: 100 });

// Property 5: LocalStorage round-trip
// Feature: todo-life-dashboard, Property 5: localStorage round-trip
fc.assert(fc.property(
  fc.array(taskArbitrary),
  fc.array(categoryArbitrary),
  (tasks, categories) => {
    LocalStorage_Manager.save({ tasks, categories });
    const loaded = LocalStorage_Manager.load();
    expect(loaded.tasks).toEqual(tasks);
    expect(loaded.categories).toEqual(categories);
  }
), { numRuns: 100 });

// Property 6: Filter AND logic
// Feature: todo-life-dashboard, Property 6: filter AND logic
fc.assert(fc.property(
  fc.array(taskArbitrary),
  filterConfigArbitrary,
  (tasks, config) => {
    const result = Filter_Engine.apply(tasks, config);
    result.forEach(task => {
      if (config.status !== 'All') {
        const expectedCompleted = config.status === 'Completed';
        expect(task.completed).toBe(expectedCompleted);
      }
      if (config.priority !== 'All') {
        expect(task.priority).toBe(config.priority);
      }
    });
  }
), { numRuns: 100 });

// Property 8: Progress percentage formula
// Feature: todo-life-dashboard, Property 8: progress percentage formula
fc.assert(fc.property(
  fc.array(taskArbitrary, { minLength: 1 }),
  (tasks) => {
    const pct = Progress_Tracker.overall(tasks);
    const expected = Math.round(
      (tasks.filter(t => t.completed).length / tasks.length) * 100
    );
    expect(pct).toBe(expected);
    expect(pct).toBeGreaterThanOrEqual(0);
    expect(pct).toBeLessThanOrEqual(100);
  }
), { numRuns: 100 });
```

### Responsive Layout Testing

Manually verified at:
- 320 px width (small mobile)
- 768 px width (breakpoint boundary)
- 1024 px width (tablet/desktop)

Using browser DevTools device emulation. CSS-only — no JS layout tests needed.

### Accessibility Checklist

- All form inputs have associated `<label>` elements.
- Buttons have descriptive `aria-label` attributes where icon-only.
- Progress bars use `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`.
- Confirmation prompts use `role="dialog"` and `aria-modal="true"`.
- Color is never the sole indicator of state (strikethrough + opacity also used for completed tasks).
