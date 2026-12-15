// Real navigation handler with controlled layout geometry; native scrolling needs browser QA.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const html = readFileSync(resolve(__dirname, process.env.TASK_PACKING_HTML || '../src/index.template.html'), 'utf8');
const mobileCss = html.slice(html.indexOf('@media (max-width:600px) {'), html.indexOf('@media (prefers-reduced-motion'));

test('intro keeps a localized lead without a second headline', () => {
  const intro = html.slice(html.indexOf('class="page-intro"'), html.indexOf('class="desktop-layout"'));
  assert.match(intro, /<p\b[^>]*data-i18n="lead"/);
  assert.doesNotMatch(intro, /<h[1-6]\b|introTitle/);
});

test('Help removes language and dismissal boilerplate in both languages', () => {
  assert.doesNotMatch(html, /helpLanguage|helpDialogScroll/);
  assert.match(html, /data-i18n="helpPrivacyBody"/);
  assert.match(html, /data-i18n="helpNoteStorage"/);
});

test('mobile hides the app footer and exposes a Board Add button', () => {
  assert.match(mobileCss, /(?:^|\n)\s*footer\s*\{\s*display:none;\s*\}/);
  const board = html.slice(html.indexOf('id="boardPage"'), html.indexOf('id="settingsPage"'));
  assert.match(board, /id="boardAddTaskButton"[^>]*type="button"/);
  assert.match(html, /\.mobile-board-add\s*\{\s*display:none;/);
  assert.match(mobileCss, /\.mobile-board-add\s*\{\s*display:inline-flex;/);
  assert.equal(board.match(/id="boardAddTaskButton"/g)?.length, 1);
  assert.match(board, /id="boardAddTaskButton"[^>]*aria-haspopup="dialog"[^]*?data-i18n="newTask"/);
});

test('short mobile pages use the current viewport height, including collapsed browser chrome', () => {
  assert.match(mobileCss, /\.app-mobile-page\s*\{[^}]*min-height:calc\(100dvh - var\(--header-height\) - var\(--mobile-bar-height\) - env\(safe-area-inset-bottom\) - 24px\);/);
});

function boot({ mobile = true, reducedMotion = false, scrollY = 460, headerHeight = 67 } = {}) {
  const pages = ['tasksPage', 'boardPage', 'historyPage', 'settingsPage'].map((id, index) => {
    const classes = new Set(['app-mobile-page', ...(index === 0 ? ['is-mobile-active'] : [])]);
    return { id, classList: { contains: key => classes.has(key), toggle(key, enabled) { if (enabled) classes.add(key); else classes.delete(key); } }, getBoundingClientRect: () => ({ top: 174 - window.scrollY }) };
  });
  const buttons = pages.map(page => ({ dataset: { page: page.id }, classList: { toggle() {} } }));
  const calls = [];
  const window = { scrollY, matchMedia: query => ({ matches: query.includes('max-width') ? mobile : reducedMotion }), scrollTo(options) { calls.push({ ...options }); this.scrollY = options.top; } };
  const $ = selector => selector === '.app-header' ? { getBoundingClientRect: () => ({ height: headerHeight }) } : pages.find(page => `#${page.id}` === selector);
  const $$ = selector => selector === '.app-mobile-page' ? pages : buttons;
  const context = vm.createContext({ window, $, $$, renderBulkControls() {} });
  const source = html.split('\n').filter(line => /^      function (selectMobilePage|showMobilePage)\(/.test(line)).join('\n');
  assert.ok(source);
  vm.runInContext(source, context);
  return { pages, calls, show: id => vm.runInContext(`showMobilePage(${JSON.stringify(id)})`, context) };
}

for (const reducedMotion of [false, true]) test(`mobile tabs target the active frame below the measured header (reduced motion: ${reducedMotion})`, () => {
  const app = boot({ reducedMotion });
  for (const id of ['boardPage', 'historyPage', 'settingsPage', 'tasksPage', 'boardPage']) {
    app.show(id);
    assert.deepEqual(app.pages.filter(page => page.classList.contains('is-mobile-active')).map(page => page.id), [id]);
    assert.deepEqual(app.calls.at(-1), { top: 99, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
});

test('mobile target adapts to a taller header and clamps at zero', () => {
  const app = boot({ headerHeight: 100 }); app.show('boardPage'); assert.equal(app.calls[0].top, 66);
  const tall = boot({ headerHeight: 190 }); tall.show('boardPage'); assert.equal(tall.calls[0].top, 0);
});

test('desktop keeps its layout and does not scroll for mobile navigation', () => {
  const app = boot({ mobile: false }); app.show('boardPage');
  assert.equal(app.calls.length, 0);
  assert.equal(app.pages[0].classList.contains('is-mobile-active'), true);
});

test('locale changes keep declared title sizing and allow normal zoom', () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(css, /html\s*\{[^}]*-webkit-text-size-adjust:100%;[^}]*text-size-adjust:100%;/);
  assert.match(html, /<h1 class="brand-name" lang="en">/);
  assert.match(css, /\.brand-name\s*\{[^}]*font-size:17px;/);
  assert.match(mobileCss, /\.brand-name\s*\{\s*font-size:15px;/);
  const viewport = html.match(/<meta name="viewport"[^>]*>/)[0];
  assert.doesNotMatch(viewport, /user-scalable\s*=\s*(?:no|0)|maximum-scale|minimum-scale/);
  assert.doesNotMatch(css, /text-size-adjust:\s*none/);
  assert.doesNotMatch(css, /(?:\[lang[^\]]*\]|:lang\([^)]*\))[^{}]*\{[^}]*font-size/);
});

test('Help explains direct Board placement, limits and backup risks in both languages', () => {
  const help=html.match(/<!-- APP:HELP:BEGIN -->([\s\S]*?)<!-- APP:HELP:END -->/)[1];
  const context=vm.createContext({});vm.runInContext(html.slice(html.indexOf('const translations='),html.indexOf('const $='))+'\nglobalThis.copy=translations;',context);
  for(const key of ['helpStep1','helpStep2','helpStep3','helpStep4','helpReorder','helpTaskFilters','helpDuplicate','helpTaskLimit','helpPrivacyBody','helpNoteStorage','helpUrlBackup','helpNoteResize','helpNoteDrag','helpBackupValidation','helpMiniBoard','helpOffline'])assert.ok(help.includes(`data-i18n="${key}"`),key);
  assert.doesNotMatch(help,/help-steps|helpStep1Title|helpMobileAdd|helpLanguage|helpDialogScroll/);
  for(const language of ['ja','en']){
    const copy=context.copy[language];assert.match(copy.helpStep1,language==='ja'?/ボード.*直接配置/:/Board.*directly/);
    assert.match(copy.helpStep3,/4×4/);assert.match(copy.helpStep4,language==='ja'?/重なる/:/overlap/);
    assert.match(copy.helpReorder,language==='ja'?/右.*ドラッグ/:/drag.*handle/i);
    assert.match(copy.helpStep4,language==='ja'?/実線.*破線/:/solid.*dashed/i);
    assert.ok(copy.helpNoteStorage.includes(copy.export),'Help names the JSON save button');
    assert.match(copy.helpNoteStorage,/JSON/);assert.match(copy.helpTaskLimit,/500/);
    assert.match(copy.helpUrlBackup,language==='ja'?/暗号化され/ : /not encrypted/i);
  }
});
