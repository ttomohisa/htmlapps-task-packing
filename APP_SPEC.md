# APP_SPEC.md

## 1. Product identity

- **Working name:** Task Packing
- **Current implementation version:** v1.1.1
- **One-sentence purpose:** Give tasks physical size and fit them onto a finite board so capacity is visible before more work is accepted.
- **Primary users:** Individuals who want a lightweight local-first alternative to endless task backlogs.
- **Build outputs:** `dist/index.html` and `dist/index.self-extract.html`. Copy the former to `task-packing.html` for the checked-in download. A version increase on `main` triggers validation, a `v<version>` tag on that exact commit, and a GitHub Release with both versioned HTML files, a ZIP and `SHA256SUMS.txt`.

## 2. Problem and outcome

Normal ToDo lists can grow without limit. Task Packing keeps a normal task inventory, but adds a finite board where each task occupies a user-defined area. Important tasks are visually distinct. Completing a board task moves it out of the active list and into a separate completion history.

## 3. Core user flow

1. Add tasks from the task list or directly from the mobile Board. Choose XS–XL or **Other** to enter the width and height.
2. Optionally mark a task Important.
3. Keep tasks in the list regardless of whether they are placed.
4. On desktop, drag a task onto the board or use **Place** for automatic first-fit placement. On mobile, select one or more unplaced tasks with the bulk placement flow; commit only if the whole selection fits.
5. Move board tasks only by drag. Tap/click a board task to open a readable task-detail view, including for 1×1 blocks. Active-task details include elapsed days since creation. Completion-history details show completion time instead of elapsed days. Task-list and completion-history cards use explicit **Details** actions rather than whole-card detail clicks.
6. Complete a placed task directly from its board block.
7. Undo a completion from the toast, or later restore it from Completion history. Mini board also exposes its own latest-completion Undo.
8. Resize the board using presets or independent rows/columns from 3 to 16.
9. Save the current capacity board as a clean PNG snapshot when needed.
10. On supported browsers, open Mini board for an always-on-top board view with note previews where space allows.
11. Save a JSON backup or review and confirm a replacement from a backup. Optionally copy a URL backup for a small data set.

## 4. Functional requirements

