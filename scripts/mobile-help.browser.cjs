'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const config = require('../app.config.json');
const repositoryUrl = 'https://github.com/' + config.repository.owner + '/' + config.repository.name;
const normalize = text => text.trim().replace(/\r\n/g, '\n');
const license = normalize(fs.readFileSync(path.resolve(__dirname, '../LICENSE'), 'utf8'));
const fits = element => element.scrollWidth <= element.clientWidth + 1;

async function checkCustomSize(page, label, touch = false) {
  const other = page.locator('#sizePresets [data-custom]');
  const width = page.locator('#taskWidthInput');
  const height = page.locator('#taskHeightInput');
  assert.ok(await width.isHidden(), label + ': new task starts with the S preset');
  if (touch) await other.tap();
  else await other.press('Space');
  await page.locator('#taskWidthInput:focus').waitFor();
  await width.fill('1'); // 2×1 → 1×1 (XS) → 1×4
  assert.ok(await height.isVisible(), label + ': intermediate XS must not close Other');
  assert.ok(await width.evaluate(el => document.activeElement === el), label + ': typing retains Width focus');
  await page.keyboard.press('Tab');
  assert.ok(await height.evaluate(el => document.activeElement === el), label + ': Tab reaches Height');
  await height.fill('4');
  await height.fill('1');
  assert.ok(await height.isVisible(), label + ': matching XS via Height must not close Other either');
  assert.ok(await page.locator('#sizePresets [data-custom].is-active').isVisible(), label + ': Other stays selected');
  assert.equal(await page.locator('#sizePresets .is-active').count(), 1, label + ': only one size mode selected');
  await height.fill('4');
}

async function checkListSize(page, label) {
  const add = page.locator('#addTaskButton');
  await add.press('Enter');
  await page.locator('#taskTitleInput').fill('Custom size');
  await checkCustomSize(page, label);
  await page.locator('#saveTaskButton').press('Enter');
  const task = page.locator('#taskList .task-card').filter({ hasText: 'Custom size' });
  for (const action of ['Edit', 'Duplicate']) {
    await task.locator('[data-action="details"]').press('Enter');
    await page.locator('#taskDetail' + action).press('Enter');
    assert.ok(await page.locator('#customSizeFields').isVisible(), label + ': ' + action + ' restores Other');
    assert.equal(await page.locator('#taskWidthInput').inputValue(), '1', label);
    assert.equal(await page.locator('#taskHeightInput').inputValue(), '4', label);
    await page.locator('#taskHeightInput').fill('1');
    assert.ok(await page.locator('#customSizeFields').isVisible(), label + ': editing through XS');
    await page.locator('#sizePresets [data-w="2"][data-h="2"]').press('Enter');
    assert.ok(await page.locator('#customSizeFields').isHidden(), label + ': choosing M closes Other');
    await page.keyboard.press('Escape');
  }
  await add.press('Enter');
  assert.ok(await page.locator('#customSizeFields').isHidden(), label + ': Other does not leak into a new draft');
  assert.ok(await page.locator('#sizePresets [data-w="2"][data-h="1"].is-active').isVisible(), label + ': reset to S');
  await page.keyboard.press('Escape');
}

async function checkSettings(page, label) {
  const settings = page.locator('#settingsPage');
  assert.ok(await settings.evaluate(fits), label + ': settings fit the panel');
  assert.ok(await settings.locator('#localUrlHelp').isVisible(), label + ': warn about the file path on file URLs');
  const controls = settings.locator('button, input:not([type="file"])');
  assert.deepEqual(await controls.evaluateAll(items => items.filter(el => {
    const rect = el.getBoundingClientRect();
    return rect.width < 44 || rect.height < 44 || rect.left < 0 || rect.right > innerWidth ||
      (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 1);
  }).map(el => el.id || el.textContent)), [], label + ': settings controls fit and have 44px targets');
  assert.equal(await settings.locator('#boardPresets [aria-pressed="true"]').textContent(), '5 × 5', label);
  for (const id of ['copyBackupUrlButton', 'resetButton']) {
    const description = await settings.locator('#' + id).getAttribute('aria-describedby');
    assert.ok(description && await settings.locator('#' + description).isVisible(), label + ': visible warning for ' + id);
  }
}

