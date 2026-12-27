# Changelog

## 1.1.4 - 2026-12-28

- If another tab changed the board, a warning prevents overwriting those changes and lets you download the current draft as JSON.

## 1.1.3 - 2026-12-27

- The board warns you if edits or placements cannot be saved. Keep the tab open and retry or export a JSON backup.

## 1.1.2 - 2026-12-26

- Separate board details and completion buttons and hide decorative grid cells from assistive technology.

## Unreleased

- Place the version and app license in the desktop footer. Make version details, source and the license available offline in Help on phones and desktops.
- Add a version-only copy action with a manual fallback when clipboard access is denied.

## 1.1.1

- Save a confirmed JSON or URL backup before replacing the working board. If the browser refuses the write, keep the current data and Undo, and show a localized failure message instead of reporting a successful restore.

## 1.1.0

- Keep the grabbed point under the pointer while dragging. Show the proposed board position with a solid outline or mark invalid positions with a dashed, hatched outline.
- Show the insertion gap in Cards and Rows. On touchscreens, drag the handle to reorder or swipe the title to scroll. Keep hidden tasks in their relative order when a filter is active.
- Cancel interrupted drags without saving a partial change. Check for newer saved data before accepting a drop.
- Group board sizing and JSON controls in **Board & data**. Separate the URL warning and the destructive reset action.
- Build a versioned tag and GitHub Release from a verified version increase on `main`.
- Keep every placed task on the board when using **Compact**. Try a second packing order if needed and preserve the existing Undo when no layout changes.
- Ask before replacing data from a JSON backup. Show task counts, history counts and board dimensions before restoring.
- Keep custom size fields open when an intermediate value matches a preset.
- Simplify the task and history cards while retaining their actions and status indicators.
- Remove the header version and subtitle. Replace the extra headline and introductory copy with one sentence in Japanese and English.
- Show the version, MIT license and GitHub link in the desktop footer. Keep the footer and local-processing badge hidden on phones.
- End Help with **About this app** on all screen sizes, including the version, full MIT license and UTC build time.
- Move the Cards/Rows toggle next to search and keep filters and task actions from overflowing their panel.
- Make **Add task** easier to reach on the mobile Board, including in landscape. Keep the Board selected through rotation, label the submit action **Place on board**, and show placement errors above the buttons without losing the draft.
- Keep long task names inside dialogs and use the singular “1 task” and “1 cell” in English.

## 1.0.5 - 2026-10-11

- Lock document scrolling behind native dialogs without changing their existing card/header layout, task behavior, or dismissal handlers.
- Synchronize initial header and build-information version labels with the release configuration.
- Add modal-layout contracts, keyboard child-action bubbling regressions, and Japanese/English Help guidance; preserve the existing local-processing shield.

### Earlier changes already included in the v1.0.5 tag

- Normalize mobile text-size adjustment without restricting zoom and keep the English product-name language stable across JA/EN switches.
- Restore the detailed Help/basic-operation prose at the user’s request, retaining the earlier removal of language-switch and Help-dismissal instructions.
- Add a mobile Board entry point for the existing task form; saving keeps Board selected and places the task directly using existing first-fit rules. No-fit validation retains the draft without creating a task; creation and placement share one Undo. List Add and Duplicate remain unplaced.
- Scroll mobile tabs to the selected content panel below the sticky header instead of the page intro, including short panels and reduced-motion preferences.
- Shorten the Japanese headline, remove redundant language/dismissal Help copy in both languages, and hide the app footer on smartphones.
- Add source/readable/download regression coverage for mobile navigation, Board Add/cancel/capacity, and copy/layout parity.
- Added a session-only Important-only task-list filter that combines with placement status and title/note search in Japanese/English, without altering task order, board data, or complete backups.
- Fixed Reset all leaving a stale status-filter highlight; filter buttons now render their active and pressed states from current filter state.
- Fixed Mini board completion Undo appending tasks out of order. It now restores the original list index while retaining intervening edits and placement/capacity protection.
- Added Duplicate to active-task and completion-history details, using the existing Add form and save Undo. Copies start unplaced with a fresh identity and preserve title, note, size, and Important.
- Guarded the 500-record active/history limits for Add, Duplicate, Restore, Mini Undo, and Complete, preserving data instead of silently losing records after reload.
- Made JSON/URL restoration transactional: reject malformed or duplicate-ID data, ignore stale reads, and clear stale dialogs/Undo after replacement.
- Fixed Enter/Space on board completion controls and stale main-window Undo after Mini board Undo.
- Fixed legacy sample detection so explicitly normal tasks, including sample copies, stay normal after reload, Undo, and JSON restore.
- Added dependency-free task-flow regression tests and Japanese/English guidance.