- Task list is independent of board placement and retains all active tasks.
- A separate Important-only toggle intersects the All/Unplaced/Placed status filter and case-insensitive title/note search. Filtering affects only visible task-list membership, keeps manual order and card/row modes, and does not change the board, ID-based bulk selection, stored task state, or full JSON/URL backups. Important-only and placement filters are session-only and reset on reload; full reset also clears search.
- Every task-list render synchronizes status and Important toggle highlights and `aria-pressed`; Reset all returns the status to All, turns Important-only off, and clears search.
- Completion history is separate from the active task list.
- Each task has title, optional note, width (1–8), height (1–8), and Important boolean. Opening a task form selects a matching preset or shows the custom fields. While editing a custom size, keep both fields visible and keep **Other** selected until the user selects a preset. Save dimensions, not the input mode.
- Active-task and completion-history details expose Duplicate. It closes details and opens the existing Add form with title, note, width, height, and Important prefilled, and the title selected. Saving creates a fresh ID and creation time, unplaced, with `sample: false`; source tasks/history remain unchanged. Cancel, close, and Escape create nothing. The ordinary save toast provides Undo.
- New task creation (Add or Duplicate), history restoration, and Mini board Undo stop at 500 active tasks with a localized explanation and preserve source data; an Add draft stays open and editing remains available. Completion stops at 500 history entries without deleting the active task or older history.
- JSON and URL restore validate schema-1 structure, task fields, collection limits, and unique IDs across active/history before showing a confirmation. Invalid input preserves current data. Compare the current and incoming counts and dimensions. A new import or an edit invalidates pending results. Check the saved state before showing the dialog and after confirmation; if another tab changed it, stop and ask the user to reload. Pause any available Undo during review and resume it after cancellation only if still current. Commit a confirmed backup to localStorage before replacing working data. If the write is rejected, show a localized warning and preserve the previous saved and working data, task dialogs, selection, and Undo; do not display the successful-restore toast. A successful restore closes stale task dialogs and clears Mini board/toast Undo. Mini board Undo also dismisses stale main-window snapshot Undo.
- Default board is 5×5.
- Board presets: 4×4, 5×5, 7×7, 9×9 plus custom rows and columns from 3–16.
- Placed tasks may not overlap or extend beyond board bounds.
- Important tasks use a visually distinct warm board color.
- Every active task exposes Details and Complete actions in the task list, and every placed block exposes a Complete button while the block itself opens Details on tap/click.
- Completing removes the task from active tasks and records a completion timestamp in history.
- Completion provides toast Undo.
- History entries expose Details, can be restored to the active task list as unplaced tasks, deleted individually with Undo, or cleared in bulk after confirmation.
- Desktop supports drag-and-drop from the list, moving placed blocks, board → list unplacement, task-list reordering, active → history completion, and history → active restoration.
- Touch/mobile supports multi-select placement of unplaced tasks. Placement is atomic: selected tasks are simulated first and none are committed if the whole selection cannot fit.
- Board tasks use click/tap for details and a drag threshold for movement. Mouse HTML drag-and-drop remains available even in a narrow responsive layout, while touch uses per-task Pointer Events routed through document-level move/up handlers with a Touch Events fallback; board cells are never tap-to-place targets.
- The capacity board displays a compact usage hint: tap/click for details, drag to move, and the check control to complete.
- Resizing smaller keeps all tasks; placements that no longer fit become unplaced.
- Show occupied percentage, used/total cells, free cells, unplaced tasks, and largest free rectangle.
- **Compact** considers placed tasks only. Simulate first fit in descending area order, breaking ties by height (descending) then creation time (ascending). If that fails, try descending height, then area, then ascending creation time. Apply only a complete, changed plan. Never unplace a task or change list order. If neither plan fits, or the resulting positions are identical, leave the board, storage and pending Undo untouched. A successful change has one Undo for the entire layout. This is a bounded heuristic, not an optimal packing guarantee.
- Export the current capacity board as a PNG using only local Canvas APIs. The image preserves board dimensions, task geometry, Important coloring, task titles, note previews where space allows, and capacity usage while omitting interactive controls.
- Mini board uses Document Picture-in-Picture when available, shows note previews when tile space allows, permits completion from the PiP window, and exposes Undo for the latest completion made there. Mini Undo restores only that task at its original zero-based list index (clamped to the current list length), preserving newer edits, additions, other completions, and relative order of remaining tasks. Its original placement is restored only if it still fits; otherwise it returns unplaced. The remembered index is transient and never added to schema-1 data.
- If Document Picture-in-Picture is unavailable, hide the Mini board control entirely and keep normal board behavior unchanged.
- Reversible actions use the reusable toast + Undo pattern where practical.
- Built-in sample tasks are explicitly tagged. While any remain, a dismiss-on-cleanup banner appears at the top of the task list with **Clear sample data**; it removes only sample tasks/history and offers toast Undo. Editing or duplicating a sample task produces normal user data. Legacy sample detection applies only to records whose sample flag is missing; an explicit false survives reload, Undo, and JSON restore.
- Task deletion and full reset use the reusable confirmation dialog. Full reset explicitly warns that sample data will be recreated.
- Persist active tasks, history, importance, board settings, and placements in localStorage when available.
- JSON is the primary portable backup (schema version 1). Validate before opening a replacement confirmation. Show the current and incoming numbers of active tasks and completed entries, plus the board size in columns × rows. Count all tasks regardless of filters. Focus Cancel initially. Only explicit confirmation may replace the data; Cancel, Escape, Close and backdrop dismissal must leave it intact. Do not merge backups.
- Optionally gzip-compress the same schema-version-1 state with the browser-native CompressionStream API, Base64URL-encode the compressed bytes, and store them in the URL fragment for small transfers. URL backup must be presented as secondary, must warn that compression is not encryption, and must confirm before restoring over local state.
- Switch Japanese and English without reload.
- Runtime network access is blocked.

## 5. Data and privacy

- All task data, completion history, and layout state remain in browser memory/localStorage.
- No login, analytics, telemetry, server storage, or runtime API request.
- JSON file import and export require an explicit user action and do not involve a server.
- **Copy URL** uses the current address (including its path and query) plus `#tp-backup=` and the compressed, unencrypted backup. Copying stops if the full URL exceeds 50,000 characters. A `file://` URL includes the local path and does not transfer the HTML file.

## 6. Non-goals

- Team collaboration or cloud sync.
- Calendar scheduling.
- Notifications or reminders.
- Accounts.
- AI estimation of task size.
- Treating one cell as a fixed amount of time.

## 7. UX and accessibility

