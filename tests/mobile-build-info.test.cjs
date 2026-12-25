const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const html = readFileSync(resolve(__dirname, process.env.TASK_PACKING_HTML || '../src/index.template.html'), 'utf8');

test('version, license and UTC build fields belong to the final Help disclosure', () => {
  const help = html.match(/<dialog id="helpDialog"[^>]*>([\s\S]*?)<\/dialog>/)[1];
  const about = help.match(/<details data-bk-about class="help-build-info">([\s\S]*)<\/details>\s*(?:<!--[^]*?-->\s*)?<\/div>\s*<\/div>\s*$/);
  assert.ok(about, 'App info must be the last Help section and collapsed by default');
  assert.match(about[1], /<summary>[\s\S]*?class="about-icon"[\s\S]*?data-i18n="buildInfo"[\s\S]*?<\/summary>/);
  for (const id of ['buildVersion', 'appLicense', 'builtAt', 'appLicenseText']) {
    assert.ok(about[1].includes('id="' + id + '"'), id);
    assert.equal(html.split('id="' + id + '"').length - 1, 1, id);
  }
});

test('desktop footer includes release metadata and a separate GitHub link', () => {
  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)[1];
  assert.match(footer, /id="footerVersion"/);
  assert.match(footer, /id="footerLicense"/);
  assert.match(footer, /<a\b[^>]*id="footerRepo"/);
});
