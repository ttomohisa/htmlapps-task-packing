# Task Packing

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-task-packing/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-task-packing/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-16624F)](https://ttomohisa.github.io/htmlapps-task-packing/)
[![Local first](https://img.shields.io/badge/runtime-local--first-16624F)](#privacy-and-runtime-network-protection)

[日本語版 README](README.ja.md)

Size each task by effort and see what fits on the board. Unplaced tasks stay in your list.

## 🚀 Live demo

### [Open Task Packing on GitHub Pages](https://ttomohisa.github.io/htmlapps-task-packing/)

GitHub Pages only serves the initial HTML. Task data, board placement, completion history, backup generation, and restore are processed locally in your browser. The app does not upload your tasks to a server.

[![Task Packing screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-task-packing/)

## Features

- **Keep a normal task list** — Tasks remain in the list whether they are placed on the board or not. Switch between information-rich cards and compact one-line rows; your preferred view is remembered locally.
- **Make workload visible as area** — Choose XS/S/M/L/XL or define a custom width and height from 1×1 to 8×8.
- **Work inside finite capacity** — Start with a 5×5 board, switch to 4×4 / 7×7 / 9×9, or set custom rows and columns from 3 to 16.
- **Prevent impossible plans** — Tasks cannot overlap or extend outside the board. Free cells and the largest contiguous free rectangle are shown separately.
- **Rearrange directly** — Drag tasks within the board, reorder the task list, move a board task back to the list, or drag between active tasks and completion history on desktop.
- **Place multiple tasks on mobile** — Select several unplaced tasks and add them together only after the app verifies that the whole selection can fit.
- **Highlight important work** — Mark a task as Important to give it a distinct warm color on the board.
- **See notes without opening details** — When a board tile has enough room, its note is previewed directly inside the tile and automatically clamps to the available height.
- **Complete from the board** — Every placed task has a visible completion control. Completion can be undone immediately from the toast.
- **Keep completion history separate** — Restore completed tasks, delete individual history entries, or clear the full history after confirmation. On desktop the history panel starts collapsed, and the task list can also be collapsed when you want more visual focus.
- **Open details explicitly** — Use the **Details** action in the task list or completion history, or tap/click a board task. Tiny 1×1 blocks still open the same readable detail view, including elapsed days since the task was added.
- **Compact the board** — Try another layout without taking any tasks off the board.
- **Save the current board as PNG** — Export a clean shareable image of the current capacity board, preserving task sizes, Important colors, titles, notes, and board usage without UI controls.
- **Open an always-on-top Mini board when supported** — On browsers with Document Picture-in-Picture, a compact board shows titles and note previews where space allows, and provides completion plus latest-completion Undo. The button stays hidden when the API is unavailable.
- **Stay local** — Data is stored in browser localStorage, JSON backup/restore is the primary portable backup, an optional URL backup is available for small data sets, and runtime network access is blocked by CSP.
- **Use Japanese or English** — Switch the interface language without reloading.

### Duplicate a task

Open details from the task list, board, or completion history, then choose **Duplicate**. Review the prefilled title, note, size, and Important flag in the Add form, edit as needed, and save. The copy is a new unplaced task with a fresh creation time; the original and completion history stay unchanged. Copies of sample tasks are normal tasks and survive **Clear sample data**.

Cancel, close, or Escape creates nothing. Immediately after saving, use **Undo** to remove the copy. Active tasks are limited to 500; at the limit, the form keeps your draft and explains that you must complete or delete an existing task before saving.

Completion history is also limited to 500 entries. Complete, Restore, and Mini board Undo stop at capacity without evicting existing data. JSON/URL restore rejects malformed, duplicate-ID, or over-limit backups and preserves the current data. Late reads cannot overwrite a newer import or edit.

## Quick start

### Use the web demo

Open the [GitHub Pages demo](https://ttomohisa.github.io/htmlapps-task-packing/). No account or installation is required.

### Use the standalone HTML

1. Download the regular HTML from the [latest release](https://github.com/ttomohisa/htmlapps-task-packing/releases/latest), or open [task-packing.html](task-packing.html) on GitHub and select **Download raw file**.
2. Open it in a current desktop or mobile browser.
3. Add tasks and start placing them on the board.

The core app does not require a local web server. The optional **Mini board** depends on the browser's Document Picture-in-Picture support and is best used from an HTTPS-hosted copy such as GitHub Pages.

## Usage

Use **EN / JA** to switch languages without losing your search or saved data. Open **? → How to use & notes** for privacy and backup guidance. Expand **About this app** at the end for the version, MIT license and UTC build time. Close Help with **×**, Escape, or a click outside the dialog.

On desktop, the footer shows the version, MIT license and GitHub link. On screens up to 820px wide, the footer and **Fully local processing** badge are hidden. Use the bottom tabs to switch panels.

1. Choose **Add** in the task list or, on a phone, **Add task** at the top right of the Board. Enter a title.
2. Choose XS–XL or select **Other** to enter a width and height of 1–8 cells each. The fields stay open as you type, even if the numbers match a preset. Select XS–XL to hide them.
3. Optionally mark the task as **Important** and add a note. From the Board, tap **Place on board** to use the first space that fits. If the task doesn't fit, the form stays open so you can try a smaller size. From the task list, tap **Save** to keep the task unplaced.
4. On desktop, drag an unplaced task onto the board. The **Place** action can also auto-place a single task into the first suitable free area.
5. On mobile, use **Place multiple** to select several unplaced tasks. The app simulates the whole selection first and commits only when every selected task can be placed.
6. Drag a tile by any part of its body. It follows the spot you grabbed. A solid green outline shows where it fits. A dashed red outline means you cannot place it there. Tap or click for details. On desktop, drag the tile back to the list to unplace it.
7. Complete a task from the task list or directly from its board block. Use the toast to Undo accidental completion.
8. Review completed work in **Completion history**. On desktop, this panel starts collapsed. Restore entries to the task list, delete one entry, or use **Clear all** when you no longer need the history.
9. Select a board size under **Board & data** (the **Settings** tab on phones), or enter the columns and rows and choose **Apply**. Tasks that no longer fit stay in the list as unplaced.
10. While built-in examples remain, a **Clear sample data** banner appears at the top of the task list. Use it after you understand the flow; it removes only sample items, the banner then disappears, and the action can be undone from the toast.
11. Use **Save image** in the board toolbar when you want a PNG snapshot of the current board without operation controls.
12. Choose **Board & data → Save JSON** to keep a portable backup. Confirming **Reset all** deletes your tasks and history and brings back the sample board.

### Task list views

Use the buttons next to search to switch between two views:

- **Cards** show a small size grid, the number of cells, placement status, a note preview and labeled actions. A flag marks important tasks.
- **Rows** show the title, dimensions and action icons on one line. A filled dot means the task is on the board. A hollow dot means it is unplaced.

In either view, drag the dotted handle to the right of the task name. Other tasks slide aside to show where the task will go. With a mouse, you can also drag the card body, away from its buttons. On a phone, swipe the title or note to scroll. Reordering is disabled during **Place multiple**.

Both views share the same order. Reordering a filtered list keeps hidden tasks in their original order relative to each other. The view preference stays in this browser and is not part of a backup.

### Focus on important tasks

Combine Important only with All, Unplaced, or Placed and title/note search. Filters affect only the list, leaving the board, task order, and complete JSON backups unchanged. Important-only and placement filters reset on reload; Reset all also clears search. Click Important only again to include ordinary tasks. Hidden tasks selected for mobile bulk placement stay selected; the selection count still includes them.

### Task size is capacity, not time

Task Packing intentionally does not define one cell as a fixed number of minutes. A small but mentally heavy task can be large; a long but routine task can be small. The board represents the amount of capacity you are willing to commit, not a calendar schedule.

### Board metrics

The board shows **free cells** and the **largest free rectangle**. Even ten free cells may not fit a 3×2 task if they are scattered.

**Compact** tries to group the free cells together. It moves tasks only if it finds a different layout that fits every task already on the board. Unplaced tasks stay in the list. Use **Undo** to restore the previous layout.

### Completion history

Completion history is independent from the active task list. Completing a task removes it from active work and records its completion time. You can:

- Undo immediately from the completion toast.
- Drag a history entry back to the task list on desktop.
- Use **Details** to review its size, Important state, completion time, and note.
- Use **Restore to tasks** to bring it back as an unplaced task.
- Delete one history entry with Undo.
- Use **Clear all** to permanently delete all completion history after confirmation.

### Mini board

Keep the Task Packing tab open while you work in another tab. **Mini board** stays on top and shows notes where space allows. You can complete tasks there and undo the latest completion from that window.

Undo returns the task to its previous list position without rolling back other edits. If its old space is no longer available, the task returns unplaced.

### URL backup (secondary)

**Copy URL** puts the entire backup, including notes and history, after `#tp-backup=` in the current address. The app uses gzip and Base64URL. The browser leaves this fragment out of HTTP requests, but **the data is not encrypted**. Anyone with the URL can read it. Opening the link in a new tab asks before replacing your data.

Use JSON for sensitive tasks, long backups, or transfers from a local HTML file. A `file://` link includes the local path, not the app itself. The app won’t copy URLs longer than 50,000 characters.

## JSON backup format

Enter a filename under **Board & data** and choose **Save JSON**. The app adds the `.json` extension. To restore it, choose **Restore JSON** and select the file. Compare the task counts, history counts and board dimensions. **Cancel** keeps your data. **Restore** replaces it rather than merging the two, so save a copy first if you need one.

If another tab changes the saved data, reload and review the backup again before restoring. If the browser cannot save a confirmed JSON or URL restore, Task Packing tells you and leaves your current data unchanged.

Backups use schema version `1` and contain the board dimensions, active task order, task sizes, Important flags, valid placements, notes, and completion history.

```json
{
  "app": "task-packing",
  "schemaVersion": 1,
  "exportedAt": "2026-08-25T00:00:00.000Z",
  "state": {
    "version": 1,
    "board": { "rows": 5, "cols": 5 },
    "tasks": [],
    "history": []
  }
}
```

## Publish with GitHub Pages

The repository includes workflows for standalone validation and GitHub Pages deployment.

1. Push the repository to GitHub as `htmlapps-task-packing`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run **Deploy standalone app to GitHub Pages** from the Actions tab.
4. After a successful deployment, the demo is available at `https://ttomohisa.github.io/htmlapps-task-packing/`.

Each deployment rebuilds the standalone HTML and runs repository verification before publishing `dist/`.

## Tags and GitHub Releases

When a version increase in `app.config.json` reaches `main`, a separate workflow builds and verifies the app. It tags that commit as `v<version>` and publishes a GitHub Release with the readable HTML, self-extracting HTML, ZIP and `SHA256SUMS.txt`. Opening or updating a pull request does not publish a release.

## Development and build layout

```text
.
├─ src/index.template.html       # Application source template
├─ app.config.json               # App metadata and build options
├─ dependencies.json             # Runtime dependency manifest (currently empty)
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone HTML builder
├─ scripts/                      # Verification and self-extract build scripts
├─ assets/
│  ├─ favicon.svg
│  ├─ screenshot.png             # Japanese UI
│  └─ screenshot-en.png          # English UI
├─ dist/
│  ├─ index.html                 # Readable standalone build
│  └─ index.self-extract.html    # Self-extracting standalone build
└─ .github/workflows/
   ├─ build-standalone.yml       # Pull request validation
   ├─ deploy-pages.yml           # GitHub Pages deployment
   └─ release.yml                # Tags and distribution files for new versions
```

### Build locally on Windows

```bat
build-standalone.bat
```

The build generates the readable and self-extracting standalone HTML files in `dist/` and verifies that required placeholders are resolved and runtime network restrictions are preserved.

## Privacy and runtime network protection

Task Packing is designed for local task data.

- No account, analytics, telemetry, cloud sync, or server-side task storage.
- Tasks and history stay in this browser unless you export them. A JSON backup is a plain-text file that includes notes and history. A board PNG can also show task names and notes. Check the contents before sharing.
- JSON restore reads only the file you choose.
- The generated HTML includes a Content Security Policy with `connect-src 'none'`.
- There are currently no third-party runtime dependencies.

GitHub Pages naturally requires the initial HTML request. After the app has loaded, Task Packing itself does not need runtime API access for its core features.

## Browser support and limitations

- Core task, board, history, backup, and language features target current Chromium, Firefox, and Safari releases.
- Board tasks support both mouse and touch: click/tap opens details, while dragging moves the block. Touch movement uses Pointer Events with a Touch Events fallback; multi-task placement is handled through the dedicated mobile selection flow.
- The **Mini board** button appears only when the browser provides Document Picture-in-Picture. The main board works without it.
- URL backup requires the browser's `CompressionStream` / `DecompressionStream`; use JSON backup when those APIs are unavailable.
- localStorage can be removed when browser/site data is cleared. Export JSON backups for data you need to keep; URL backup is intended only as a secondary option for small data sets.
- Very large task lists remain local to the browser; this app is intentionally a personal planning tool rather than a team/project database.
- Board cells represent subjective capacity, not a fixed duration or calendar slot.

## Dependencies

Task Packing currently has **no third-party runtime dependencies**. The UI, board packing logic, drag-and-drop behavior, persistence, backup, and history are implemented directly in the standalone HTML source.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for repository notices.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

### Regression tests

Use Node.js 20 or newer. Run `scripts/check-repository.ps1` first, then `node --test`. The full suite reads the generated `dist/index.html`. The PowerShell script runs the dependency-free task behavior tests before building and verifying both HTML variants, then checks brand representations and modal contracts across source and readable releases. The PR preview also runs `scripts/mobile-help.browser.cjs` and `scripts/list-drag.browser.cjs` in Chromium. See [VERIFY_OFFLINE.md](VERIFY_OFFLINE.md) for manual checks.

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard.

## v1.1.2

Separate board details and completion buttons and hide decorative grid cells from assistive technology.

## v1.1.3

The board warns you if edits or placements cannot be saved. Keep the tab open and retry or export a JSON backup.

## v1.1.4

If another tab changed the board, a warning prevents overwriting those changes and lets you download the current draft as JSON.
