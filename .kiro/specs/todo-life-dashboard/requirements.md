# Requirements Document

## Introduction

A To-Do List Life Dashboard is a single-page, client-side web application built with pure HTML, CSS, and Vanilla JavaScript. It provides users with a personal productivity hub where they can manage tasks organized by life categories (e.g., Work, Personal, Health, Learning), track completion progress, and maintain a clean visual overview of their daily and ongoing responsibilities. All data is persisted in the browser's Local Storage — no server or login required.

## Glossary

- **Dashboard**: The main single-page view of the application presenting all life category panels and summary statistics.
- **Task**: A single to-do item with a title, optional due date, priority level, and completion status.
- **Category**: A named grouping of tasks representing a life area (e.g., Work, Personal, Health, Learning).
- **LocalStorage_Manager**: The module responsible for reading and writing all application data to the browser's Local Storage API.
- **Task_Manager**: The module responsible for creating, updating, deleting, and querying tasks.
- **Category_Manager**: The module responsible for creating, updating, deleting, and querying categories.
- **UI_Renderer**: The module responsible for rendering the DOM based on application state.
- **Filter_Engine**: The module responsible for filtering and sorting task lists based on user-selected criteria.
- **Progress_Tracker**: The module responsible for computing and displaying completion statistics.

---

## Requirements

### Requirement 1: Task Creation

**User Story:** As a user, I want to add new tasks with relevant details, so that I can track what I need to do.

#### Acceptance Criteria

1. WHEN the user submits the add-task form, THE Task_Manager SHALL create a new task with a unique ID, title (1–100 characters), category, priority, optional due date, and a default completion status of false.
2. IF the task title field is empty when the form is submitted, THEN THE UI_Renderer SHALL display an inline validation error message and prevent task creation.
3. WHEN a task is successfully created, THE LocalStorage_Manager SHALL persist the updated task list to Local Storage within 100ms.
4. IF persistence to Local Storage exceeds 100ms, THE UI_Renderer SHALL display a loading indicator until persistence completes.
5. IF Local Storage write fails entirely, THEN THE UI_Renderer SHALL display an error message and THE Task_Manager SHALL remove the newly created task from in-memory state.
6. WHEN a task is successfully created AND persistence has completed, THE UI_Renderer SHALL append the new task to the category panel matching the task's assigned category without requiring a page reload.
7. THE Task_Manager SHALL accept and store exactly three priority values: Low, Medium, and High.

---

### Requirement 2: Task Completion

**User Story:** As a user, I want to mark tasks as complete or incomplete, so that I can track my progress.

#### Acceptance Criteria

1. WHEN the user clicks the completion checkbox on a task, THE Task_Manager SHALL toggle the task's completion status between true and false.
2. WHEN a task's completion status is toggled, THE LocalStorage_Manager SHALL persist the updated task list to Local Storage within 100ms.
3. IF Local Storage write fails when persisting a toggled completion status, THEN THE Task_Manager SHALL revert the in-memory completion status to its previous value AND THE UI_Renderer SHALL display an error notification to the user.
4. WHEN a task is marked complete, THE UI_Renderer SHALL apply strikethrough styling to the task title and reduce the task element's opacity to 50% or less.
5. WHEN a task is marked incomplete, THE UI_Renderer SHALL remove the strikethrough styling from the task title and restore the task element's opacity to 100%.

---

### Requirement 3: Task Editing

**User Story:** As a user, I want to edit existing tasks, so that I can update details as my priorities change.

#### Acceptance Criteria

1. WHEN the user clicks the edit action on a task, THE UI_Renderer SHALL display an editable form pre-populated with the task's current title, priority, category, and due date.
2. IF the edited task title is empty when the edit form is submitted, THEN THE UI_Renderer SHALL display an inline validation error and THE Task_Manager SHALL NOT update the task.
3. WHEN the user submits the edit form and the title is non-empty, THE Task_Manager SHALL update the task with the new title, priority, category, and due date values.
4. WHEN a task is successfully updated, THE LocalStorage_Manager SHALL persist the updated task list to Local Storage within 100ms.
5. IF a task's category is changed during editing, THE UI_Renderer SHALL move the task element to the category panel matching the new category without requiring a page reload.
6. WHEN a task is successfully updated and persistence completes, THE UI_Renderer SHALL reflect the new task details in the correct category panel without requiring a page reload.
7. IF Local Storage write fails when persisting an edited task, THEN THE Task_Manager SHALL revert the in-memory task data to its previous values AND THE UI_Renderer SHALL display an error notification.