## 1.0.4 - 2026-10-09

- Normalize brand icon backgrounds to #16624f with exact 25% corner radii across SVG assets, header icons, and embedded favicons, preserving existing artwork.
- Add focused brand representation regression checks.

## 1.0.3 - 2026-10-07

- Normalize the header language target to EN / JA with matching localized accessible labels and tooltips. Keep local-processing and Help text localized.
- Add regression coverage for repeated language switches preserving working data, filters, and Undo.

## 1.0.2 - 2026-08-26
- Board tiles now preview task notes when enough space is available, with the visible line count adapting to each rendered tile size.
- Mini board tiles now show the same kind of space-aware note preview.
- Added a prominent **Clear sample data** banner to the task list while built-in samples remain; edited/user-created tasks are preserved and cleanup supports Undo.
- Reset-all confirmation now explicitly explains that the built-in sample data will be recreated.
- Hide the Mini board button entirely when Document Picture-in-Picture is unavailable.
- Added local PNG export for the current capacity board, preserving task geometry, Important colors, titles, note previews, and usage while omitting interactive controls.
- Added an optional URL backup for small data sets while keeping JSON as the recommended primary backup. URL data is gzip-compressed, Base64URL-encoded, stored only in the fragment, and restored only after confirmation.
- Board-to-board drag moves no longer show the placement toast; placement feedback is reserved for tasks newly added to the board.
- Refreshed Japanese/English screenshots, README documentation, release metadata, and standalone artifacts for v1.0.2.

## 1.0.1 - 2026-08-26
- Added a compact single-row task-list view alongside the existing card view, with the preferred view stored locally.
- Added an explicit Complete action to task-list entries and explicit Details actions to both active tasks and completion-history entries.
- Changed capacity-board interaction to a clearer model: tap/click opens task details, while movement is drag-only; a short interaction hint is shown above the board.
- Added collapsible desktop task-list and completion-history panels. The task list starts open and completion history starts closed.
- Added atomic mobile multi-task placement: selected unplaced tasks are simulated first and are placed only when the entire selection fits.
- Hardened board drag-and-drop across mobile and desktop layouts, including Pointer Events, Touch Events fallback, pointer-capture loss, and responsive layout switching.
- Improved action icons for place, remove, and complete so the task list matches the board interaction language more closely.
- Added elapsed days to active-task details while keeping completion-history details focused on completion time.
- Removed decorative note treatment from task details and removed Browser Kitty branding from the footer.
- Fixed persistence after unplacing and deleting tasks, and removed a duplicate heading ID found during release checks.
- Refreshed Japanese/English screenshots, README documentation, release metadata, and standalone artifacts for v1.0.1.

## 1.0.0 - 2026-08-26
- Initial Task Packing release with an independent task list and finite capacity board.
- Default 5×5 board with 4×4 / 5×5 / 7×7 / 9×9 presets and custom 3–16 row/column sizes.
- Variable task sizing, Important tasks, notes, capacity metrics, largest-free-rectangle analysis, and deterministic compact/repack.
- Drag placement and movement on desktop, task-list reordering, board → list unplacement, and active ↔ completion-history workflows.
- Task-list and in-board completion controls with toast Undo.
- Separate completion history with restore, per-entry delete + Undo, and confirmation-based Clear all.
- Optional always-on-top Mini board using Document Picture-in-Picture, including completion and latest-completion Undo.
- Local persistence and schema version 1 JSON backup/restore.
- Responsive mobile navigation, Japanese/English UI, single-HTML distribution, and runtime network blocking.