async function checkRestoreAndCompact(page, mobile, label) {
  // This layout fits, but packing by area alone strands the tall task.
  const tasks = [[2, 2, 0, 0], [1, 3, 0, 2], [2, 2, 2, 0]].map(([w, h, row, col], i) => ({
    id: 'board-' + i, title: 'Board ' + i, w, h, row, col, createdAt: 1700000000000 + i
  }));
  const state = { version: 1, board: { rows: 4, cols: 4 }, tasks, history: [] };
  const file = {
    name: 'test-board.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'task-packing', schemaVersion: 1, state }))
  };
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('task-packing:state-v1')));
  const before = await stored();
  if (mobile) await page.locator('[data-page="settingsPage"]').tap();
  await checkSettings(page, label);
  const review = async () => {
    await page.locator('#importButton').focus();
    await page.locator('#importFile').setInputFiles(file);
    await page.locator('#appConfirmDialog[open] #appConfirmCancel:focus').waitFor({ timeout: 5000 });
    assert.match(await page.locator('#appConfirmMessage').textContent(), /5×5\s*→\s*4×4/, label);
    assert.deepEqual(await stored(), before, label + ': review does not write the backup');
  };
  await review();
  await page.keyboard.press('Escape');
  assert.deepEqual(await stored(), before, label + ': cancel keeps local data');
  await review(); // Selecting the same file again must work.
  await page.locator('#appConfirmOk').press('Enter');
  const restored = await stored();
  assert.deepEqual(restored.board, state.board, label + ': accepted backup');
  assert.equal(await page.locator('#boardPresets [aria-pressed="true"]').textContent(), '4 × 4', label + ': restored size selected');
  if (mobile) await page.locator('[data-page="boardPage"]').tap();
  const compact = page.locator('#compactButton');
  await compact.press('Enter');
  assert.equal(await page.locator('#board .board-task').count(), 3, label + ': Compact keeps all blocks');
  assert.notDeepEqual((await stored()).tasks, restored.tasks, label + ': alternate layout found');
  await compact.press('Enter');
  await page.locator('#appToastAction').press('Enter');
  assert.deepEqual(await stored(), restored, label + ': no-op Compact preserves the preceding Undo');

  // Grab the middle cell of the 1×3 tile. Moving to the last column, row 3 must put its top at row 2.
  const tile = page.locator('#board [data-task-id="board-1"]');
  await tile.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  const rect = await tile.boundingBox();
  const center = (row, col) => page.locator(`#board [data-row="${row}"][data-col="${col}"]`).evaluate(el => {
    const r = el.getBoundingClientRect();
    return {x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2)};
  });
  const start = await center(1, 2), invalid = await center(1, 1), end = await center(2, 3);
  const cdp = mobile && await page.context().newCDPSession(page);
  const touch = (type, point) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: point ? [point] : []});
  if (mobile) await touch('touchStart', start);
  else { await page.mouse.move(start.x, start.y); await page.mouse.down(); }
  if (mobile) await touch('touchMove', invalid);
  else await page.mouse.move(invalid.x, invalid.y, {steps: 4});
  await page.locator('.board-drop-guide.is-invalid').waitFor({timeout:3000});
  if (mobile) await touch('touchMove', end);
  else await page.mouse.move(end.x, end.y, {steps: 4});
  await page.locator('.board-drop-guide:not(.is-invalid)').waitFor({timeout:3000});
  const lift = await page.locator('.drag-lift').boundingBox();
  assert.ok(lift && Math.abs(lift.x - rect.x - end.x + start.x) < 2 && Math.abs(lift.y - rect.y - end.y + start.y) < 2, label + ': held tile follows original grab point');
  assert.ok(Math.abs(lift.width - rect.width) < 1 && Math.abs(lift.height - rect.height) < 1, label + ': original tile size');
  assert.deepEqual(await stored(), restored, label + ': drag preview does not edit the board');
  if (mobile) { await touch('touchCancel'); await cdp.detach(); }
  else await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.drag-lift, .board-drop-guide, .dragging'), null, {timeout: 3000});
  assert.equal(await page.locator('.drag-lift, .board-drop-guide, .dragging').count(), 0, label + ': drag visuals cleared');
  const moved = (await stored()).tasks[1];
  assert.deepEqual([moved.row, moved.col], mobile ? [0, 2] : [1, 3], label + ': touch cancellation or off-center mouse drop');
}