- The sticky header shows the app icon and name, the target language (EN / JA) and Help, with no version or subtitle. A single localized sentence below it describes sizing tasks and placing them on the board. Do not add a second headline.
- The language control has a localized aria-label and title (`英語に切り替え` / `Switch to Japanese`). Switching language preserves current data and useful UI state.
- Desktop: task list and completion history at left, capacity board at right, settings below. Task list starts expanded; Completion history starts collapsed; both are independently collapsible.
- Smartphone: four bottom tabs (Tasks / Board / History / Settings); only one page is shown at a time. Selecting a tab scrolls its panel top to 8px below the measured sticky header, respecting reduced motion. Short panels retain enough height for that scroll target. At 820px and below, hide the app footer and `完全ローカル処理` / `Fully local processing` badge, but keep the privacy guidance and app information accessible in Help.
- On phones, show one **タスクを追加 / Add task** button beside the Board title. Give it a touch target at least 44px tall. Keep the compact heading in view when scrolling at widths up to 600px and heights of at least 480px. On shorter screens, let it scroll with the Board. Keep Board Add available on coarse-pointer landscape screens up to 960×500px, without changing the desktop layout.
- Board Add opens the shared task form. **ボードに置く / Place on board** creates and places the task atomically using first fit and current occupancy. Keep Board selected on submit, cancellation or rotation. If no region fits, show the reason above the actions without making the user scroll to find it. Keep the entire draft, create nothing, and clear the fit message on a size change. Existing validation, persistence and single-step Undo apply. List Add and Duplicate still create unplaced tasks. No schema-1 changes.
- Header and lead font sizes remain language-independent. Use 100% text-size-adjust (including the WebKit prefix) to normalize mobile automatic text inflation while preserving browser zoom; mark the unchanged English product name with lang="en".
- Help explains the main operations, including custom sizing, direct placement with mobile Board Add, grip reordering, valid and invalid drop outlines, all-or-nothing compaction and review before restoring a backup. Keep privacy, storage/data-loss, backup validation, board resize/drag, limits, mini-board, and offline notes. Do not reintroduce the removed language-switching or Help-dismissal instructions.
- Mobile multi-placement must work without HTML drag-and-drop and must validate capacity before committing.
- Visible keyboard focus, accessible Details/Complete labels, and keyboard-selectable board tasks.
- Native Help, task, detail, and confirmation dialogs lock both document scroll containers while modal. Their existing scrolling cards and sticky headers remain unchanged; closing restores normal page scrolling.
- Respect `prefers-reduced-motion`.
- Do not use emoji as primary iconography.

## 8. Performance expectations

- Smooth interaction up to 500 active tasks, 500 history records, and a 16×16 board.
- Board collision checks and free-space analysis are local and synchronous.

## 9. Browser target

Current stable desktop and mobile Chromium, Firefox, and Safari. Direct `file://` opening is required for the core app. Mini board is an enhancement and depends on Document Picture-in-Picture availability.

## 10. Acceptance criteria

