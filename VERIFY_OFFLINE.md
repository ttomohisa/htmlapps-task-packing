# Offline verification

1. On Windows, run `build-standalone.bat`. Open `dist/index.html`, `dist/index.self-extract.html` and the checked-in `task-packing.html` directly in a fresh browser profile. Use only sample data.
2. Open developer tools, clear the Network panel, enable offline mode and reload each local file. Check that the app works without external requests or console errors.
3. In Japanese and English, switch languages with a search in progress. Verify that the search and tasks remain, the header has no version, and the introduction is a single sentence.
4. At 601px and above, check the local-processing badge and the footer version, MIT license and GitHub link. Check the link target without opening it. At 600px and below, confirm that the badge and footer are hidden and that all four bottom tabs work.
5. Open **?**. Verify that privacy, storage and backup warnings are available at both widths. Expand **アプリ情報 / About this app** at the end. Check the version against `app.config.json`, the full MIT text against `LICENSE`, and the displayed UTC date and minute against the HTML’s embedded build manifest. Check keyboard access, scrolling and dismissal with Escape, the close button and a backdrop click.
6. At 320×568, scroll to the bottom of **Board** and tap **Add task**. Enter a title and select a custom 8×8 size on the default 5×5 board. Tap **Place on board**. Confirm the error is visible, the draft remains and no task was created. Pick S to clear the error, rotate to landscape and back, then submit. Check that the Board stays selected and that Undo removes just the new task. Add a task from the list, place it, complete it and undo completion. Save the board as a PNG and verify the image. Where Document Picture-in-Picture is available, check completion and Undo in Mini board. Otherwise its button should be hidden.
7. Set the backup filename to `offline-check`. Save `offline-check.json` and check its tasks, placements and history. Edit a task and restore the saved JSON. The saved state should replace the edit. An invalid JSON file must leave the current state untouched.
8. Where supported, copy a small URL backup and open it in a new tab on the same machine. Verify that cancellation keeps the current data and confirmation restores the backup. Do not share the URL: it contains unencrypted data and may include a local file path.

For GitHub Pages, load the HTML online first. Clear the Network panel, enable offline mode and exercise the app without reloading the hosted page or following external links.

## Self-extracting variant

Open `dist/index.self-extract.html` directly, confirm that the loading screen text is readable, the same favicon as `dist/index.html` is visible, and the loading screen disappears. Repeat the same offline checks and verify that the browser console contains no decompression or CSP errors. `scripts/verify-self-extract.ps1` also enforces an ASCII-only loader and byte-for-byte restoration of the readable HTML.