---

### Requirement 4: Task Deletion

**User Story:** As a user, I want to delete tasks I no longer need, so that my dashboard stays relevant and uncluttered.

#### Acceptance Criteria

1. WHEN the user clicks the delete action on a task, THE UI_Renderer SHALL display a confirmation prompt before deletion.
2. WHEN the user cancels the confirmation prompt, THE Task_Manager SHALL not remove the task and THE UI_Renderer SHALL dismiss the prompt with no changes.
3. WHEN the user confirms deletion, THE Task_Manager SHALL remove the task from the task list.
4. WHEN a task is deleted, THE LocalStorage_Manager SHALL persist the updated task list to Local Storage within 100ms.
5. IF persistence to Local Storage fails after deletion, THEN THE Task_Manager SHALL restore the task to the in-memory task list AND THE UI_Renderer SHALL display an error notification to the user.
6. WHEN a task is confirmed deleted and persistence succeeds, THE UI_Renderer SHALL remove the task element from the DOM without requiring a page reload.

---

### Requirement 5: Category Management

**User Story:** As a user, I want to organize tasks into life categories, so that I can see different areas of my life at a glance.

#### Acceptance Criteria

1. THE Dashboard SHALL display a default set of categories: Work, Personal, Health, and Learning, on first launch.
2. WHEN the user creates a new category, THE Category_Manager SHALL add it with a unique ID and a user-provided name of 1–50 characters; duplicate names are permitted as long as each category has a unique ID.
3. IF a category name is empty or exceeds 50 characters, THEN THE UI_Renderer SHALL display a single validation error message and prevent creation.
4. WHEN a category is created, THE LocalStorage_Manager SHALL persist the updated category list to Local Storage within 100ms.
5. IF Local Storage write fails when persisting a new category, THEN THE Category_Manager SHALL remove the new category from in-memory state AND THE UI_Renderer SHALL display an error notification.
6. WHEN a category is created and persistence succeeds, THE UI_Renderer SHALL render a new category panel on the Dashboard without requiring a page reload.
7. WHEN the user deletes a category, THE UI_Renderer SHALL display a confirmation prompt explicitly stating that all tasks within the category will also be permanently deleted.
8. WHEN the user confirms category deletion, THE Category_Manager SHALL remove the category from the category list.
9. WHEN the user confirms category deletion, THE Task_Manager SHALL remove all tasks whose category ID matches the deleted category's ID.
10. WHEN a category is deleted, THE LocalStorage_Manager SHALL persist the updated categories and tasks to Local Storage within 100ms.
11. IF Local Storage write fails when persisting a category deletion, THEN THE Category_Manager SHALL restore the deleted category and THE Task_Manager SHALL restore all associated tasks, AND THE UI_Renderer SHALL display an error notification.

---

### Requirement 6: Progress Tracking

**User Story:** As a user, I want to see my overall and per-category task completion progress, so that I can stay motivated and identify areas needing attention.

#### Acceptance Criteria

1. THE Progress_Tracker SHALL compute overall completion percentage as: (number of completed tasks / total number of tasks) × 100, rounded to the nearest integer.
2. WHILE the total number of tasks is zero, THE UI_Renderer SHALL display "No tasks yet" and hide the overall progress bar in the Dashboard summary section.
3. THE Progress_Tracker SHALL compute a per-category completion percentage for each category using the same formula applied only to tasks within that category.
4. WHEN the Dashboard loads OR WHEN any task's completion status changes AND the category contains at least one task, THE UI_Renderer SHALL display the per-category completion percentage and a corresponding progress bar within each category panel.
5. WHEN any task's completion status changes, THE UI_Renderer SHALL update all affected progress bars and percentages within 100ms.
6. WHILE a category contains zero tasks, THE UI_Renderer SHALL display "No tasks yet" and hide the progress bar within that category panel.

---

### Requirement 7: Task Filtering and Sorting

