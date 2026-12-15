'use strict';
// Exercise real HTML drag events and touch input, not synthetic dragover callbacks.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright');

async function checkListDrag(browser, file, view, touch) {
  const key = 'task-packing:state-v1';
  const context = await browser.newContext({
    viewport: touch ? {width:390,height:844} : {width:1360,height:900},
    locale: touch ? 'ja' : 'en', hasTouch:touch, offline:true,
    reducedMotion:view === 'row' ? 'reduce' : 'no-preference'
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // A stable origin is required to test persistence. Chromium can give a reloaded
  // file: document a new storage area. Fulfil the navigation from disk, offline.
  const url = 'https://task-packing.test/';
  await page.route('**/*', route => {
    if (route.request().isNavigationRequest() && route.request().url() === url) {
      return route.fulfill({path:resolve(file),contentType:'text/html'});
    }
    errors.push(route.request().url());
    return route.abort();
  });
  page.setDefaultTimeout(5000);
  try {
    const tasks = Array.from('abcdefghi', (id,i) => ({
      id, title:'Task ' + id, note:i % 4 ? '' : 'Longer card', w:1, h:1,
      row:i === 2 ? 1 : null, col:i === 2 ? 1 : null, important:i % 2 === 0 && i < 6,
      sample:false, createdAt:1700000000000 + i
    }));
    const initial = {version:1, board:{rows:5,cols:5}, tasks, history:[]};
    await page.goto(url);
    await page.locator('#taskList').waitFor();
    await page.evaluate(({key,initial,view}) => {
      localStorage.setItem(key,JSON.stringify(initial));
      localStorage.setItem('task-packing:task-list-view',view);
    },{key,initial,view});
    const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
    const card = id => page.locator('#taskList > [data-task-id="' + id + '"]');
    const visible = () => page.locator('#taskList > [data-task-id]').evaluateAll(nodes => nodes.map(el => el.dataset.taskId));
    const center = async el => { const r = await el.boundingBox(); return {x:r.x+r.width/2,y:r.y+r.height/2}; };
    const cdp = touch ? await context.newCDPSession(page) : null;
    const send = async (type, point) => {
      if (touch) return cdp.send('Input.dispatchTouchEvent',{type, touchPoints:point ? [point] : []});
      if (type === 'touchStart') { await page.mouse.move(point.x,point.y); return page.mouse.down(); }
      if (type === 'touchMove') return page.mouse.move(point.x,point.y,{steps:8});
      if (type === 'touchCancel') await page.keyboard.press('Escape');
      await page.mouse.up();
    };
    await page.reload();
    await page.locator('#importantFilterButton').click();
    assert.deepEqual(await visible(),['a','c','e']);
    const start = await center(card('a').locator('.drag-handle'));
    const first = await card('a').boundingBox(), second = await card('c').boundingBox(), last = await card('e').boundingBox();
    const target = {x:Math.round(start.x-24),y:Math.round(last.y+last.height*.75)};
    for (const cancel of [true,false]) {
      await send('touchStart', start);
      await send('touchMove', target);
      assert.deepEqual(await saved(),initial,'preview must not write');
      assert.deepEqual(await visible(),['a','c','e'],'DOM order stays stable while sorting');
      const lift = page.locator('.drag-lift');
      await lift.waitFor({state:'visible'});
      assert.equal(await lift.count(),1,'one lifted card follows the pointer');
      assert.equal(await lift.getAttribute('aria-hidden'),'true');
      assert.ok(await lift.evaluate(el => el.inert && getComputedStyle(el).pointerEvents === 'none'));
      const held = await lift.boundingBox();
      assert.ok(Math.abs(held.y-first.y-target.y+start.y)<5,'original grab offset follows the pointer');
      assert.ok(Math.abs(held.x-first.x-target.x+start.x)<5,'lift follows horizontal movement');
      assert.ok(Math.abs(held.height-first.height)<3,'same card or row height');
      await page.waitForFunction(y => Math.abs(document.querySelector('#taskList [data-task-id="c"]').getBoundingClientRect().top-y)<2,first.y);
      assert.ok(Math.abs((await card('a').boundingBox()).y-(last.y+last.height-first.height))<2,'gap moves after last visible card');
      if (view === 'row') assert.equal(await card('c').evaluate(el => el.getAnimations().length),0,'reduced motion');
      await send(cancel ? 'touchCancel' : 'touchEnd');
      await page.waitForFunction(() => !document.querySelector('.drag-lift,.dragging,.is-sorting'), null, {timeout: 3000});
      assert.equal(await page.locator('.drag-lift,.dragging,.is-sorting').count(),0);
      if (cancel) {
        assert.deepEqual(await saved(),initial,'cancel preserves the whole state');
        assert.ok(Math.abs((await card('c').boundingBox()).y-second.y)<2);
      }
    }
    assert.deepEqual(await visible(),['c','e','a']);
    const expected = {...initial,tasks:[...tasks.slice(1,5),tasks[0],...tasks.slice(5)]};
    assert.deepEqual(await saved(),expected,'move only the dragged ID; keep trailing hidden tasks after the visible anchor');
    await page.reload();
    await card('a').waitFor();
    assert.deepEqual(await visible(),expected.tasks.map(task => task.id));
    await card('c').locator('[data-action="details"]').press('Enter');
    assert.ok(await page.locator('#taskDetailDialog').isVisible(),'keyboard details still works');
    await page.keyboard.press('Escape');
    await page.locator('#taskDetailDialog').waitFor({state:'hidden'});

    if (view === 'card') {
      // Recheck the gap when scrolling without a pointermove. Phones scroll the window, desktops the panel.
      const source = await center(card('b').locator('.drag-handle'));
      const point = await center(card('c'));
      await send('touchStart',source);
      await send('touchMove',point);
      await page.locator('.drag-lift').waitFor();
      const before = (await card('b').boundingBox()).y;
      await page.evaluate(touch => {
        if (touch) window.scrollBy({top:220,behavior:'instant'});
        else document.querySelector('#taskList').scrollTop+=220;
      },touch);
      await page.waitForFunction(before => Math.abs(document.querySelector('#taskList .dragging').getBoundingClientRect().top-before)<145,before);
      const edge = await page.evaluate(() => {
        const list = document.querySelector('#taskList').getBoundingClientRect();
        const bar = document.querySelector('.mobile-bottom-bar').getBoundingClientRect();
        return {x:list.x+list.width/2,y:Math.min(list.bottom,bar.height ? bar.top : innerHeight)-16};
      });
      await send('touchMove',edge);
      await page.waitForFunction(touch => (touch ? window.scrollY : document.querySelector('#taskList').scrollTop)>250,touch);
      await send('touchCancel');
      assert.deepEqual(await saved(),expected,'edge scrolling followed by cancel must not reorder');
      await page.waitForFunction(() => !document.querySelector('.drag-lift,.dragging,.is-sorting'), null, {timeout: 3000});
      assert.equal(await page.locator('.drag-lift,.dragging,.is-sorting').count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',file,view,touch ? 'touch' : 'mouse');
  } finally { await context.close(); }
}

async function checkPanelDrops(browser, file) {
  // Exercise native drop targets, including an empty history and a return to the active list.
  const context = await browser.newContext({
    viewport: {width:1360,height:1000}, locale:'en', offline:true, reducedMotion:'reduce'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', item => { if (item.type() === 'error') errors.push(item.text()); });
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  try {
    const q = selector => page.locator(selector);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('task-packing:state-v1')));
    const checkCleanup = async () => assert.equal(await q('.drag-lift, .board-drop-guide, .dragging, .is-sorting, .is-drop-target').count(),0,'reset on drop');
    const unplaced = {
      id:'one', title:'Test task', note:'', w:1, h:1, row:null, col:null,
      important:false, sample:false, createdAt:1700000000000
    };
    const original = {version:1,board:{rows:5,cols:5},tasks:[unplaced],history:[]};
    await page.addInitScript(data => localStorage.setItem('task-packing:state-v1', JSON.stringify(data)),original);
    await page.goto(pathToFileURL(resolve(file)).href);
    await q('#taskList').waitFor();
    await q('#taskViewRowButton').click();
    await q('#historyCollapseButton').click();
    const card = q('#taskList [data-task-id="' + unplaced.id + '"]');
    const tile = q('#board [data-task-id="' + unplaced.id + '"]');
    const done = q('#historyList [data-history-id="' + unplaced.id + '"]');
    await card.locator('.drag-handle').dragTo(q('#board [data-row="3"][data-col="0"]'));
    await checkCleanup();
    assert.equal(await tile.count(),1,'place a task from the list');
    const placed = await saved();
    await tile.locator('.board-task-complete').dragTo(q('#board [data-row="3"][data-col="1"]'));
    await checkCleanup();
    assert.deepEqual(await saved(),placed,'a drag from Complete cannot move a board tile');
    await tile.dragTo(q('#taskList'));
    await checkCleanup();
    assert.deepEqual(await saved(),original,'unplacing keeps the task in the list');
    await card.locator('.task-title').dragTo(q('#historyList'));
    await checkCleanup();
    assert.equal(await done.count(),1,'drop into empty history');
    assert.equal(await card.count(),0);
    const completed = await saved();
    await done.locator('.history-delete').dragTo(q('#taskList'));
    await checkCleanup();
    assert.deepEqual(await saved(),completed,'a drag from Delete cannot restore a task');
    await done.locator('.history-item-title').dragTo(q('#taskList'));
    await checkCleanup();
    assert.equal(await done.count(),0);
    assert.equal(await card.count(),1);
    assert.deepEqual(await saved(),original,'history returns the task unplaced');
    assert.deepEqual(errors,[]);
    console.log('PASS',file,'desktop board, list and history');
  } finally { await context.close(); }
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const file of process.argv.length > 2 ? process.argv.slice(2) : ['dist/index.html','dist/index.self-extract.html']) {
      await checkPanelDrops(browser,file);
      for (const view of ['card','row']) for (const touch of [false,true]) await checkListDrag(browser,file,view,touch);
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode=1; });