- Source retains exactly one each of the three build placeholders.
- Build output contains no runtime external resource URL and CSP includes `connect-src 'none'`.
- 5×5 default board renders correctly.
- 4×4 / 5×5 / 7×7 / 9×9 / custom board dimensions can be applied.
- A 3×2 task cannot overlap another task or cross the board boundary.
- With filters cleared, every active task stays visible in the task list whether placed or unplaced.
- Important-only combines correctly with each placement status and title/note search in both languages and both list views; no-match and empty-list messages remain distinct. Importance edits, completion, and Undo immediately update filtered membership.
- Reset all clears the filters and search and visibly/semantically selects All. A canceled reset preserves them.
- Mini Undo of B from A,B,C restores A,B,C; restored order and fields survive localStorage reload and JSON backup. Newer changes to other tasks/history/board remain intact and existing capacity and placement checks still apply.
- The default task cards and history items use separators rather than nested frames. Align the task titles, place the drag grip on the right and keep a visible flag for Important. Cards show dimensions, area, placement, a note preview and labeled actions. Compact rows show dimensions and a filled/empty placement dot with accessible status text and icon actions. Place the toggle beside search and keep all filters and card actions within their panel in both languages. The choice is stored as a local UI preference and does not change backup schema version 1.
- Important state persists and changes board-block color.
- Duplicating placed/unplaced/history tasks preserves editable fields, including custom 8×8 and Important, without sharing identity, placement, completion, or sample status. Repeated saves create independent copies; Undo removes the most recent copy.
- Saving/restoring the 500th active task and completing the 500th history entry succeeds; attempts beyond either limit are rejected without mutation or silent loss on reload.
- Enter/Space on a focused board tile opens Details; Enter/Space on its nested Complete button retains native button activation.
- Normal tasks matching the built-in samples remain normal across sample clearing, reload, Undo, and JSON backup/restore.
- Clicking/tapping any board task opens a readable detail view with size, Important state, placement state, elapsed days, note text, Edit, Complete, and Remove actions. The detail view does not add a decorative note icon. Task-list cards do not open details when the card body is clicked; their explicit Details action does.
- Board tiles preview note text whenever the rendered tile has enough vertical space; the preview automatically hides or clamps to fit and never replaces the full detail view.
- Changing a custom size from 2×1 through 1×1 to 1×4 keeps both fields visible and keyboard focus in the edited field. Selecting M hides the fields and applies 2×2. Edit and Duplicate reopen a non-preset size in Other. New drafts start at S (2×1).
- Completing from the board removes the task, creates a history record, and offers Undo.
- History is separate from the task list, provides per-entry Details, supports per-entry deletion, bulk clear with confirmation, and can restore tasks.
- Task-list order persists after drag reordering in Cards and Rows. The lifted copy follows the original grab point. Neighbors move to show the insertion gap without changing stored data. When filtering, move only the dragged item before or after a visible neighbor. Hidden items keep their relative order.
- With a mouse, drag a task by its handle or the card body, not an action button. Touch sorting starts only from the handle, leaving the body available for scrolling. Disable it during bulk placement. Respect reduced motion.
- For a board move, keep the original grabbed cell under the pointer. Show a solid green outline where the tile fits, or a dashed red outline with hatching on overlap or overflow. Never extend the grid. Invalid and interrupted drags clear the preview without changing data. A stale drop must not overwrite a newer saved state.
- In **Board & data**, show the selected board preset, custom dimensions and Apply. Group Save JSON and Restore JSON under the editable filename. Explain URL backup separately, including the local path warning on `file:` only. Keep Reset all and its consequences distinct from backup actions. Settings controls must be at least 44px tall and fit at 320px in both languages.
- Dragging a placed task onto the task list unplaces it.
- Dragging active tasks to history completes them; dragging history back restores them.
- Shrinking the board does not delete tasks.
- On a 4×4 board, place 2×2, 1×3 and 2×2 tasks in that order using first fit. Compact must keep all three placed. Undo returns each task to its former position. From the original layout, place a fourth 2×1 task. Compact must not remove it or any other task if both plans fail. The last placement must remain undoable.
- At 320×568, Board Add remains tappable while scrolling. Turning a phone to landscape and back keeps the Board tab in sync with the visible panel. The task name receives focus on open; closing with Escape returns keyboard focus to Board Add. On a short screen, placement and task-limit errors are visible above the action row.
- Mobile Board Add creates an independent directly placed task without overlaps, preserves existing tasks, and leaves Board selected after save/cancel/reopen. Empty title, the 500-task limit, full/fragmented boards, and oversized tasks retain the form and draft without saving. A corrected draft saves once; Undo removes the new task and its placement together; reload retains saved data. Cancel/Close/Escape clear the transient destination, and later List Add, Edit, and Duplicate keep their existing behavior.
- Mobile tab switches and repeated taps target the selected content frame below the sticky header, including short History pages, without scrolling desktop layouts.
- Mobile can select multiple unplaced tasks and place the whole selection atomically. Capacity failure and shape/layout failure are reported without partial placement.
- Sample data can be cleared independently without touching user-created tasks or history; the clear button disappears afterward, Undo restores it, and Reset all recreates the samples.
- Selecting a valid JSON file must not change state before confirmation. After cancellation it must be possible to choose the same file again. Confirmation restores active tasks, history, importance, sizes, board dimensions, and valid positions. Invalid or superseded imports cannot overwrite newer data. If a confirmed JSON or URL restore cannot be saved, keep the saved bytes and the in-memory export unchanged and show a warning rather than success. URL backup uses the same state shape and restore validation, gzip compression plus Base64URL encoding, and remains secondary and size-limited.
- At short viewport heights, dialog headers/Close and final content/actions remain reachable, outside-wheel scrolling does not move the background, and closing/reopening restores normal navigation. Keyboard activation of child actions must preserve its intended result when the click bubbles to a backdrop handler.
- Board image export produces a downloadable PNG without network access or interactive controls.
- Mini board opens and syncs on supported browsers, while the Mini board button is absent when unsupported.

## Brand icon consistency

- Brand backgrounds use #16624f with corner radii equal to exactly 25% of each background axis. Preserve foreground artwork, placement, and existing canvas padding across SVG assets, app headers, and embedded favicons.

## Build information placement

On desktop, show the local-processing badge beside the lead. The footer shows the configured version, MIT License and a GitHub repository link. On both desktop and mobile, end **使い方と注意事項 / How to use & notes** with an **アプリ情報 / About this app** disclosure. It shows the configured version, MIT license with its full text, and the UTC build timestamp from the manifest. Keep the timestamp out of the header and footer.

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Copy only the public app name, version, build time, variant and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.

## v1.1.2 — Interaction requirements

Separate board details and completion buttons and hide decorative grid cells from assistive technology.

## v1.1.3 — Interaction requirements

The board warns you if edits or placements cannot be saved. Keep the tab open and retry or export a JSON backup.

## v1.1.4 — Interaction requirements

If another tab changed the board, a warning prevents overwriting those changes and lets you download the current draft as JSON.