**User Story:** As a user, I want to filter and sort tasks, so that I can focus on what matters most at any given time.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Filter_Engine SHALL default to showing All statuses, All priorities, and sorting by creation date (newest first).
2. THE Filter_Engine SHALL support filtering tasks by status: All, Active (incomplete), or Completed; AND simultaneously by priority: All, Low, Medium, or High; with both filters applied together using AND logic.
3. THE Filter_Engine SHALL support sorting tasks by exactly one of: due date (ascending), priority (High → Medium → Low), or creation date (newest first).
4. WHEN the user selects a filter or sort option, THE UI_Renderer SHALL re-render the visible task list within 200ms.
5. IF re-rendering the task list exceeds 200ms, THEN THE UI_Renderer SHALL display a notification that auto-dismisses after 3 seconds.
6. WHEN a filter is active that matches no tasks in a category panel, THE UI_Renderer SHALL display a "No matching tasks" message within that panel.
7. WHEN the user clears or resets a filter, THE UI_Renderer SHALL remove the "No matching tasks" message and re-render all tasks matching the updated filter state.

---

### Requirement 8: Data Persistence

**User Story:** As a user, I want my tasks and categories to be saved automatically, so that my data is available when I return to the app.

#### Acceptance Criteria

1. WHEN the application loads, THE LocalStorage_Manager SHALL read all tasks and categories from Local Storage under the key `todo_life_dashboard` and provide them to the UI_Renderer.
2. WHEN no data exists in Local Storage on first launch, THE LocalStorage_Manager SHALL attempt to initialize storage with the default categories (Work, Personal, Health, Learning) and an empty task list; IF initialization fails, THE LocalStorage_Manager SHALL leave storage unchanged and THE Dashboard SHALL render without default categories, allowing the user to create them manually.
3. THE LocalStorage_Manager SHALL store all data serialized as JSON under the single fixed key `todo_life_dashboard`.
4. IF Local Storage data is corrupted (unparseable JSON or schema mismatch), THEN THE LocalStorage_Manager SHALL discard the invalid data, reinitialize storage with default categories and an empty task list, and THE UI_Renderer SHALL display a non-blocking warning notification that persists for at least 5 seconds and is user-dismissible.
5. IF a Local Storage write operation fails due to quota exceeded or storage unavailability, THEN THE LocalStorage_Manager SHALL preserve the existing stored data unchanged, AND THE UI_Renderer SHALL display an error notification informing the user that data could not be saved.

---

### Requirement 9: Responsive Layout

**User Story:** As a user, I want the dashboard to work on different screen sizes, so that I can use it on desktop and mobile devices.

#### Acceptance Criteria

1. THE Dashboard SHALL render a grid layout with a minimum of 2 columns on viewports wider than 768px.
2. THE Dashboard SHALL render a single-column stacked layout on viewports 768px wide or narrower.
3. THE UI_Renderer SHALL implement layout changes exclusively through CSS media queries with no JavaScript involvement in layout switching.
4. WHILE the viewport width is 768px or narrower, THE UI_Renderer SHALL ensure all interactive elements (buttons, checkboxes, inputs) have a minimum touch target size of 44×44 CSS pixels.
5. WHILE the viewport width is 768px or narrower, THE Dashboard SHALL not produce horizontal overflow, ensuring all content fits within the viewport width without horizontal scrolling.

---

### Requirement 10: Clear Completed Tasks

**User Story:** As a user, I want to bulk-clear completed tasks from a category or from the entire dashboard, so that I can archive finished work quickly.

#### Acceptance Criteria

1. WHEN the user clicks "Clear Completed" within a category panel, THE UI_Renderer SHALL display a confirmation prompt before removing tasks.
2. WHEN the user clicks "Clear All Completed" on the Dashboard summary, THE UI_Renderer SHALL display a confirmation prompt before removing tasks.
3. WHEN the user confirms a clear action, THE Task_Manager SHALL remove all completed tasks from the targeted scope (category or all categories).
4. IF no completed tasks exist in the targeted scope when a clear action is triggered, THEN THE UI_Renderer SHALL display a notification for 3 seconds informing the user there are no completed tasks to clear, and no confirmation prompt shall be shown.
5. WHEN completed tasks are cleared and confirmed, THE LocalStorage_Manager SHALL persist the updated task list to Local Storage within 100ms.
6. WHEN completed tasks are cleared, THE UI_Renderer SHALL remove the deleted task elements from the DOM without requiring a page reload.