async function checkBoardAdd(page, language, label) {
  const board = page.locator('#boardPage');
  const add = board.locator('#boardAddTaskButton');
  const save = page.locator('#saveTaskButton');
  const title = page.locator('#taskTitleInput');
  const error = page.locator('#taskFormError');
  await page.locator('[data-page="boardPage"]').tap();
  assert.equal((await add.textContent()).trim(), language === 'ja' ? 'タスクを追加' : 'Add task', label);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  assert.ok(await add.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), label + ': Board Add reachable while scrolling');
  await add.tap();
  assert.ok(await title.evaluate(el => document.activeElement === el), label + ': Board Add focuses the title');
  assert.equal(await save.textContent(), language === 'ja' ? 'ボードに置く' : 'Place on board', label);
  await title.fill('Board draft');
  await page.locator('#taskImportantInput').focus();
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('#taskNoteInput').evaluate(el => {
    const r = el.getBoundingClientRect();
    return document.activeElement === el && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), label + ': focused note is not behind the submit row');
  await checkCustomSize(page, label + ' Board', true);
  await page.locator('#taskWidthInput').fill('8');
  await page.locator('#taskHeightInput').fill('8');
  await page.setViewportSize({ width: 320, height: 252 });
  await title.press('Enter');
  assert.equal(await title.inputValue(), 'Board draft', label);
  assert.ok(await error.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top >= document.querySelector('#taskForm .dialog-head').getBoundingClientRect().bottom
      && r.bottom <= document.querySelector('#taskForm .dialog-actions').getBoundingClientRect().top;
  }), label + ': no-fit message visible between sticky controls');
  // Exercise a quick resubmission before the next paint. A deferred Width focus used to hide the error.
  await page.evaluate(async () => {
    document.querySelector('#sizePresets [data-custom]').click();
    document.querySelector('#taskTitleInput').focus();
    document.querySelector('#taskForm').requestSubmit();
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
  assert.ok(await error.evaluate(el => {
    const r = el.getBoundingClientRect();
    return document.activeElement.id === 'saveTaskButton' && [r.top + 1, r.bottom - 1].every(y =>
      el.contains(document.elementFromPoint(r.x + r.width / 2, y)));
  }), label + ': custom size cannot steal focus or hide validation after a quick retry');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('#taskWidthInput').fill('1');
  assert.equal(await error.isVisible(), false, label + ': custom size change clears the fit error');
  await page.locator('#taskHeightInput').fill('1');
  assert.ok(await page.locator('#customSizeFields').isVisible(), label + ': retry stays in Other at XS');
  await page.locator('#taskHeightInput').fill('8');
  await save.tap();
  assert.ok(await error.isVisible(), label + ': oversized retry still validates');
  await page.locator('#sizePresets [data-w="2"][data-h="1"]').tap();
  assert.equal(await error.isVisible(), false, label + ': stale error cleared');
  await save.tap();
  assert.ok(await board.locator('.board-task').filter({ hasText: 'Board draft' }).isVisible(), label + ': placed on Board');
  await page.locator('[data-page="tasksPage"]').tap();
  await page.setViewportSize({ width: 844, height: 390 });
  assert.ok(await add.isVisible(), label + ': Board Add available on landscape touch screens');
  await add.press('Enter');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.keyboard.press('Escape');
  assert.ok(await board.isVisible(), label + ': selected Board survives rotation');
  assert.ok(await add.evaluate(el => document.activeElement === el), label + ': keyboard focus restored');
  assert.ok(await page.locator('html').evaluate(fits), label + ': Board fits the viewport');
}

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'task-packing.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [601, 568], [600, 568], [390, 844], [360, 640], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, hasTouch: width === 320, reducedMotion: 'reduce', offline: true });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            assert.equal(await page.locator('[data-i18n="localBadge"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            assert.equal(await page.locator('.local-badge').isVisible(), page.viewportSize().width > 820 && (width > 600), label + ': existing mobile badge hiding');
            if (await page.locator('.local-badge').isVisible()) assert.ok(await page.locator('.local-badge').evaluate(el => {
              const box = el.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el.querySelector('[data-i18n="localBadge"]'));
              return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
                && [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
            }), label + ': badge text fits');
            const brand = page.locator('header .brand-name');
            assert.equal((await brand.textContent()).trim(), language === 'ja' ? config.nameJa : config.name, label + ': name only');
            assert.ok(await brand.evaluate(fits), label + ': full app name');
            assert.equal(await page.locator('header .brand-meta, header .version-badge, .page-intro h2, main #buildVersion').count(), 0, label);
            assert.equal(await page.locator('#footerVersion').textContent(), 'v' + config.version, label);
            assert.equal(await page.locator('#footerLicense').textContent(), 'MIT License', label);
            assert.equal(await page.locator('#footerRepo').getAttribute('href'), repositoryUrl, label);
            assert.equal(await page.locator('#footerRepo').getAttribute('rel'), 'noopener noreferrer', label);
            assert.equal(await page.locator('footer').isVisible(), page.viewportSize().width > 820, label);
            assert.equal(await page.locator('.mobile-bottom-bar').isVisible(), width <= 600, label + ': functional navigation preserved');

            const pageWidth = await page.evaluate(() => ({
              viewport:innerWidth, scrollWidth:document.documentElement.scrollWidth,
              offenders:[...document.querySelectorAll('body *')].filter(el => {
                const r=el.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth+1 || r.left < -1);
              }).slice(0,20).map(el => { const r=el.getBoundingClientRect(),s=getComputedStyle(el); return {
                tag:el.tagName,id:el.id,className:el.className,left:r.left,right:r.right,width:r.width,
                cssWidth:s.width,minWidth:s.minWidth,maxWidth:s.maxWidth,display:s.display,overflow:s.overflow,
                gridTemplateColumns:s.gridTemplateColumns,whiteSpace:s.whiteSpace,text:el.textContent.trim().slice(0,80)
              }; })
            }));
            if (pageWidth.scrollWidth > width) console.log('PAGE_OVERFLOW ' + label + ' ' + JSON.stringify(pageWidth));
            assert.ok(pageWidth.scrollWidth <= width, label + ': page width');
            for (const selector of ['#taskList', '.filter-row']) {
              assert.ok(await page.locator(selector).evaluate(fits), label + ': ' + selector + ' width');
            }
            if (width === 601) {
              // A narrow desktop board used to cover the list view controls.
              await page.locator('#taskViewRowButton').click();
              assert.ok(await page.locator('#taskList.is-row-view').isVisible(), label + ': row view');
              await page.locator('#taskViewCardButton').click();
              assert.equal(await page.locator('#taskList.is-row-view').count(), 0, label + ': card view');
            }

            const openHelp = page.locator('#helpButton');
            await openHelp.press('Enter');
            assert.equal(await page.evaluate(() => document.activeElement.id), 'closeHelpButton', label + ': Help focus');
            const body = page.locator('#helpDialog .dialog-body');
            const about = body.locator(':scope > details.help-build-info:last-child');
            const summary = about.locator(':scope > summary');
            assert.equal(await summary.locator('[data-i18n="buildInfo"]').textContent(), language === 'ja' ? 'アプリ情報' : 'About this app', label);
            assert.equal(await summary.locator('svg.about-icon circle[r="9"]').count(), 1, label + ': info icon');
            assert.equal(await about.locator('#buildVersion').isVisible(), false, label + ': initially collapsed');
            await summary.press('Enter');
            assert.ok(await about.locator('#buildVersion').isVisible(), label + ': keyboard opens info without closing Help');
            for (const id of ['buildVersion', 'appLicense', 'builtAt', 'appLicenseText']) {
              assert.equal(await page.locator('#' + id).count(), 1, label + ': unique ' + id);
            }
            assert.equal(await about.locator('#buildVersion').textContent(), config.version, label);
            assert.equal(await about.locator('#appLicense').textContent(), 'MIT License', label);
            const generated = await page.evaluate(() => window.StandaloneAssets.manifest.generatedAtUtc);
            const utc = new Date(generated).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
            assert.equal(await about.locator('#builtAt').textContent(), utc, label + ': UTC build time');
            await page.locator('#helpDialog .dialog-card').evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalItem = page.locator('#builtAt');
            await finalItem.scrollIntoViewIfNeeded();
            const finalBox = await finalItem.boundingBox(), bodyBox = await page.locator('#helpDialog .dialog-card').boundingBox();
            console.log('GEOMETRY ' + label + ' ' + JSON.stringify({ finalBox, bodyBox, viewportHeight: height }));
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            const headerBox = await page.locator('#helpDialog .dialog-head').boundingBox();
            assert.ok(headerBox && headerBox.x >= 0 && headerBox.x + headerBox.width <= width && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            const dialogBox = await page.locator('#helpDialog').boundingBox();
            assert.ok(finalBox.y >= dialogBox.y - 1 && finalBox.y + finalBox.height <= dialogBox.y + dialogBox.height + 1, label + ': final item inside dialog');
            assert.ok(dialogBox.y > 1, label + ': top coordinate is genuine backdrop');
            await about.locator('.license-details > summary').press('Space');
            const fullText = about.locator('#appLicenseText');
            assert.ok(await fullText.isVisible(), label + ': full license disclosure');
            assert.equal(normalize(await fullText.textContent()), license, label + ': license matches LICENSE');
            await fullText.evaluate(el => el.scrollIntoView({ block: 'end' }));
            assert.ok(await fullText.evaluate(fits), label + ': license wraps');
            assert.ok(await fullText.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight + 1), label + ': license end reachable');
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, 1);
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            assert.ok(await openHelp.evaluate(el => document.activeElement === el), label + ': focus restored');
            assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden', label + ': scroll restored');
            await openHelp.click();
            assert.equal(await body.locator('details[open]').count(), 0, label + ': disclosures reset on reopen');
            assert.equal(await page.locator('#helpDialog .dialog-card').evaluate(el => el.scrollTop), 0, label + ': reopen at top');
            await page.locator('#closeHelpButton').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, 1);
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            if (language === 'en' && [320, 1360].includes(width) && file.startsWith('dist/')) {
              const before = await page.locator('#taskList [data-task-id]').count();
              assert.ok(before > 0, label + ': built-in sample tasks');
              await page.locator('#addTaskButton').click();
              const title = 'W'.repeat(120);
              await page.locator('#taskTitleInput').fill(title);
              await page.locator('#taskNoteInput').fill('n'.repeat(400));
              await page.locator('#saveTaskButton').click();
              assert.equal(await page.locator('#taskDialog').isVisible(), false, label + ': save closes task form');
              const task = page.locator('#taskList .task-card').filter({ hasText: title });
              assert.ok(await task.isVisible(), label + ': task added');
              assert.equal(await page.locator('#taskList [data-task-id]').count(), before + 1);
              await task.locator('[data-action="details"]').press('Enter');
              assert.equal(await page.locator('#taskDetailTitle').textContent(), title, label + ': full title');
              assert.ok(await page.locator('#taskDetailDialog .dialog-card').evaluate(fits), label + ': unbroken title fits');
              const close = page.locator('#taskDetailClose');
              assert.ok(await close.evaluate(el => {
                const r = el.getBoundingClientRect();
                return r.x >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
              }), label + ': task detail close visible');
              await close.click();
              await task.locator('[data-action="delete"]').press('Enter');
              assert.ok(await page.locator('#appConfirmDialog .dialog-card').evaluate(fits), label + ': title in delete confirmation fits');
              await page.locator('#appConfirmCancel').click();
              assert.ok(await task.isVisible(), label + ': cancel keeps task');
            }
            if ([320, 1360].includes(width)) await checkListSize(page, label + ' Tasks');
            if (width === 320) await checkBoardAdd(page, language, label);
            if ([320, 1360].includes(width)) await checkRestoreAndCompact(page, width === 320, label);
            if (width > 600) assert.equal(await page.locator('#boardAddTaskButton').isVisible(), false, label + ': no desktop Board Add');
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
